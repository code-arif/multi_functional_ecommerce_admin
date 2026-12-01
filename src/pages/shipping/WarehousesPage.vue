<template>
  <div>
    <BreadcrumbHeader :items="breadcrumbItems" />

    <!-- KPI Cards -->
    <div class="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
      <div class="card p-4">
        <p class="text-[11px] font-semibold uppercase" style="color: var(--text-muted)">Warehouses</p>
        <p class="text-xl font-black mt-1" style="color: var(--text-primary)">{{ summary.warehouses || 0 }}</p>
      </div>
      <div class="card p-4">
        <p class="text-[11px] font-semibold uppercase" style="color: var(--text-muted)">Platform Hubs</p>
        <p class="text-xl font-black mt-1" style="color: var(--color-primary)">{{ summary.platform_hubs || 0 }}</p>
      </div>
      <div class="card p-4">
        <p class="text-[11px] font-semibold uppercase" style="color: var(--text-muted)">On Hand</p>
        <p class="text-xl font-black mt-1" style="color: var(--text-primary)">{{ summary.total_on_hand || 0 }}</p>
      </div>
      <div class="card p-4">
        <p class="text-[11px] font-semibold uppercase" style="color: var(--text-muted)">Reserved</p>
        <p class="text-xl font-black mt-1" style="color: var(--warning)">{{ summary.total_reserved || 0 }}</p>
      </div>
      <div class="card p-4">
        <p class="text-[11px] font-semibold uppercase" style="color: var(--text-muted)">Sellable</p>
        <p class="text-xl font-black mt-1" style="color: var(--success)">{{ summary.total_available || 0 }}</p>
      </div>
    </div>

    <!-- Navigation Tabs & Hub Action -->
    <div class="card p-3 mb-5 flex flex-wrap items-center justify-between gap-3">
      <div class="flex flex-wrap gap-2">
        <button
          v-for="tab in tabs"
          :key="tab.key"
          @click="switchTab(tab.key)"
          class="px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors"
          :style="activeTab === tab.key
            ? { backgroundColor: 'var(--color-primary)', color: '#fff' }
            : { border: '1px solid var(--border)', color: 'var(--text-secondary)' }"
        >
          {{ tab.label }}
        </button>
      </div>

      <button @click="openHubModal = true" class="btn-primary text-xs py-2 px-3 inline-flex items-center gap-1.5">
        <Plus class="w-4 h-4" />
        <span>Add Platform Hub</span>
      </button>
    </div>

    <!-- Tab 1: Warehouses & Hubs -->
    <div v-if="activeTab === 'warehouses'" class="w-full overflow-x-auto">
      <DataTable
        :items="warehouses"
        :columns="warehouseColumns"
        :loading="loading"
        :pagination="pagination"
        searchable
        search-placeholder="Search warehouse, code, city..."
        empty-text="No warehouses registered yet"
        @search="q => { search = q; loadTab(1) }"
        @page="loadTab"
      >
        <template #filters>
          <SelectBox v-model="typeFilter" :options="fulfillmentTypeOptions" placeholder="All Types" size="md" @change="loadTab(1)" />
        </template>

        <template #default="{ item }">
          <td class="table-cell">
            <p class="font-semibold text-sm" style="color: var(--text-primary)">{{ item.name }}</p>
            <p class="text-xs font-mono" style="color: var(--text-muted)">{{ item.code || '—' }}</p>
          </td>
          <td class="table-cell text-xs" style="color: var(--text-secondary)">
            {{ item.vendor?.shop_name || 'Platform Central Hub' }}
          </td>
          <td class="table-cell">
            <StatusBadge :value="item.fulfillment_type" />
          </td>
          <td class="table-cell text-xs" style="color: var(--text-secondary)">
            {{ [item.city, item.country].filter(Boolean).join(', ') || '—' }}
          </td>
          <td class="table-cell text-xs">
            <span>On Hand: <strong>{{ item.total_on_hand || 0 }}</strong></span>
            <span class="ml-2" style="color: var(--warning)">Res: <strong>{{ item.total_reserved || 0 }}</strong></span>
          </td>
          <td class="table-cell">
            <StatusBadge :value="item.is_active ? 'active' : 'inactive'" />
          </td>
          <td class="table-cell text-right">
            <button @click="toggleWarehouse(item)" class="px-2.5 py-1 rounded text-xs font-semibold border"
              :style="{ borderColor: 'var(--border)', color: 'var(--text-primary)' }">
              {{ item.is_active ? 'Disable' : 'Enable' }}
            </button>
          </td>
        </template>
      </DataTable>
    </div>

    <!-- Tab 2: Warehouse Stocks -->
    <div v-else-if="activeTab === 'stocks'" class="w-full overflow-x-auto">
      <DataTable
        :items="stocks"
        :columns="stockColumns"
        :loading="loading"
        :pagination="pagination"
        searchable
        search-placeholder="Search product name or SKU..."
        empty-text="No warehouse stock records yet"
        @search="q => { search = q; loadTab(1) }"
        @page="loadTab"
      >
        <template #default="{ item }">
          <td class="table-cell">
            <p class="font-semibold text-sm" style="color: var(--text-primary)">{{ item.product?.name || 'Product' }}</p>
            <p class="text-xs" style="color: var(--text-muted)">SKU: {{ item.variant?.sku || item.product?.sku || '—' }}</p>
          </td>
          <td class="table-cell text-xs" style="color: var(--text-secondary)">
            {{ item.warehouse?.name }} <span class="font-mono">({{ item.warehouse?.code }})</span>
          </td>
          <td class="table-cell text-xs" style="color: var(--text-secondary)">
            {{ item.vendor?.shop_name || 'Platform' }}
          </td>
          <td class="table-cell font-semibold text-sm">{{ item.on_hand_quantity }}</td>
          <td class="table-cell font-semibold text-sm" style="color: var(--warning)">{{ item.reserved_quantity }}</td>
          <td class="table-cell font-bold text-sm" style="color: var(--success)">{{ item.available_quantity }}</td>
        </template>
      </DataTable>
    </div>

    <!-- Tab 3: Stock Transfers -->
    <div v-else-if="activeTab === 'transfers'" class="w-full overflow-x-auto">
      <DataTable
        :items="transfers"
        :columns="transferColumns"
        :loading="loading"
        :pagination="pagination"
        empty-text="No stock transfers found"
        @page="loadTab"
      >
        <template #default="{ item }">
          <td class="table-cell font-mono font-semibold text-xs">{{ item.transfer_number }}</td>
          <td class="table-cell text-xs">{{ item.vendor?.shop_name || 'Platform' }}</td>
          <td class="table-cell text-xs">{{ item.from_warehouse?.name }} → {{ item.to_warehouse?.name }}</td>
          <td class="table-cell"><StatusBadge :value="item.status" /></td>
          <td class="table-cell text-xs" style="color: var(--text-muted)">{{ formatDate(item.created_at) }}</td>
        </template>
      </DataTable>
    </div>

    <!-- Tab 4: Audit Logs -->
    <div v-else class="w-full overflow-x-auto">
      <DataTable
        :items="logs"
        :columns="logColumns"
        :loading="loading"
        :pagination="pagination"
        empty-text="No warehouse inventory logs yet"
        @page="loadTab"
      >
        <template #default="{ item }">
          <td class="table-cell text-sm font-semibold">{{ item.product?.name || 'Product' }}</td>
          <td class="table-cell text-xs">{{ item.warehouse?.name || '—' }}</td>
          <td class="table-cell"><StatusBadge :value="item.type" /></td>
          <td class="table-cell font-bold text-sm" :style="{ color: item.quantity >= 0 ? 'var(--success)' : 'var(--danger)' }">
            {{ item.quantity >= 0 ? '+' : '' }}{{ item.quantity }}
          </td>
          <td class="table-cell text-xs">{{ item.stock_before }} → {{ item.stock_after }}</td>
          <td class="table-cell text-xs" style="color: var(--text-muted)">{{ item.notes || '—' }}</td>
        </template>
      </DataTable>
    </div>

    <!-- Create Platform Hub Modal -->
    <div v-if="openHubModal" class="fixed inset-0 z-[100] flex items-center justify-center p-4"
      style="background-color: rgba(0,0,0,0.5)" @click.self="openHubModal = false">
      <form @submit.prevent="createHub" class="w-full max-w-md rounded-xl border p-6 space-y-4"
        style="background-color: var(--surface); border-color: var(--border)">
        <h3 class="font-bold text-base" style="color: var(--text-primary)">Create Platform Hub / Sortation Center</h3>

        <div>
          <label class="label">Hub Name *</label>
          <input v-model="hubForm.name" class="input" required placeholder="e.g. Dhaka Central Sortation Hub" />
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="label">Hub Type</label>
            <SelectBox v-model="hubForm.fulfillment_type" :options="hubTypeOptions" full-width />
          </div>
          <div>
            <label class="label">Code</label>
            <input v-model="hubForm.code" class="input" placeholder="HUB-DHK-01" />
          </div>
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="label">City</label>
            <input v-model="hubForm.city" class="input" placeholder="Dhaka" />
          </div>
          <div>
            <label class="label">Country</label>
            <input v-model="hubForm.country" class="input" placeholder="Bangladesh" />
          </div>
        </div>
        <div>
          <label class="label">Address</label>
          <input v-model="hubForm.address_line_1" class="input" placeholder="Facility street address" />
        </div>

        <div class="flex justify-end gap-2 pt-2">
          <button type="button" @click="openHubModal = false" class="px-4 py-2 rounded-lg text-xs border"
            style="border-color: var(--border)">Cancel</button>
          <button type="submit" :disabled="savingHub" class="btn-primary text-xs py-2 px-4">
            {{ savingHub ? 'Creating...' : 'Create Hub' }}
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'
import { useToast } from 'vue-toastification'
import { Building2, Plus, Truck } from 'lucide-vue-next'
import BreadcrumbHeader from '@ecom/ui/components/BreadcrumbHeader.vue'
import DataTable from '@ecom/ui/components/DataTable.vue'
import SelectBox from '@ecom/ui/components/SelectBox.vue'
import StatusBadge from '@ecom/ui/components/StatusBadge.vue'
import { adminInventoryApi } from '@/api'

