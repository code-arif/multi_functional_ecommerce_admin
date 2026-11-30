<template>
  <div class="space-y-5">
    <BreadcrumbHeader :items="breadcrumbItems" />

    <!-- KPI Strip -->
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <div class="card p-4 flex items-center justify-between">
        <div>
          <p class="text-xs font-medium uppercase tracking-wider" style="color:var(--text-muted)">Total Pickups</p>
          <p class="text-2xl font-bold mt-1" style="color:var(--text-primary)">
            {{ Number(summary.total_pickups || 0).toLocaleString() }}
          </p>
        </div>
        <div
          class="w-10 h-10 rounded-xl flex items-center justify-center"
          style="background-color:var(--color-primary-pale); color:var(--color-primary)"
        >
          <ClipboardDocumentListIcon class="w-5 h-5" />
        </div>
      </div>

      <div class="card p-4 flex items-center justify-between">
        <div>
          <p class="text-xs font-medium uppercase tracking-wider" style="color:var(--text-muted)">Pending Queue</p>
          <p class="text-2xl font-bold mt-1 text-amber-600">
            {{ Number(summary.pending_pickups || 0).toLocaleString() }}
          </p>
        </div>
        <div class="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
          <ClockIcon class="w-5 h-5" />
        </div>
      </div>

      <div class="card p-4 flex items-center justify-between">
        <div>
          <p class="text-xs font-medium uppercase tracking-wider" style="color:var(--text-muted)">Scheduled</p>
          <p class="text-2xl font-bold mt-1" style="color:var(--color-primary)">
            {{ Number(summary.scheduled_pickups || 0).toLocaleString() }}
          </p>
        </div>
        <div
          class="w-10 h-10 rounded-xl flex items-center justify-center"
          style="background-color:var(--color-primary-pale); color:var(--color-primary)"
        >
          <CalendarIcon class="w-5 h-5" />
        </div>
      </div>

      <div class="card p-4 flex items-center justify-between">
        <div>
          <p class="text-xs font-medium uppercase tracking-wider" style="color:var(--text-muted)">Collected</p>
          <p class="text-2xl font-bold mt-1 text-emerald-600">
            {{ Number(summary.completed_pickups || 0).toLocaleString() }}
          </p>
        </div>
        <div class="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
          <CheckCircleIcon class="w-5 h-5" />
        </div>
      </div>
    </div>

    <DataTable
      :items="pickups"
      :columns="columns"
      :loading="loading"
      searchable
      :pagination="pagination"
      search-placeholder="Search reference code, contact name, phone or vendor..."
      empty-icon="📦"
      empty-text="No pickup requests match the current filters"
      @search="q => { search = q; load(1) }"
      @page="load"
    >
      <template #filters>
        <SelectBox
          v-model="statusFilter"
          :options="statusOptions"
          placeholder="All Status"
          size="md"
          @change="load(1)"
        />
        <SelectBox
          v-model="courierFilter"
          :options="courierOptions"
          placeholder="All Couriers"
          searchable
          size="md"
          @change="load(1)"
        />
        <SelectBox
          v-model="vendorFilter"
          :options="vendorOptions"
          placeholder="All Vendors"
          searchable
          size="md"
          @change="load(1)"
        />
      </template>

      <template #actions>
        <button
          @click="exportCsv"
          class="px-3 py-2 rounded-lg border border-gray-300 text-gray-600 text-xs font-medium hover:bg-gray-50 transition-colors inline-flex items-center gap-1.5"
          title="Export CSV"
        >
          <Download class="w-4 h-4" />
          Export
        </button>
        <button
          @click="refreshAll"
          class="px-3 py-2 rounded-lg border border-gray-300 text-gray-600 text-xs font-medium hover:bg-gray-50 transition-colors inline-flex items-center gap-1.5"
          title="Refresh"
        >
          <ArrowPathIcon class="w-4 h-4" />
          Refresh
        </button>
      </template>

      <template #default="{ item }">
        <!-- Reference & Vendor -->
        <td class="table-cell align-top">
          <p class="font-mono text-xs font-bold" style="color:var(--text-primary)">
            {{ item.reference_code }}
          </p>
          <p class="text-xs font-medium mt-0.5" style="color:var(--color-primary)">
            {{ item.vendor?.shop_name || 'Vendor Store' }}
          </p>
          <p class="text-[11px] text-gray-500">
            Courier: {{ item.courier?.display_name || item.courier?.name || '—' }}
          </p>
        </td>

        <!-- Schedule & Address -->
        <td class="table-cell align-top max-w-xs">
          <p class="text-xs font-semibold" style="color:var(--text-primary)">
            {{ item.pickup_date }} ({{ formatTimeRange(item.pickup_time_from, item.pickup_time_to) }})
          </p>
          <p class="text-[11px] text-gray-600 mt-0.5 line-clamp-2">
            {{ item.address }}
          </p>
          <p class="text-[11px] text-gray-500 mt-0.5">
            {{ item.contact_name }} • {{ item.contact_phone }}
          </p>
        </td>

        <!-- Parcels -->
        <td class="table-cell align-top">
          <span class="text-xs font-semibold" style="color:var(--text-primary)">
            {{ Array.isArray(item.parcels) ? `${item.parcels.length} parcel group(s)` : 'Standard batch' }}
          </span>
          <p v-if="item.notes" class="text-[11px] text-gray-500 line-clamp-2 mt-0.5">
            {{ item.notes }}
          </p>
        </td>

        <!-- Status -->
        <td class="table-cell align-top">
          <StatusBadge :value="mapStatusBadge(item.status)" :label="formatStatus(item.status)" />
          <p class="text-[11px] text-gray-500 mt-1">
            {{ formatDateTime(item.picked_up_at || item.scheduled_at || item.created_at) }}
          </p>
        </td>

        <!-- Actions -->
        <td class="table-cell align-top text-right">
          <div class="inline-flex items-center justify-end gap-1.5">
            <button
              v-if="item.status === 'pending'"
              @click="schedulePickup(item)"
              :disabled="busyUuid === item.uuid"
              class="btn-primary text-xs px-2.5 py-1.5 disabled:opacity-50"
            >
              Schedule
            </button>
            <button
              v-if="['pending', 'scheduled'].includes(item.status)"
              @click="markCollected(item)"
              :disabled="busyUuid === item.uuid"
              class="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold disabled:opacity-50"
            >
              Picked Up
            </button>
            <span
              v-if="['picked_up', 'cancelled', 'failed'].includes(item.status)"
              class="text-[11px] text-gray-400 font-medium px-2"
            >
              Completed
            </span>
          </div>
        </td>
      </template>
    </DataTable>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useToast } from 'vue-toastification'
