<template>
  <div class="space-y-5">
    <div class="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 class="text-xl font-black">Vendor Settlements</h1>
        <p class="mt-1 text-sm" :style="{ color: 'var(--text-secondary)' }">
          A draft settlement is a snapshot of one vendor's period. Finalising locks it as the record for that period.
        </p>
      </div>
      <button v-if="canManage" @click="generating = true"
        class="px-4 py-2 rounded-xl text-sm font-semibold text-white"
        :style="{ backgroundColor: 'var(--color-primary)' }">Generate settlement</button>
    </div>

    <div class="rounded-2xl border overflow-hidden" :style="{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }">
      <table class="w-full text-sm">
        <thead :style="{ backgroundColor: 'var(--surface-hover)' }">
          <tr class="text-left">
            <th class="p-3">Period</th>
            <th class="p-3">Sales</th>
            <th class="p-3">Commission</th>
            <th class="p-3">Net earnings</th>
            <th class="p-3">Paid out</th>
            <th class="p-3">Status</th>
            <th class="p-3 text-right">Action</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="s in rows" :key="s.uuid" class="border-t" :style="{ borderColor: 'var(--border)' }">
            <td class="p-3">
              <p class="font-semibold">{{ s.period_label }}</p>
              <p class="text-xs" :style="{ color: 'var(--text-secondary)' }">{{ s.period_start }} → {{ s.period_end }}</p>
            </td>
            <td class="p-3">{{ money(s.total_sales) }}</td>
            <td class="p-3">{{ money(s.total_commission) }}</td>
            <td class="p-3 font-semibold">{{ money(s.net_earnings) }}</td>
            <td class="p-3">{{ money(s.total_paid) }}</td>
            <td class="p-3">
              <span class="text-xs font-bold px-2 py-1 rounded-lg" :style="statusStyle(s.status)">{{ s.status }}</span>
            </td>
            <td class="p-3 text-right">
              <button v-if="s.is_draft && canManage" @click="finalize(s)" :disabled="busy"
                class="px-3 py-1.5 rounded-lg text-xs font-semibold text-white"
                :style="{ backgroundColor: 'var(--success)' }">Finalise</button>
              <span v-else class="text-xs" :style="{ color: 'var(--text-secondary)' }">
                {{ s.finalized_at ? new Date(s.finalized_at).toLocaleDateString() : '—' }}
              </span>
            </td>
          </tr>
          <tr v-if="!loading && !rows.length">
            <td colspan="7" class="p-8 text-center text-sm" :style="{ color: 'var(--text-secondary)' }">No settlements yet.</td>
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

    <!-- Generate -->
    <div v-if="generating" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
      <form @submit.prevent="generate" class="w-full max-w-sm rounded-2xl p-6 space-y-3"
        :style="{ backgroundColor: 'var(--surface)' }">
        <h2 class="text-lg font-bold">Generate settlement</h2>
        <p class="text-sm" :style="{ color: 'var(--text-secondary)' }">
          Uses delivered orders and approved commissions in the period.
        </p>
        <label class="block text-xs font-semibold">Vendor uuid</label>
        <input v-model="form.vendor_uuid" required
          class="w-full rounded-xl border px-3 py-2 text-sm font-mono"
          :style="{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)', color: 'var(--text-primary)' }" />
        <div class="grid grid-cols-2 gap-2">
          <div>
            <label class="block text-xs font-semibold">From</label>
            <input v-model="form.start_date" type="date" required
              class="w-full rounded-xl border px-3 py-2 text-sm"
              :style="{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)', color: 'var(--text-primary)' }" />
          </div>
          <div>
            <label class="block text-xs font-semibold">To</label>
            <input v-model="form.end_date" type="date" required
              class="w-full rounded-xl border px-3 py-2 text-sm"
              :style="{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)', color: 'var(--text-primary)' }" />
          </div>
        </div>
        <div class="flex justify-end gap-2">
          <button type="button" @click="generating = false" class="px-4 py-2 rounded-xl text-sm font-semibold border"
            :style="{ borderColor: 'var(--border)', color: 'var(--text-secondary)' }">Cancel</button>
          <button type="submit" :disabled="busy"
            class="px-4 py-2 rounded-xl text-sm font-semibold text-white disabled:opacity-40"
            :style="{ backgroundColor: 'var(--color-primary)' }">Generate</button>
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
const loading = ref(false)
const busy = ref(false)
const generating = ref(false)
const form = ref({ vendor_uuid: '', start_date: '', end_date: '' })
const pagination = ref({ total: 0, current_page: 1, last_page: 1 })

function money(v) {
  return '৳' + Number(v || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })
}

function statusStyle(s) {
  return s === 'finalized'
    ? { backgroundColor: 'color-mix(in srgb, var(--success) 15%, transparent)', color: 'var(--success)' }
    : { backgroundColor: 'color-mix(in srgb, var(--warning) 15%, transparent)', color: 'var(--warning)' }
}

async function load(page = 1) {
  loading.value = true
  try {
    const res = await financeApi.settlements({ page, per_page: 20 })
    rows.value = res.data.data
    pagination.value = res.data.pagination
  } catch {
    toast.error('Could not load settlements.')
  } finally {
    loading.value = false
  }
}

async function generate() {
  busy.value = true
  try {
    await financeApi.generateSettlement({
      vendor_uuid: form.value.vendor_uuid.trim(),
      start_date: form.value.start_date,
      end_date: form.value.end_date,
    })
    toast.success('Settlement generated as a draft.')
    generating.value = false
    form.value = { vendor_uuid: '', start_date: '', end_date: '' }
    await load(1)
  } catch (e) {
    toast.error(e.response?.data?.message || 'Could not generate that settlement.')
  } finally {
    busy.value = false
  }
}

async function finalize(s) {
  busy.value = true
  try {
    await financeApi.finalizeSettlement(s.uuid)
    toast.success('Settlement finalised.')
    await load(pagination.value.current_page)
  } catch (e) {
    toast.error(e.response?.data?.message || 'Could not finalise that settlement.')
  } finally {
    busy.value = false
  }
}

onMounted(() => load(1))
</script>
