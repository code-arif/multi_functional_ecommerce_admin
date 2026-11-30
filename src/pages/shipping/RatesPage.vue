<template>
  <div class="space-y-5">
    <BreadcrumbHeader :items="breadcrumbItems" />

    <!-- Live Rate Calculator Card -->
    <div class="card p-5 space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 class="text-sm font-bold" style="color:var(--text-primary)">Shipping Rate Calculator</h3>
          <p class="text-xs" style="color:var(--text-muted)">
            Preview exact checkout delivery cost by weight, item count, and free-shipping threshold
          </p>
        </div>
        <div v-if="calcResult !== null" class="px-3.5 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800">
          Calculated Fee: ৳{{ Number(calcResult).toLocaleString() }}
        </div>
      </div>

      <form @submit.prevent="runCalculator" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
        <div class="lg:col-span-2">
          <label class="block text-[11px] font-semibold uppercase tracking-wider mb-1" style="color:var(--text-muted)">Rate Rule</label>
          <SelectBox
            v-model="calc.rate_uuid"
            :options="calcRateOptions"
            placeholder="Select a shipping rate..."
            searchable
            full-width
          />
        </div>
        <div>
          <label class="block text-[11px] font-semibold uppercase tracking-wider mb-1" style="color:var(--text-muted)">Weight (kg)</label>
          <input
            v-model.number="calc.weight"
            type="number"
            step="0.1"
            min="0"
            class="input h-9"
          />
        </div>
        <div>
          <label class="block text-[11px] font-semibold uppercase tracking-wider mb-1" style="color:var(--text-muted)">Order Subtotal (৳)</label>
          <input
            v-model.number="calc.subtotal"
            type="number"
            min="0"
            placeholder="Optional"
            class="input h-9"
          />
        </div>
        <div>
          <button
            type="submit"
            :disabled="calcLoading || !calc.rate_uuid"
            class="btn-primary w-full justify-center py-2 text-xs disabled:opacity-50"
          >
            {{ calcLoading ? 'Calculating...' : 'Calculate' }}
          </button>
        </div>
      </form>
    </div>

    <DataTable
      :items="rates"
      :columns="columns"
      :loading="loading"
      searchable
      :pagination="pagination"
      search-placeholder="Search rate name, courier or zone..."
      empty-icon="💰"
      empty-text="No shipping rates configured yet"
      @search="q => { search = q; load(1) }"
      @page="load"
    >
      <template #filters>
        <SelectBox
          v-model="zoneFilter"
          :options="zoneFilterOptions"
          placeholder="All Zones"
          searchable
          size="md"
          @change="load(1)"
        />
        <SelectBox
          v-model="courierFilter"
          :options="courierFilterOptions"
          placeholder="All Couriers"
          searchable
          size="md"
          @change="load(1)"
        />
        <SelectBox
          v-model="methodFilter"
          :options="methodFilterOptions"
          placeholder="All Methods"
          size="md"
          @change="load(1)"
        />
        <SelectBox
          v-model="statusFilter"
          :options="statusOptions"
          placeholder="All Status"
          size="md"
          @change="load(1)"
        />
      </template>

      <template #actions>
        <button
          @click="openModal(null)"
          class="btn-primary text-xs px-3.5 py-2 inline-flex items-center gap-1.5"
        >
          <PlusIcon class="w-4 h-4" />
          Add Rate
        </button>
        <button
          @click="load(pagination?.current_page || 1)"
          class="px-3 py-2 rounded-lg border border-gray-300 text-gray-600 text-xs font-medium hover:bg-gray-50 transition-colors inline-flex items-center gap-1.5"
          title="Refresh"
        >
          <ArrowPathIcon class="w-4 h-4" />
          Refresh
        </button>
      </template>

      <template #default="{ item }">
        <!-- Rate Name & Method -->
        <td class="table-cell align-top">
          <p class="text-sm font-bold" style="color:var(--text-primary)">{{ item.name }}</p>
          <span
            class="inline-block mt-1 px-2 py-0.5 rounded text-[10px] font-bold uppercase"
            style="background-color:var(--color-primary-pale); color:var(--color-primary)"
          >
            {{ formatMethod(item.method) }}
          </span>
        </td>

        <!-- Zone & Courier -->
        <td class="table-cell align-top">
          <p class="text-xs font-semibold text-gray-800">{{ item.zone?.name || '—' }}</p>
          <p class="text-[11px] text-gray-500">
            {{ item.courier?.display_name || item.courier?.name || '—' }}
          </p>
        </td>

        <!-- Pricing Formula -->
        <td class="table-cell align-top">
          <p class="text-xs font-bold" style="color:var(--text-primary)">
            Base: ৳{{ Number(item.base_rate || 0).toLocaleString() }}
          </p>
          <p class="text-[11px] text-gray-500">
            +৳{{ Number(item.rate_per_kg || 0) }}/kg • +৳{{ Number(item.rate_per_item || 0) }}/item
          </p>
          <p v-if="item.free_shipping_min !== null" class="text-[11px] text-emerald-700 font-medium">
            Free over ৳{{ Number(item.free_shipping_min).toLocaleString() }}
          </p>
        </td>

        <!-- SLA & Weight -->
        <td class="table-cell align-top">
          <p class="text-xs font-semibold text-gray-800">{{ item.estimated_delivery || 'N/A' }}</p>
          <p class="text-[11px] text-gray-500">
            {{ item.max_weight ? `Max ${item.max_weight} kg` : 'No weight cap' }}
          </p>
        </td>

        <!-- Status -->
        <td class="table-cell align-top">
          <StatusBadge
            :value="item.is_active ? 'active' : 'inactive'"
            :label="item.is_active ? 'Active' : 'Inactive'"
          />
        </td>

        <!-- Actions -->
        <td class="table-cell align-top text-right">
          <div class="inline-flex items-center justify-end gap-1.5">
            <Tooltip text="Edit Rate">
              <button
                @click="openModal(item)"
                class="p-1.5 rounded-lg border border-gray-300 text-gray-600 hover:bg-gray-50 transition-colors"
              >
                <PencilSquareIcon class="w-4 h-4" />
              </button>
            </Tooltip>
            <Tooltip text="Delete Rate">
              <button
                @click="deleteTarget = item"
                class="p-1.5 rounded-lg border border-gray-300 hover:border-red-400 text-red-500 hover:bg-red-50 transition-colors"
              >
                <TrashIcon class="w-4 h-4" />
              </button>
            </Tooltip>
          </div>
        </td>
      </template>
    </DataTable>

    <!-- Create / Edit Rate Modal -->
    <Teleport to="body">
      <div v-if="modal.show" class="fixed inset-0 z-[100] flex items-center justify-center p-4">
        <div class="absolute inset-0 bg-slate-900/55 backdrop-blur-sm" @click="modal.show = false" />
        <div
          class="relative w-full max-w-xl bg-white rounded-2xl border border-slate-200 overflow-hidden max-h-[90vh] flex flex-col"
          style="box-shadow: 0 24px 60px rgba(15, 23, 42, 0.25)"
        >
          <div class="px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0">
            <div>
              <h3 class="text-base font-bold text-slate-900">
                {{ modal.editing ? 'Edit Shipping Rate' : 'Add Shipping Rate' }}
              </h3>
              <p class="text-xs text-slate-500 mt-0.5">Pair a zone, courier, and delivery speed with tiered rates</p>
            </div>
            <button @click="modal.show = false" class="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100">
              <XMarkIcon class="w-5 h-5" />
            </button>
          </div>

          <form @submit.prevent="submitForm" class="p-6 overflow-y-auto space-y-4 bg-white">
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label class="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">Zone *</label>
                <SelectBox
                  v-model="form.shipping_zone_uuid"
                  :options="zoneModalOptions"
                  placeholder="Select zone..."
                  searchable
                  full-width
                />
              </div>
              <div>
                <label class="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">Courier *</label>
                <SelectBox
                  v-model="form.courier_uuid"
                  :options="courierModalOptions"
                  placeholder="Select courier..."
                  searchable
                  full-width
                />
              </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label class="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">Rate Name *</label>
                <input
                  v-model="form.name"
                  type="text"
                  required
                  placeholder="e.g. Dhaka Express 24h"
                  class="input input-sm"
                />
              </div>
              <div>
                <label class="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">Method *</label>
                <SelectBox
                  v-model="form.method"
                  :options="methodModalOptions"
                  full-width
                />
              </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label class="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">Base Rate (৳) *</label>
                <input
                  v-model.number="form.base_rate"
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  class="input input-sm"
                />
              </div>
              <div>
                <label class="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">Rate / kg (৳)</label>
                <input
                  v-model.number="form.rate_per_kg"
                  type="number"
                  step="0.01"
                  min="0"
                  class="input input-sm"
                />
              </div>
              <div>
                <label class="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">Rate / Item (৳)</label>
                <input
                  v-model.number="form.rate_per_item"
                  type="number"
                  step="0.01"
                  min="0"
                  class="input input-sm"
                />
              </div>
            </div>

            <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label class="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">Free Min (৳)</label>
                <input
                  v-model="form.free_shipping_min"
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="Optional"
                  class="input input-sm"
                />
              </div>
              <div>
                <label class="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">Max Weight (kg)</label>
                <input
                  v-model="form.max_weight"
                  type="number"
                  step="0.1"
                  min="0"
                  placeholder="Optional"
                  class="input input-sm"
                />
              </div>
              <div>
                <label class="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">Min Days</label>
                <input
                  v-model="form.estimated_days_min"
                  type="number"
                  min="1"
                  placeholder="1"
                  class="input input-sm"
                />
              </div>
              <div>
                <label class="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">Max Days</label>
                <input
                  v-model="form.estimated_days_max"
                  type="number"
                  min="1"
                  placeholder="3"
                  class="input input-sm"
                />
              </div>
            </div>

            <label class="flex items-center gap-2.5 text-xs font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                v-model="form.is_active"
                class="w-4 h-4 rounded cursor-pointer"
                style="accent-color:var(--color-primary)"
              />
              Active Rate Rule
            </label>

            <div class="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button type="button" @click="modal.show = false" class="btn-ghost border text-xs" style="border-color:var(--border)">
                Cancel
              </button>
              <button
                type="submit"
                :disabled="modal.loading || !form.shipping_zone_uuid || !form.courier_uuid"
                class="btn-primary text-xs px-5 py-2 disabled:opacity-50"
              >
                {{ modal.loading ? 'Saving...' : (modal.editing ? 'Save Changes' : 'Create Rate') }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </Teleport>

    <ConfirmModal
      :show="!!deleteTarget"
      title="Delete Shipping Rate"
      :message="`Delete rate rule '${deleteTarget?.name}'?`"
      :loading="deleting"
      @confirm="doDelete"
      @cancel="deleteTarget = null"
    />
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { useToast } from 'vue-toastification'
import BreadcrumbHeader from '@ecom/ui/components/BreadcrumbHeader.vue'
import DataTable from '@ecom/ui/components/DataTable.vue'
import SelectBox from '@ecom/ui/components/SelectBox.vue'
import StatusBadge from '@ecom/ui/components/StatusBadge.vue'
import ConfirmModal from '@ecom/ui/components/ConfirmModal.vue'
import Tooltip from '@ecom/ui/components/Tooltip.vue'
import { shippingApi } from '@/api'
import {
  TruckIcon,
  BanknotesIcon,
  PlusIcon,
  ArrowPathIcon,
  PencilSquareIcon,
  TrashIcon,
  XMarkIcon,
} from '@heroicons/vue/24/outline'

const toast = useToast()

const rates = ref([])
const zones = ref([])
const couriers = ref([])
const pagination = ref(null)
const loading = ref(true)

const search = ref('')
const zoneFilter = ref('')
const courierFilter = ref('')
const methodFilter = ref('')
const statusFilter = ref('all')

const calcLoading = ref(false)
const calcResult = ref(null)
const calc = reactive({
  rate_uuid: '',
  weight: 1,
  item_count: 1,
  subtotal: '',
})

const deleteTarget = ref(null)
const deleting = ref(false)

const modal = reactive({
  show: false,
  loading: false,
  editing: null,
})

const form = reactive({
  shipping_zone_uuid: '',
  courier_uuid: '',
  name: '',
  method: 'standard',
  base_rate: 60,
  rate_per_kg: 0,
  rate_per_item: 0,
  free_shipping_min: '',
  max_weight: '',
  estimated_days_min: '',
  estimated_days_max: '',
  is_active: true,
})

const breadcrumbItems = computed(() => [
  { label: 'Shipping & Logistics', to: '/shipping/shipments', icon: TruckIcon },
  { label: 'Shipping Rates', icon: BanknotesIcon },
])

const methodModalOptions = [
  { value: 'standard', label: 'Standard' },
  { value: 'express', label: 'Express' },
  { value: 'same_day', label: 'Same Day' },
  { value: 'overnight', label: 'Overnight' },
  { value: 'freight', label: 'Freight' },
]

const methodFilterOptions = [
  { value: '', label: 'All Methods' },
  ...methodModalOptions,
]

const statusOptions = [
  { value: 'all', label: 'All Status' },
  { value: 'active', label: 'Active Only' },
  { value: 'inactive', label: 'Inactive Only' },
]

const zoneFilterOptions = computed(() => [
  { value: '', label: 'All Zones' },
  ...zones.value.map(z => ({ value: z.uuid, label: z.name })),
])

const zoneModalOptions = computed(() =>
  zones.value.map(z => ({ value: z.uuid, label: z.name }))
)

const courierFilterOptions = computed(() => [
  { value: '', label: 'All Couriers' },
  ...couriers.value.map(c => ({ value: c.uuid, label: c.display_name || c.name })),
])

const courierModalOptions = computed(() =>
  couriers.value.map(c => ({ value: c.uuid, label: c.display_name || c.name }))
)

const calcRateOptions = computed(() =>
  rates.value.map(r => ({
    value: r.uuid,
    label: `${r.name} (${r.zone?.name || 'Zone'} • ৳${r.base_rate})`,
  }))
)

const columns = [
  { key: 'name', label: 'Rate & Method', class: 'w-52' },
  { key: 'zone', label: 'Zone & Courier', class: 'w-48' },
  { key: 'pricing', label: 'Pricing Rules' },
  { key: 'sla', label: 'Delivery SLA', class: 'w-36' },
  { key: 'status', label: 'Status', class: 'w-28' },
  { key: 'actions', label: 'Actions', class: 'w-28 text-right' },
]

function formatMethod(method) {
  return String(method || '').replace(/_/g, ' ')
}

async function loadOptions() {
  const [zRes, cRes] = await Promise.allSettled([
    shippingApi.zones({ per_page: 100 }),
    shippingApi.couriers({ per_page: 100 }),
  ])
  if (zRes.status === 'fulfilled') zones.value = zRes.value.data?.data || []
  if (cRes.status === 'fulfilled') couriers.value = cRes.value.data?.data || []
}

async function load(page = 1) {
  loading.value = true
  try {
    const { data } = await shippingApi.rates({
      search: search.value || undefined,
      shipping_zone_uuid: zoneFilter.value || undefined,
      courier_uuid: courierFilter.value || undefined,
      method: methodFilter.value || undefined,
      status: statusFilter.value !== 'all' ? statusFilter.value : undefined,
      page,
      per_page: 25,
    })
    rates.value = data.data || []
    pagination.value = data.pagination || data.meta || null
    if (!calc.rate_uuid && rates.value.length) {
      calc.rate_uuid = rates.value[0].uuid
    }
  } catch (err) {
    toast.error(err?.response?.data?.message || 'Failed to load shipping rates')
  } finally {
    loading.value = false
  }
}

async function runCalculator() {
  if (!calc.rate_uuid) return
  calcLoading.value = true
  try {
    const { data } = await shippingApi.calculateRate({
      rate_uuid: calc.rate_uuid,
      weight: Number(calc.weight || 0),
      item_count: Number(calc.item_count || 1),
      subtotal: calc.subtotal !== '' ? Number(calc.subtotal) : undefined,
    })
    calcResult.value = data.data?.cost ?? 0
  } catch (err) {
    toast.error(err?.response?.data?.message || 'Failed to calculate shipping cost')
  } finally {
    calcLoading.value = false
  }
}

function openModal(item) {
  modal.editing = item
  form.shipping_zone_uuid = item?.shipping_zone_uuid || item?.zone?.uuid || ''
  form.courier_uuid = item?.courier_uuid || item?.courier?.uuid || ''
  form.name = item?.name || ''
  form.method = item?.method || 'standard'
  form.base_rate = item?.base_rate ?? 60
  form.rate_per_kg = item?.rate_per_kg ?? 0
  form.rate_per_item = item?.rate_per_item ?? 0
  form.free_shipping_min = item?.free_shipping_min ?? ''
  form.max_weight = item?.max_weight ?? ''
  form.estimated_days_min = item?.estimated_days_min ?? ''
  form.estimated_days_max = item?.estimated_days_max ?? ''
  form.is_active = item ? Boolean(item.is_active) : true
  modal.show = true
}

async function submitForm() {
  modal.loading = true
  try {
    const payload = {
      shipping_zone_uuid: form.shipping_zone_uuid,
      courier_uuid: form.courier_uuid,
      name: form.name.trim(),
      method: form.method,
      base_rate: Number(form.base_rate || 0),
      rate_per_kg: Number(form.rate_per_kg || 0),
      rate_per_item: Number(form.rate_per_item || 0),
      free_shipping_min: form.free_shipping_min !== '' ? Number(form.free_shipping_min) : null,
      max_weight: form.max_weight !== '' ? Number(form.max_weight) : null,
      estimated_days_min: form.estimated_days_min !== '' ? Number(form.estimated_days_min) : null,
      estimated_days_max: form.estimated_days_max !== '' ? Number(form.estimated_days_max) : null,
      is_active: Boolean(form.is_active),
    }

    if (modal.editing) {
      await shippingApi.updateRate(modal.editing.uuid, payload)
      toast.success('Shipping rate updated')
    } else {
      await shippingApi.createRate(payload)
      toast.success('Shipping rate created')
    }

    modal.show = false
    await load(pagination.value?.current_page || 1)
  } catch (err) {
    toast.error(err?.response?.data?.message || 'Failed to save shipping rate')
  } finally {
    modal.loading = false
  }
}

async function doDelete() {
  if (!deleteTarget.value) return
  deleting.value = true
  try {
    await shippingApi.deleteRate(deleteTarget.value.uuid)
    toast.success('Shipping rate deleted')
    deleteTarget.value = null
    await load(pagination.value?.current_page || 1)
  } catch (err) {
    toast.error(err?.response?.data?.message || 'Failed to delete rate')
  } finally {
    deleting.value = false
  }
}

onMounted(async () => {
  await Promise.all([loadOptions(), load(1)])
})
</script>
