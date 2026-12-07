<template>
  <div class="space-y-5">
    <div class="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 class="text-xl font-black">Payout Requests</h1>
        <p class="mt-1 text-sm" :style="{ color: 'var(--text-secondary)' }">
          Approve moves the request into the payment run; Complete confirms the bank transfer. Both are audited.
        </p>
      </div>
      <div class="flex gap-2 items-center">
        <select v-model="filters.status" @change="load(1)" class="rounded-xl border px-3 py-2 text-sm"
          :style="{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)', color: 'var(--text-primary)' }">
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="completed">Completed</option>
          <option value="rejected">Rejected</option>
          <option value="">All</option>
        </select>
        <button v-if="canManage" @click="approveSelected" :disabled="!selected.length || busy"
          class="px-4 py-2 rounded-xl text-sm font-semibold text-white disabled:opacity-40"
          :style="{ backgroundColor: 'var(--color-primary)' }">
          Approve selected ({{ selected.length }})
        </button>
      </div>
    </div>

    <div class="grid grid-cols-2 lg:grid-cols-4 gap-3">
      <div v-for="card in cards" :key="card.label" class="rounded-2xl border p-4"
        :style="{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }">
        <p class="text-[11px] font-bold uppercase tracking-wide" :style="{ color: 'var(--text-secondary)' }">{{ card.label }}</p>
        <p class="mt-1 text-lg font-black">{{ card.value }}</p>
      </div>
    </div>

    <div class="rounded-2xl border overflow-hidden" :style="{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }">
      <table class="w-full text-sm">
        <thead :style="{ backgroundColor: 'var(--surface-hover)' }">
          <tr class="text-left">
            <th class="p-3 w-10">
              <input type="checkbox" :checked="allSelected" @change="toggleAll" :disabled="!canManage" />
            </th>
            <th class="p-3">Shop</th>
            <th class="p-3">Method</th>
            <th class="p-3">Amount</th>
            <th class="p-3">Requested</th>
            <th class="p-3">Status</th>
            <th class="p-3 text-right">Actions</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="p in rows" :key="p.uuid" class="border-t" :style="{ borderColor: 'var(--border)' }">
            <td class="p-3">
              <input v-if="p.status === 'pending'" type="checkbox" :value="p.uuid" v-model="selected" :disabled="!canManage" />
            </td>
            <td class="p-3">
              <p class="font-semibold">{{ p.vendor?.shop_name || ('Vendor #' + p.vendor_id) }}</p>
              <p class="text-xs" :style="{ color: 'var(--text-secondary)' }">{{ p.vendor?.email }}</p>
            </td>
            <td class="p-3 capitalize">{{ p.payment_method || '—' }}</td>
            <td class="p-3 font-semibold">{{ money(p.amount) }}</td>
            <td class="p-3 text-xs">{{ date(p.created_at) }}</td>
            <td class="p-3">
              <span class="text-xs font-bold px-2 py-1 rounded-lg" :style="statusStyle(p.status)">{{ p.status }}</span>
              <p v-if="p.admin_notes" class="mt-1 text-[11px]" :style="{ color: 'var(--text-secondary)' }">{{ p.admin_notes }}</p>
            </td>
            <td class="p-3 text-right space-x-1">
              <template v-if="canManage">
                <button v-if="p.status === 'pending'" @click="approve(p)" :disabled="busy"
                  class="px-3 py-1.5 rounded-lg text-xs font-semibold text-white"
                  :style="{ backgroundColor: 'var(--color-primary)' }">Approve</button>
                <button v-if="p.status === 'pending'" @click="openReject(p)" :disabled="busy"
                  class="px-3 py-1.5 rounded-lg text-xs font-semibold border"
                  :style="{ borderColor: 'var(--danger)', color: 'var(--danger)' }">Reject</button>
                <button v-if="p.status === 'approved'" @click="complete(p)" :disabled="busy"
                  class="px-3 py-1.5 rounded-lg text-xs font-semibold text-white"
                  :style="{ backgroundColor: 'var(--success)' }">Mark paid</button>
              </template>
              <span v-if="!canManage || (p.status !== 'pending' && p.status !== 'approved')" class="text-xs"
                :style="{ color: 'var(--text-secondary)' }">—</span>
            </td>
          </tr>
          <tr v-if="!loading && !rows.length">
            <td colspan="7" class="p-8 text-center text-sm" :style="{ color: 'var(--text-secondary)' }">No payouts here.</td>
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

    <!-- Reject -->
    <div v-if="rejecting" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
      <form @submit.prevent="confirmReject" class="w-full max-w-sm rounded-2xl p-6 space-y-3"
        :style="{ backgroundColor: 'var(--surface)' }">
        <h2 class="text-lg font-bold">Reject payout</h2>
        <p class="text-sm" :style="{ color: 'var(--text-secondary)' }">
          {{ money(rejecting.amount) }} to {{ rejecting.vendor?.shop_name || 'this vendor' }}. The reason is shown to them.
        </p>
        <textarea v-model="reason" rows="3" required maxlength="500"
          class="w-full rounded-xl border px-3 py-2 text-sm"
          :style="{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)', color: 'var(--text-primary)' }"></textarea>
        <div class="flex justify-end gap-2">
          <button type="button" @click="rejecting = null" class="px-4 py-2 rounded-xl text-sm font-semibold border"
            :style="{ borderColor: 'var(--border)', color: 'var(--text-secondary)' }">Cancel</button>
          <button type="submit" :disabled="busy || !reason.trim()"
            class="px-4 py-2 rounded-xl text-sm font-semibold text-white disabled:opacity-40"
            :style="{ backgroundColor: 'var(--danger)' }">Reject</button>
        </div>
      </form>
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
const summary = ref({})
const selected = ref([])
const loading = ref(false)
const busy = ref(false)
const rejecting = ref(null)
const reason = ref('')
const filters = ref({ status: 'pending' })
const pagination = ref({ total: 0, current_page: 1, last_page: 1 })

