<template>
  <div class="space-y-5">
    <BreadcrumbHeader :items="breadcrumbItems" />

    <!-- Tab Switcher -->
    <div class="flex flex-wrap items-center gap-2 border-b pb-3" style="border-color: var(--border)">
      <button
        @click="activeTab = 'returns'"
        class="px-4 py-2 rounded-lg text-xs font-bold transition-colors"
        :class="activeTab === 'returns' ? 'btn-primary' : 'btn-secondary'"
      >
        Returns &amp; Dispute Arbitration
      </button>
      <button
        @click="activeTab = 'cod'"
        class="px-4 py-2 rounded-lg text-xs font-bold transition-colors"
        :class="activeTab === 'cod' ? 'btn-primary' : 'btn-secondary'"
      >
        COD Collections &amp; Remittance
      </button>
    </div>

    <!-- Tab 1: Returns & Arbitration -->
    <template v-if="activeTab === 'returns'">
      <DataTable
        :items="returns"
        :columns="returnColumns"
        :loading="loadingReturns"
        searchable
        :pagination="returnPagination"
        search-placeholder="Search RMA #..."
        empty-icon="↩️"
        empty-text="No return requests found"
        @search="q => { returnSearch = q; loadReturns(1) }"
        @page="loadReturns"
      >
        <template #filters>
          <SelectBox
            v-model="returnStatusFilter"
            :options="returnStatusOptions"
            placeholder="All Statuses"
            size="md"
            @change="loadReturns(1)"
          />
        </template>

        <template #default="{ item }">
          <td class="table-cell align-top">
            <p class="font-mono text-xs font-bold" style="color:var(--text-primary)">{{ item.rma_number }}</p>
            <p class="text-[11px]" style="color:var(--text-muted)">
              Order #{{ item.order?.order_number || '—' }} • {{ item.vendor?.shop_name || 'Shop' }}
            </p>
          </td>
          <td class="table-cell align-top">
            <p class="text-xs font-semibold" style="color:var(--text-primary)">{{ item.customer?.name || 'Customer' }}</p>
            <p class="text-[11px]" style="color:var(--text-muted)">{{ item.reason_code }} ({{ (item.items || []).length }} item(s))</p>
          </td>
          <td class="table-cell align-top text-xs font-bold" style="color:var(--text-primary)">
            ৳{{ Number(item.refund_amount || 0).toLocaleString() }}
          </td>
          <td class="table-cell align-top">
            <StatusBadge :value="mapReturnBadge(item.status)" :label="formatStatus(item.status)" />
          </td>
          <td class="table-cell align-top text-right">
            <div class="inline-flex items-center gap-1.5">
              <button
                v-if="['requested', 'disputed', 'rejected', 'qc_failed'].includes(item.status)"
                @click="openArbitrateModal(item)"
                class="btn-primary text-xs py-1.5 px-2.5"
              >
                Arbitrate
              </button>
              <button
                v-if="['vendor_approved', 'pickup_scheduled', 'in_transit', 'received_at_warehouse'].includes(item.status)"
                @click="openQcModal(item)"
                class="btn-secondary text-xs py-1.5 px-2.5"
              >
                QC Inspect
              </button>
            </div>
          </td>
        </template>
      </DataTable>
    </template>

    <!-- Tab 2: COD Collections Ledger -->
    <template v-else>
      <DataTable
        :items="codCollections"
        :columns="codColumns"
        :loading="loadingCod"
        searchable
        :pagination="codPagination"
        search-placeholder="Search order # or reference code..."
        empty-icon="💵"
        empty-text="No COD collections recorded yet"
        @search="q => { codSearch = q; loadCod(1) }"
        @page="loadCod"
      >
        <template #filters>
          <SelectBox
            v-model="codStatusFilter"
            :options="codStatusOptions"
            placeholder="All Settlement States"
            size="md"
            @change="loadCod(1)"
          />
        </template>

        <template #default="{ item }">
          <td class="table-cell align-top">
            <p class="font-mono text-xs font-bold" style="color:var(--text-primary)">
              #{{ item.order?.order_number || item.order_id }}
            </p>
            <p class="text-[11px]" style="color:var(--text-muted)">
              {{ item.vendor?.shop_name || 'Vendor' }}
              <span v-if="item.courier"> • {{ item.courier.display_name || item.courier.name }}</span>
            </p>
          </td>
          <td class="table-cell align-top text-xs" style="color:var(--text-primary)">
            Collected: <strong>৳{{ Number(item.collected_amount || 0).toLocaleString() }}</strong>
            <p class="text-[11px]" style="color:var(--text-muted)">
              Fee: ৳{{ Number(item.courier_fee || 0).toLocaleString() }} • Net: <strong>৳{{ Number(item.net_remittable_amount || 0).toLocaleString() }}</strong>
            </p>
          </td>
          <td class="table-cell align-top">
            <StatusBadge :value="mapCodBadge(item.settlement_status)" :label="formatStatus(item.settlement_status)" />
            <p v-if="item.reference_code" class="text-[10px] font-mono mt-0.5" style="color:var(--text-muted)">
              Ref: {{ item.reference_code }}
            </p>
          </td>
          <td class="table-cell align-top text-right">
            <div class="inline-flex items-center gap-1.5">
              <button
                v-if="item.settlement_status === 'collected_by_courier'"
                @click="openRemitModal(item)"
                class="btn-primary text-xs py-1.5 px-2.5"
              >
                Mark Remitted
              </button>
              <button
                v-if="item.settlement_status === 'remitted_to_platform'"
                @click="settleToVendor(item)"
                class="btn-secondary text-xs py-1.5 px-2.5"
              >
                Settle Vendor
              </button>
            </div>
          </td>
        </template>
      </DataTable>
    </template>

    <!-- Arbitrate Modal -->
    <div v-if="arbitrateTarget" class="fixed inset-0 z-[100] flex items-center justify-center p-4"
      style="background-color:rgba(0,0,0,0.5)" @click.self="arbitrateTarget = null">
      <form @submit.prevent="submitArbitration" class="w-full max-w-md rounded-xl border p-6 space-y-4"
        style="background-color:var(--surface); border-color:var(--border)">
        <h3 class="font-bold text-base" style="color:var(--text-primary)">
          Arbitrate RMA #{{ arbitrateTarget.rma_number }}
        </h3>
        <div>
          <label class="label">Admin Decision</label>
          <SelectBox v-model="arbitrateForm.decision" :options="arbitrateDecisionOptions" full-width />
        </div>
        <div>
          <label class="label">Receiving Warehouse</label>
          <SelectBox v-model="arbitrateForm.warehouse_uuid" :options="warehouseOptions" searchable full-width />
        </div>
        <div>
          <label class="label">Arbitration Note</label>
          <textarea v-model="arbitrateForm.note" rows="2" class="input" placeholder="Decision rationale..." />
        </div>
        <div class="flex justify-end gap-2">
          <button type="button" @click="arbitrateTarget = null" class="btn-secondary text-xs py-2 px-4">Cancel</button>
          <button type="submit" :disabled="submitting" class="btn-primary text-xs py-2 px-4">
            {{ submitting ? 'Saving...' : 'Confirm Decision' }}
          </button>
        </div>
      </form>
    </div>

    <!-- Admin QC Modal -->
    <div v-if="qcTarget" class="fixed inset-0 z-[100] flex items-center justify-center p-4"
      style="background-color:rgba(0,0,0,0.5)" @click.self="qcTarget = null">
      <form @submit.prevent="submitQc" class="w-full max-w-lg rounded-xl border p-6 space-y-4 max-h-[90vh] overflow-y-auto"
        style="background-color:var(--surface); border-color:var(--border)">
        <h3 class="font-bold text-base" style="color:var(--text-primary)">
          Platform Hub QC — #{{ qcTarget.rma_number }}
        </h3>
        <div>
          <label class="label">Receiving Warehouse</label>
          <SelectBox v-model="qcForm.warehouse_uuid" :options="warehouseOptions" searchable full-width />
        </div>
        <div class="space-y-2">
          <div v-for="(it, idx) in qcForm.items" :key="it.return_item_uuid"
            class="p-3 rounded-lg border text-xs space-y-2"
            style="border-color:var(--border); background-color:var(--border-light)">
            <p class="font-semibold" style="color:var(--text-primary)">{{ it.product_name }} (Qty: {{ it.max_qty }})</p>
            <div class="grid grid-cols-2 gap-2">
              <SelectBox v-model="qcForm.items[idx].qc_outcome" :options="qcOutcomeOptions" full-width />
              <input v-if="qcForm.items[idx].qc_outcome === 'restockable'"
                v-model.number="qcForm.items[idx].restocked_quantity" type="number" min="0" :max="it.max_qty" class="input" />
            </div>
          </div>
        </div>
        <div>
          <label class="label">QC Notes</label>
          <textarea v-model="qcForm.qc_notes" rows="2" class="input" placeholder="Inspection notes..." />
        </div>
        <div class="flex justify-end gap-2">
          <button type="button" @click="qcTarget = null" class="btn-secondary text-xs py-2 px-4">Cancel</button>
          <button type="submit" :disabled="submitting" class="btn-primary text-xs py-2 px-4">Complete QC</button>
        </div>
      </form>
    </div>

    <!-- Remit COD Modal -->
    <div v-if="remitTarget" class="fixed inset-0 z-[100] flex items-center justify-center p-4"
      style="background-color:rgba(0,0,0,0.5)" @click.self="remitTarget = null">
      <form @submit.prevent="submitRemit" class="w-full max-w-md rounded-xl border p-6 space-y-4"
        style="background-color:var(--surface); border-color:var(--border)">
        <h3 class="font-bold text-base" style="color:var(--text-primary)">
          Record Courier COD Remittance — #{{ remitTarget.order?.order_number }}
        </h3>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="label">Collected Amount</label>
            <input v-model.number="remitForm.collected_amount" type="number" step="0.01" min="0" class="input" required />
          </div>
          <div>
            <label class="label">Courier Fee</label>
            <input v-model.number="remitForm.courier_fee" type="number" step="0.01" min="0" class="input" />
          </div>
        </div>
        <div>
          <label class="label">Deposit / Settlement Ref #</label>
          <input v-model="remitForm.reference_code" class="input" placeholder="BANK-CHQ-2026..." />
        </div>
        <div class="flex justify-end gap-2">
          <button type="button" @click="remitTarget = null" class="btn-secondary text-xs py-2 px-4">Cancel</button>
          <button type="submit" :disabled="submitting" class="btn-primary text-xs py-2 px-4">Mark Remitted</button>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { useToast } from 'vue-toastification'