const toast = useToast()

const breadcrumbItems = [
  { label: 'Shipping & Logistics', icon: Truck, to: '/shipping/shipments' },
  { label: 'Warehouses & Stock', icon: Building2 },
]

const tabs = [
  { key: 'warehouses', label: 'Warehouses & Hubs' },
  { key: 'stocks', label: 'Warehouse Stock Ledger' },
  { key: 'transfers', label: 'Stock Transfers' },
  { key: 'logs', label: 'Audit Logs' },
]

const activeTab = ref('warehouses')
const loading = ref(true)
const search = ref('')
const typeFilter = ref('')
const pagination = ref(null)

const summary = reactive({
  warehouses: 0,
  platform_hubs: 0,
  total_on_hand: 0,
  total_reserved: 0,
  total_available: 0,
})

const warehouses = ref([])
const stocks = ref([])
const transfers = ref([])
const logs = ref([])

const openHubModal = ref(false)
const savingHub = ref(false)
const hubForm = reactive({
  name: '',
  code: '',
  fulfillment_type: 'platform_hub',
  city: '',
  country: 'Bangladesh',
  address_line_1: '',
  is_active: true,
})

const fulfillmentTypeOptions = [
  { value: '', label: 'All Types' },
  { value: 'vendor_warehouse', label: 'Vendor Warehouse' },
  { value: 'platform_hub', label: 'Platform Hub' },
  { value: 'sortation_center', label: 'Sortation Center' },
]