import BreadcrumbHeader from '@ecom/ui/components/BreadcrumbHeader.vue'
import DataTable from '@ecom/ui/components/DataTable.vue'
import SelectBox from '@ecom/ui/components/SelectBox.vue'
import StatusBadge from '@ecom/ui/components/StatusBadge.vue'
import { useCsvExport } from '@ecom/ui/composables/useCsvExport'
import { shippingApi, vendorApi } from '@/api'
import { Download } from 'lucide-vue-next'
import {
  TruckIcon,
  ClipboardDocumentListIcon,
  ClockIcon,
  CalendarIcon,
  CheckCircleIcon,
  ArrowPathIcon,
} from '@heroicons/vue/24/outline'

const toast = useToast()
const { exportToCsv } = useCsvExport()

const pickups = ref([])
const couriers = ref([])
const vendors = ref([])
const pagination = ref(null)
const loading = ref(true)
const busyUuid = ref(null)

const search = ref('')
const statusFilter = ref('all')
const courierFilter = ref('')
const vendorFilter = ref('')

const summary = ref({
  total_pickups: 0,
  pending_pickups: 0,
  scheduled_pickups: 0,
  completed_pickups: 0,
})

const breadcrumbItems = computed(() => [
  { label: 'Shipping & Logistics', to: '/shipping/shipments', icon: TruckIcon },
  { label: 'Pickup Requests', icon: ClipboardDocumentListIcon },
])