import BreadcrumbHeader from '@ecom/ui/components/BreadcrumbHeader.vue'
import DataTable from '@ecom/ui/components/DataTable.vue'
import SelectBox from '@ecom/ui/components/SelectBox.vue'
import StatusBadge from '@ecom/ui/components/StatusBadge.vue'
import { returnApi, codCollectionApi } from '@/api'
import { adminInventoryApi } from '@/api/inventory'
import { ClipboardDocumentListIcon, ArrowPathIcon } from '@heroicons/vue/24/outline'

const toast = useToast()
const activeTab = ref('returns')
const submitting = ref(false)

const returns = ref([]), returnPagination = ref(null), loadingReturns = ref(true)
const returnSearch = ref(''), returnStatusFilter = ref('')

const codCollections = ref([]), codPagination = ref(null), loadingCod = ref(true)
const codSearch = ref(''), codStatusFilter = ref('')

const warehouses = ref([])
const arbitrateTarget = ref(null)
const arbitrateForm = reactive({ decision: 'approve_return', warehouse_uuid: '', note: '' })

const qcTarget = ref(null)
const qcForm = reactive({ warehouse_uuid: '', qc_notes: '', items: [] })

const remitTarget = ref(null)
const remitForm = reactive({ collected_amount: 0, courier_fee: 0, reference_code: '' })