const hubTypeOptions = [
  { value: 'platform_hub', label: 'Platform Fulfillment Hub' },
  { value: 'sortation_center', label: 'Sortation / Drop-off Center' },
]

const warehouseColumns = [
  { key: 'name', label: 'Warehouse / Code' },
  { key: 'owner', label: 'Owner' },
  { key: 'type', label: 'Type' },
  { key: 'location', label: 'Location' },
  { key: 'stock', label: 'Inventory' },
  { key: 'status', label: 'Status' },
  { key: 'actions', label: 'Actions', class: 'text-right' },
]

const stockColumns = [
  { key: 'product', label: 'Product / SKU' },
  { key: 'warehouse', label: 'Warehouse' },
  { key: 'vendor', label: 'Vendor' },
  { key: 'on_hand', label: 'On Hand' },
  { key: 'reserved', label: 'Reserved' },
  { key: 'available', label: 'Available' },
]

const transferColumns = [
  { key: 'number', label: 'Transfer #' },
  { key: 'vendor', label: 'Vendor' },
  { key: 'route', label: 'Route' },
  { key: 'status', label: 'Status' },
  { key: 'date', label: 'Created' },
]

const logColumns = [
  { key: 'product', label: 'Product' },
  { key: 'warehouse', label: 'Warehouse' },
  { key: 'type', label: 'Event' },
  { key: 'qty', label: 'Delta' },
  { key: 'balance', label: 'Before → After' },
  { key: 'notes', label: 'Notes' },
]