const allSelected = computed(() =>
  rows.value.filter(r => r.status === 'pending').every(r => selected.value.includes(r.uuid)) && selected.value.length > 0)

const cards = computed(() => [
  { label: 'Earned (all time)', value: money(summary.value.total_earned) },
  { label: 'Withdrawn', value: money(summary.value.total_withdrawn) },
  { label: 'Still owed', value: money(summary.value.pending_balance) },
  { label: 'Vendors due', value: String(summary.value.vendors_due ?? 0) },
])

function money(v) {
  return '৳' + Number(v || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })
}

function date(iso) {
  return iso ? new Date(iso).toLocaleString() : '—'
}

function statusStyle(status) {
  const map = {
    pending: { backgroundColor: 'color-mix(in srgb, var(--warning) 15%, transparent)', color: 'var(--warning)' },
    approved: { backgroundColor: 'color-mix(in srgb, var(--color-primary) 15%, transparent)', color: 'var(--color-primary)' },
    completed: { backgroundColor: 'color-mix(in srgb, var(--success) 15%, transparent)', color: 'var(--success)' },
    rejected: { backgroundColor: 'color-mix(in srgb, var(--danger) 15%, transparent)', color: 'var(--danger)' },
  }
  return map[status] || { backgroundColor: 'var(--surface-hover)', color: 'var(--text-secondary)' }
}

async function load(page = 1) {
  loading.value = true
  try {
    const [listRes, sumRes] = await Promise.all([
      financeApi.payouts({ ...filters.value, page, per_page: 20 }),
      financeApi.payoutSummary(),
    ])
    rows.value = listRes.data.data
    pagination.value = listRes.data.pagination
    summary.value = sumRes.data.data
    selected.value = []
  } catch {
    toast.error('Could not load payouts.')
  } finally {
    loading.value = false
  }
}

function toggleAll(e) {
  selected.value = e.target.checked ? rows.value.filter(r => r.status === 'pending').map(r => r.uuid) : []
}

async function approve(p) {
  busy.value = true
  try {
    await financeApi.approvePayout(p.uuid)
    toast.success('Payout approved.')
    await load(pagination.value.current_page)
  } catch (e) {
    toast.error(e.response?.data?.message || 'Could not approve that payout.')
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
      await financeApi.approvePayout(uuid)
      ok++
    } catch {
      failed++
    }
  }
  toast[failed ? 'warning' : 'success'](
    failed ? `${ok} approved, ${failed} could not be (already processed?).` : `${ok} payout(s) approved.`,
  )
  busy.value = false
  await load(pagination.value.current_page)
}

async function complete(p) {
  busy.value = true
  try {
    await financeApi.completePayout(p.uuid)
    toast.success('Payout marked paid.')
    await load(pagination.value.current_page)
  } catch (e) {
    toast.error(e.response?.data?.message || 'Could not complete that payout.')
  } finally {
    busy.value = false
  }
}

function openReject(p) {
  rejecting.value = p
  reason.value = ''
}

async function confirmReject() {
  busy.value = true
  try {
    await financeApi.rejectPayout(rejecting.value.uuid, { reason: reason.value.trim() })
    toast.success('Payout rejected.')
    rejecting.value = null
    await load(pagination.value.current_page)
  } catch (e) {
    toast.error(e.response?.data?.message || 'Could not reject that payout.')
  } finally {
    busy.value = false
  }
}

onMounted(() => load(1))
</script>