const breadcrumbItems = [
  { label: 'Orders', to: '/orders', icon: ClipboardDocumentListIcon },
  { label: 'Returns & COD Ledger', icon: ArrowPathIcon },
]

const returnColumns = [
  { key: 'rma', label: 'RMA & Shop' },
  { key: 'reason', label: 'Customer & Reason' },
  { key: 'amount', label: 'Refund Value' },
  { key: 'status', label: 'Status' },
  { key: 'actions', label: 'Actions', class: 'text-right' },
]

const codColumns = [
  { key: 'order', label: 'Order & Courier' },
  { key: 'amounts', label: 'Cash & Remittance' },
  { key: 'status', label: 'Settlement Status' },
  { key: 'actions', label: 'Actions', class: 'text-right' },
]

const returnStatusOptions = [
  { value: '', label: 'All Statuses' },
  { value: 'requested', label: 'Requested' },
  { value: 'disputed', label: 'Disputed' },
  { value: 'vendor_approved', label: 'Approved' },
  { value: 'pickup_scheduled', label: 'Pickup Scheduled' },
  { value: 'qc_passed', label: 'QC Passed' },
  { value: 'qc_failed', label: 'QC Failed' },
  { value: 'refunded', label: 'Refunded' },
  { value: 'rejected', label: 'Rejected' },
]

const codStatusOptions = [
  { value: '', label: 'All Settlement States' },
  { value: 'collected_by_courier', label: 'Collected by Courier' },
  { value: 'remitted_to_platform', label: 'Remitted to Platform' },
  { value: 'settled_to_vendor', label: 'Settled to Vendor' },
  { value: 'refund_adjusted', label: 'Refund Adjusted' },
]

const arbitrateDecisionOptions = [
  { value: 'approve_return', label: 'Approve Return to Warehouse' },
  { value: 'force_refund', label: 'Force Immediate Refund Override' },
  { value: 'reject', label: 'Reject / Close Dispute' },
]