const statusOptions = [
  { value: 'all', label: 'All Statuses' },
  { value: 'pending', label: 'Pending' },
  { value: 'scheduled', label: 'Scheduled' },
  { value: 'picked_up', label: 'Picked Up' },
  { value: 'cancelled', label: 'Cancelled' },
  { value: 'failed', label: 'Failed' },
]

const courierOptions = computed(() => [
  { value: '', label: 'All Couriers' },
  ...couriers.value.map(c => ({ value: c.uuid, label: c.display_name || c.name })),
])

const vendorOptions = computed(() => [
  { value: '', label: 'All Vendors' },
  ...vendors.value.map(v => ({ value: v.uuid, label: v.shop_name })),
])

const columns = [
  { key: 'reference', label: 'Reference & Vendor', class: 'w-56' },
  { key: 'schedule', label: 'Pickup Slot & Address' },
  { key: 'parcels', label: 'Parcels & Notes', class: 'w-48' },
  { key: 'status', label: 'Status', class: 'w-36' },
  { key: 'actions', label: 'Actions', class: 'w-40 text-right' },
]

function mapStatusBadge(status) {
  if (status === 'picked_up') return 'approved'
  if (['cancelled', 'failed'].includes(status)) return 'rejected'
  if (status === 'scheduled') return 'active'
  return 'pending'
}

function formatStatus(status) {
  return String(status || '').replace(/_/g, ' ')
}

function formatTimeRange(from, to) {
  if (!from && !to) return 'Anytime'
  return `${String(from || '').slice(0, 5)} - ${String(to || '').slice(0, 5)}`
}

function formatDateTime(iso) {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

async function loadSummary() {
  try {
    const { data } = await shippingApi.summary()
    if (data.data) summary.value = data.data
  } catch {
    // Non-blocking KPI refresh
  }
}

async function loadFilters() {
  const [cRes, vRes] = await Promise.allSettled([
    shippingApi.couriers({ per_page: 100 }),
    vendorApi.list({ per_page: 100 }),
  ])
  if (cRes.status === 'fulfilled') couriers.value = cRes.value.data?.data || []
  if (vRes.status === 'fulfilled') vendors.value = vRes.value.data?.data || []
}

async function load(page = 1) {
  loading.value = true
  try {
    const { data } = await shippingApi.pickups({
      search: search.value || undefined,
      status: statusFilter.value !== 'all' ? statusFilter.value : undefined,
      courier_uuid: courierFilter.value || undefined,
      vendor_uuid: vendorFilter.value || undefined,
      page,
      per_page: 20,
    })

    pickups.value = data.data || []
    pagination.value = data.pagination || data.meta || null
  } catch (err) {
    toast.error(err?.response?.data?.message || 'Failed to load pickup requests')
  } finally {
    loading.value = false
  }
}

async function refreshAll() {
  await Promise.all([loadSummary(), load(pagination.value?.current_page || 1)])
}

async function schedulePickup(item) {
  busyUuid.value = item.uuid
  try {
    await shippingApi.schedulePickup(item.uuid)
    toast.success('Pickup scheduled')
    await refreshAll()
  } catch (err) {
    toast.error(err?.response?.data?.message || 'Failed to schedule pickup')
  } finally {
    busyUuid.value = null
  }
}

async function markCollected(item) {
  busyUuid.value = item.uuid
  try {
    await shippingApi.markPickedUp(item.uuid)
    toast.success('Pickup marked as collected')
    await refreshAll()
  } catch (err) {
    toast.error(err?.response?.data?.message || 'Failed to mark pickup collected')
  } finally {
    busyUuid.value = null
  }
}

function exportCsv() {
  if (!pickups.value.length) return toast.warning('Nothing to export')
  const rows = pickups.value.map(p => ({
    Reference: p.reference_code,
    Vendor: p.vendor?.shop_name || '',
    Courier: p.courier?.name || '',
    PickupDate: p.pickup_date || '',
    Slot: formatTimeRange(p.pickup_time_from, p.pickup_time_to),
    Contact: `${p.contact_name} (${p.contact_phone})`,
    Address: p.address,
    Status: p.status,
  }))
  exportToCsv('admin_pickup_requests.csv', rows)
}

onMounted(async () => {
  await Promise.all([loadSummary(), loadFilters(), load(1)])
})
</script>