function formatDate(d) {
  return d ? new Date(d).toLocaleDateString('en-BD', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'
}

async function loadSummary() {
  try {
    const res = await adminInventoryApi.summary()
    Object.assign(summary, res.data?.data || {})
  } catch {}
}

async function loadTab(page = 1) {
  loading.value = true
  try {
    const params = { page, per_page: 20, search: search.value || undefined }
    if (activeTab.value === 'warehouses') {
      if (typeFilter.value) params.fulfillment_type = typeFilter.value
      const res = await adminInventoryApi.warehouses(params)
      warehouses.value = res.data?.data || []
      pagination.value = res.data?.meta || res.data?.pagination || null
    } else if (activeTab.value === 'stocks') {
      const res = await adminInventoryApi.warehouseStocks(params)
      stocks.value = res.data?.data || []
      pagination.value = res.data?.meta || res.data?.pagination || null
    } else if (activeTab.value === 'transfers') {
      const res = await adminInventoryApi.transfers(params)
      transfers.value = res.data?.data || []
      pagination.value = res.data?.meta || res.data?.pagination || null
    } else {
      const res = await adminInventoryApi.logs(params)
      logs.value = res.data?.data || []
      pagination.value = res.data?.meta || res.data?.pagination || null
    }
  } finally {
    loading.value = false
  }
}

function switchTab(tab) {
  activeTab.value = tab
  search.value = ''
  loadTab(1)
}

async function toggleWarehouse(wh) {
  try {
    await adminInventoryApi.updateWarehouse(wh.uuid, { is_active: !wh.is_active })
    toast.success('Warehouse status updated.')
    await Promise.all([loadTab(pagination.value?.current_page || 1), loadSummary()])
  } catch (e) {
    toast.error(e.response?.data?.message || 'Failed to update warehouse.')
  }
}

async function createHub() {
  savingHub.value = true
  try {
    await adminInventoryApi.storeWarehouse({ ...hubForm })
    toast.success('Platform hub created.')
    openHubModal.value = false
    Object.assign(hubForm, { name: '', code: '', fulfillment_type: 'platform_hub', city: '', country: 'Bangladesh', address_line_1: '', is_active: true })
    await Promise.all([loadTab(1), loadSummary()])
  } catch (e) {
    toast.error(e.response?.data?.message || 'Failed to create hub.')
  } finally {
    savingHub.value = false
  }
}

onMounted(() => {
  loadSummary()
  loadTab(1)
})
</script>
