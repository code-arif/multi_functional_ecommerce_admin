<template>
  <div class="space-y-5">
    <div class="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 class="text-xl font-black">Commission Approval Queue</h1>
        <p class="mt-1 text-sm" :style="{ color: 'var(--text-secondary)' }">
          Approving releases the vendor's net earning into their wallet. Nothing else does.
        </p>
      </div>

      <div class="flex gap-2 items-center">
        <select v-model="filters.status" @change="load(1)" class="rounded-xl border px-3 py-2 text-sm"
          :style="inputStyle">
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="cancelled">Cancelled</option>
          <option value="">All</option>
        </select>
        <button v-if="canManage" @click="approveSelected" :disabled="!selected.length || busy"
          class="px-4 py-2 rounded-xl text-sm font-semibold text-white disabled:opacity-40"
          :style="{ backgroundColor: 'var(--color-primary)' }">
          Approve selected ({{ selected.length }})
        </button>
      </div>
    </div>

    <div class="rounded-2xl border overflow-hidden" :style="panelStyle">
      <table class="w-full text-sm">
        <thead :style="{ backgroundColor: 'var(--surface-hover)' }">
          <tr class="text-left">
            <th class="p-3 w-10">
              <input type="checkbox" :checked="allSelected" @change="toggleAll" :disabled="!canManage" />
            </th>
            <th class="p-3">Order</th>
            <th class="p-3">Base</th>
            <th class="p-3">Rate</th>
            <th class="p-3">Commission</th>
            <th class="p-3">Vendor earns</th>
            <th class="p-3">Status</th>
            <th class="p-3 text-right">Action</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="c in rows" :key="c.uuid" class="border-t" :style="{ borderColor: 'var(--border)' }">
            <td class="p-3">
              <input v-if="c.status === 'pending'" type="checkbox" :value="c.uuid" v-model="selected" :disabled="!canManage" />
            </td>
            <td class="p-3 font-semibold">{{ c.order_number || c.order_uuid?.slice(0, 8) || '—' }}</td>
            <td class="p-3">{{ money(c.commission_base) }}</td>
            <td class="p-3">{{ c.commission_rate }}%</td>
            <td class="p-3">{{ money(c.commission_amount) }}</td>
            <td class="p-3 font-semibold">{{ money(c.net_earning) }}</td>
            <td class="p-3">
              <span class="text-xs font-bold px-2 py-1 rounded-lg" :style="statusStyle(c.status)">{{ c.status }}</span>
            </td>
            <td class="p-3 text-right">
              <button v-if="c.status === 'pending'" @click="approve(c)" :disabled="busy || !canManage"
                class="px-3 py-1.5 rounded-lg text-xs font-semibold text-white disabled:opacity-40"
                :style="{ backgroundColor: 'var(--color-primary)' }">Approve</button>
              <span v-else class="text-xs" :style="{ color: 'var(--text-secondary)' }">—</span>
            </td>
          </tr>
          <tr v-if="!loading && !rows.length">
            <td colspan="8" class="p-8 text-center text-sm" :style="{ color: 'var(--text-secondary)' }">
              Nothing waiting.
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div class="flex items-center justify-between text-sm" :style="{ color: 'var(--text-secondary)' }">
      <span>{{ pagination.total }} rows</span>
      <div class="flex gap-2">
        <button @click="load(pagination.current_page - 1)" :disabled="pagination.current_page <= 1"
          class="px-3 py-1.5 rounded-lg border disabled:opacity-40" :style="{ borderColor: 'var(--border)' }">Prev</button>
        <button @click="load(pagination.current_page + 1)" :disabled="pagination.current_page >= pagination.last_page"
          class="px-3 py-1.5 rounded-lg border disabled:opacity-40" :style="{ borderColor: 'var(--border)' }">Next</button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useToast } from 'vue-toastification'
import { financeApi } from '@/api'
import { useAuthStore } from '@/stores/auth'

const toast = useToast()
const auth = useAuthStore()
const canManage = computed(() => auth.can('finance.manage'))

const rows = ref([])
const selected = ref([])
const loading = ref(false)
const busy = ref(false)
const filters = ref({ status: 'pending' })
const pagination = ref({ total: 0, current_page: 1, last_page: 1 })

const allSelected = computed(() => rows.value.filter(r => r.status === 'pending').every(r => selected.value.includes(r.uuid)) && selected.value.length > 0)

const panelStyle = computed(() => ({ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }))
const inputStyle = computed(() => ({ borderColor: 'var(--border)', backgroundColor: 'var(--surface)', color: 'var(--text-primary)' }))

function statusStyle(status) {
  const map = {
    pending: { backgroundColor: 'color-mix(in srgb, var(--warning) 15%, transparent)', color: 'var(--warning)' },
    approved: { backgroundColor: 'color-mix(in srgb, var(--success) 15%, transparent)', color: 'var(--success)' },
  }
  return map[status] || { backgroundColor: 'var(--surface-hover)', color: 'var(--text-secondary)' }
}

function money(v) {
  return '৳' + Number(v || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })
}

async function load(page = 1) {
  loading.value = true
  try {
    const res = await financeApi.commissions({ ...filters.value, page, per_page: 20 })
    rows.value = res.data.data
    pagination.value = res.data.pagination
    selected.value = []
  } catch {
    toast.error('Could not load the commission queue.')
  } finally {
    loading.value = false
  }
}

function toggleAll(e) {
  selected.value = e.target.checked ? rows.value.filter(r => r.status === 'pending').map(r => r.uuid) : []
}

async function approve(row) {
  busy.value = true
  try {
    await financeApi.approveCommission(row.uuid)
    toast.success('Commission approved.')
    await load(pagination.value.current_page)
  } catch (e) {
    toast.error(e.response?.data?.message || 'Could not approve that commission.')
  } finally {
    busy.value = false
  }
}

async function approveSelected() {
  busy.value = true
  let ok = 0
  let failed = 0
  for (const uuid of [...selected.value]) {
    try {
      await financeApi.approveCommission(uuid)
      ok++
    } catch {
      failed++
    }
  }
  toast[failed ? 'warning' : 'success'](
    failed ? `${ok} approved, ${failed} could not be (already processed?).` : `${ok} commission(s) approved.`,
  )
  busy.value = false
  await load(pagination.value.current_page)
}

onMounted(() => load(1))
</script>
