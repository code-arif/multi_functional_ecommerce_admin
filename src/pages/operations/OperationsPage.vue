<template>
  <div class="animate-in">
    <PageHeader title="Operations" subtitle="Marketplace health for the last 30 days, with a frozen daily trail" />

    <div v-if="loading" class="card p-10 text-center text-sm" style="color: var(--text-muted)">Loading operations…</div>

    <template v-else>
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
        <div v-for="kpi in kpis" :key="kpi.label" class="card p-4">
          <p class="text-[10px] font-semibold uppercase tracking-wide" style="color: var(--text-muted)">{{ kpi.label }}</p>
          <p class="text-xl font-bold mt-1" :style="{ color: kpi.tone || 'var(--text-primary)' }">{{ kpi.value }}</p>
          <p class="text-[11px] mt-1" style="color: var(--text-muted)">{{ kpi.note }}</p>
        </div>
      </div>

      <div class="grid lg:grid-cols-2 gap-6 mb-6">
        <div class="card p-5">
          <h3 class="text-sm font-bold mb-4" style="color: var(--text-primary)">Orders by status</h3>
          <div class="space-y-2">
            <div v-for="(count, status) in operations.orders_by_status" :key="status"
              class="flex items-center justify-between text-sm">
              <span class="capitalize" style="color: var(--text-secondary)">{{ status.replaceAll('_', ' ') }}</span>
              <span class="font-semibold" style="color: var(--text-primary)">{{ count }}</span>
            </div>
          </div>
        </div>

        <div class="card p-5">
          <h3 class="text-sm font-bold mb-4" style="color: var(--text-primary)">Vendors & stock</h3>
          <div class="space-y-2 text-sm">
            <div class="flex justify-between"><span style="color: var(--text-secondary)">Active vendors</span><span class="font-semibold">{{ operations.vendor_health.active }}</span></div>
            <div class="flex justify-between"><span style="color: var(--text-secondary)">Pending vendors</span><span class="font-semibold">{{ operations.vendor_health.pending }}</span></div>
            <div class="flex justify-between"><span style="color: var(--text-secondary)">Suspended vendors</span><span class="font-semibold">{{ operations.vendor_health.suspended }}</span></div>
            <div class="flex justify-between"><span style="color: var(--text-secondary)">Low stock items</span><span class="font-semibold">{{ operations.low_stock }}</span></div>
            <div class="flex justify-between"><span style="color: var(--text-secondary)">Out of stock</span><span class="font-semibold">{{ operations.out_of_stock }}</span></div>
          </div>
        </div>
      </div>

      <div class="card overflow-hidden">
        <div class="px-5 py-4 border-b" style="border-color: var(--border-light)">
          <h3 class="text-sm font-bold" style="color: var(--text-primary)">Daily snapshots</h3>
          <p class="text-xs mt-0.5" style="color: var(--text-muted)">Written by <code>metrics:snapshot</code> at 00:15 so yesterday's numbers never move.</p>
        </div>
        <table class="w-full text-sm">
          <thead>
            <tr class="text-left text-[11px] uppercase tracking-wide" style="color: var(--text-muted)">
              <th class="px-5 py-2">Date</th>
              <th class="px-5 py-2">GMV</th>
              <th class="px-5 py-2">Orders</th>
              <th class="px-5 py-2">SLA breaches</th>
              <th class="px-5 py-2">Refund rate</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="snapshot in snapshots" :key="snapshot.id" class="border-t" style="border-color: var(--border-light)">
              <td class="px-5 py-2.5">{{ formatDate(snapshot.captured_on) }}</td>
              <td class="px-5 py-2.5">৳{{ Number(snapshot.metrics.gmv).toLocaleString() }}</td>
              <td class="px-5 py-2.5">{{ snapshot.metrics.total_orders }}</td>
              <td class="px-5 py-2.5">{{ snapshot.metrics.sla_breaches }}</td>
              <td class="px-5 py-2.5">{{ snapshot.metrics.refund_rate }}%</td>
            </tr>
            <tr v-if="!snapshots.length">
              <td colspan="5" class="px-5 py-10 text-center text-xs" style="color: var(--text-muted)">
                No snapshots yet — run <code>php artisan metrics:snapshot</code>.
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </template>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import PageHeader from '@ecom/ui/components/PageHeader.vue'
import { dashboardApi } from '@/api'

const loading = ref(true)
const operations = ref({
  gmv: 0,
  total_orders: 0,
  sla_breaches: 0,
  refund_rate: 0,
  low_stock: 0,
  out_of_stock: 0,
  failed_payments: 0,
  orders_by_status: {},
  vendor_health: { active: 0, pending: 0, suspended: 0 },
})
const snapshots = ref([])

const kpis = computed(() => [
  { label: 'GMV (30d)', value: `৳${Number(operations.value.gmv).toLocaleString()}`, note: 'paid orders only' },
  { label: 'Orders (30d)', value: operations.value.total_orders, note: 'all statuses' },
  { label: 'SLA breaches', value: operations.value.sla_breaches, note: 'still open and overdue' },
  { label: 'Refund rate', value: `${operations.value.refund_rate}%`, note: 'refunds over paid orders' },
  { label: 'Failed payments', value: operations.value.failed_payments, note: 'last 30 days', tone: operations.value.failed_payments ? '#DC2626' : null },
  { label: 'Low stock', value: operations.value.low_stock, note: 'at or below threshold' },
  { label: 'Out of stock', value: operations.value.out_of_stock, note: 'cannot be sold' },
  { label: 'Pending vendors', value: operations.value.vendor_health.pending, note: 'awaiting approval' },
])

function formatDate(value) {
  return new Date(value).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

onMounted(async () => {
  try {
    const { data } = await dashboardApi.stats()
    operations.value = { ...operations.value, ...(data.data?.operations || {}) }
    snapshots.value = data.data?.snapshots || []
  } finally {
    loading.value = false
  }
})
</script>