const qcOutcomeOptions = [
  { value: 'restockable', label: 'Restockable' },
  { value: 'damaged', label: 'Damaged (Write-off)' },
  { value: 'missing', label: 'Missing' },
]

const warehouseOptions = computed(() => [
  { value: '', label: 'Order / Default Warehouse' },
  ...warehouses.value.map(w => ({ value: w.uuid, label: `${w.name} (${w.code})` })),
])

function formatStatus(s) { return String(s || '').replace(/_/g, ' ') }
function mapReturnBadge(s) {
  if (['refunded', 'qc_passed', 'vendor_approved'].includes(s)) return 'approved'
  if (['rejected', 'qc_failed', 'disputed'].includes(s)) return 'rejected'
  return 'pending'
}
function mapCodBadge(s) {
  if (s === 'settled_to_vendor') return 'approved'
  if (s === 'remitted_to_platform') return 'active'
  if (s === 'refund_adjusted') return 'rejected'
  return 'pending'
}

async function loadReturns(page = 1) {
  loadingReturns.value = true
  try {
    const res = await returnApi.list({ page, status: returnStatusFilter.value || undefined, search: returnSearch.value || undefined, per_page: 20 })
    returns.value = res.data?.data || []
    returnPagination.value = res.data?.pagination || res.data?.meta || null
  } finally { loadingReturns.value = false }
}

async function loadCod(page = 1) {
  loadingCod.value = true
  try {
    const res = await codCollectionApi.list({ page, settlement_status: codStatusFilter.value || undefined, search: codSearch.value || undefined, per_page: 20 })
    codCollections.value = res.data?.data || []
    codPagination.value = res.data?.pagination || res.data?.meta || null
  } finally { loadingCod.value = false }
}

function openArbitrateModal(item) {
  arbitrateTarget.value = item
  arbitrateForm.decision = 'approve_return'
  arbitrateForm.warehouse_uuid = item.warehouse?.uuid || ''
  arbitrateForm.note = ''
}

async function submitArbitration() {
  submitting.value = true
  try {
    await returnApi.arbitrate(arbitrateTarget.value.uuid, {
      decision: arbitrateForm.decision,
      warehouse_uuid: arbitrateForm.warehouse_uuid || undefined,
      note: arbitrateForm.note || undefined,
    })
    toast.success('Arbitration saved.')
    arbitrateTarget.value = null
    await loadReturns(returnPagination.value?.current_page || 1)
  } finally { submitting.value = false }
}

function openQcModal(item) {
  qcTarget.value = item
  qcForm.warehouse_uuid = item.warehouse?.uuid || ''
  qcForm.qc_notes = ''
  qcForm.items = (item.items || []).map(it => ({
    return_item_uuid: it.uuid,
    product_name: it.product_name || 'Item',
    max_qty: it.quantity,
    qc_outcome: 'restockable',
    restocked_quantity: it.quantity,
  }))
}

async function submitQc() {
  submitting.value = true
  try {
    await returnApi.submitQc(qcTarget.value.uuid, {
      warehouse_uuid: qcForm.warehouse_uuid || undefined,
      qc_notes: qcForm.qc_notes || undefined,
      auto_refund: true,
      items: qcForm.items.map(i => ({
        return_item_uuid: i.return_item_uuid,
        qc_outcome: i.qc_outcome,
        restocked_quantity: i.qc_outcome === 'restockable' ? Number(i.restocked_quantity || 0) : 0,
      })),
    })
    toast.success('QC recorded & refund processed.')
    qcTarget.value = null
    await Promise.all([loadReturns(1), loadCod(1)])
  } finally { submitting.value = false }
}

function openRemitModal(item) {
  remitTarget.value = item
  remitForm.collected_amount = Number(item.collected_amount || item.expected_amount || 0)
  remitForm.courier_fee = Number(item.courier_fee || 0)
  remitForm.reference_code = item.reference_code || ''
}

async function submitRemit() {
  submitting.value = true
  try {
    await codCollectionApi.remit(remitTarget.value.uuid, remitForm)
    toast.success('COD marked remitted.')
    remitTarget.value = null
    await loadCod(codPagination.value?.current_page || 1)
  } finally { submitting.value = false }
}

async function settleToVendor(item) {
  try {
    await codCollectionApi.settle(item.uuid)
    toast.success('Settled to vendor & commission approved.')
    await loadCod(codPagination.value?.current_page || 1)
  } catch (e) {
    toast.error(e.response?.data?.message || 'Settlement failed.')
  }
}

onMounted(async () => {
  await Promise.all([
    loadReturns(1),
    loadCod(1),
    adminInventoryApi.warehouses({ per_page: 100 }).then(r => { warehouses.value = r.data?.data || [] }).catch(() => {}),
  ])
})
</script>
