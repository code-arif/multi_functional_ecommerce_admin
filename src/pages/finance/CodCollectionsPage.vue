<template>
  <div class="space-y-5">
    <div class="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 class="text-xl font-black">COD Collections</h1>
        <p class="mt-1 text-sm" :style="{ color: 'var(--text-secondary)' }">
          Cash the courier owes us, then what we owe the vendor. Settling releases the pending commission.
        </p>
      </div>
      <div class="flex gap-2 items-center">
        <input v-model="search" @keyup.enter="load(1)" placeholder="Order or tracking #"
          class="rounded-xl border px-3 py-2 text-sm"
          :style="{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)', color: 'var(--text-primary)' }" />
        <select v-model="status" @change="load(1)" class="rounded-xl border px-3 py-2 text-sm"
          :style="{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)', color: 'var(--text-primary)' }">
          <option value="">All statuses</option>
          <option value="pending">Pending</option>
          <option value="collected_by_courier">Collected by courier</option>
          <option value="remitted_to_platform">Remitted to platform</option>
          <option value="settled_to_vendor">Settled to vendor</option>
        </select>
      </div>
    </div>

    <div class="rounded-2xl border overflow-hidden" :style="{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }">
      <table class="w-full text-sm">
        <thead :style="{ backgroundColor: 'var(--surface-hover)' }">
          <tr class="text-left">
            <th class="p-3">Order</th>
            <th class="p-3">Expected</th>
            <th class="p-3">Collected</th>
            <th class="p-3">Courier fee</th>
            <th class="p-3">Net</th>
            <th class="p-3">Status</th>
            <th class="p-3 text-right">Actions</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="c in rows" :key="c.uuid" class="border-t" :style="{ borderColor: 'var(--border)' }">
            <td class="p-3">
              <p class="font-semibold">{{ c.order?.order_number || ('Order #' + c.order_id) }}</p>
              <p class="text-xs" :style="{ color: 'var(--text-secondary)' }">{{ c.reference_code || c.vendor?.shop_name || '' }}</p>
            </td>
            <td class="p-3">{{ money(c.expected_amount) }}</td>
            <td class="p-3">{{ money(c.collected_amount) }}</td>
            <td class="p-3">{{ money(c.courier_fee) }}</td>
            <td class="p-3 font-semibold">{{ money(c.net_remittable_amount) }}</td>
            <td class="p-3">
              <span class="text-xs font-bold px-2 py-1 rounded-lg" :style="statusStyle(c.settlement_status)">
                {{ label(c.settlement_status) }}
              </span>
            </td>
            <td class="p-3 text-right space-x-1">
              <template v-if="canManage">
                <button v-if="c.settlement_status === 'pending' || c.settlement_status === 'collected_by_courier'"
                  @click="openRemit(c)" :disabled="busy"
                  class="px-3 py-1.5 rounded-lg text-xs font-semibold text-white"
                  :style="{ backgroundColor: 'var(--color-primary)' }">Mark remitted</button>
                <button v-if="c.settlement_status === 'remitted_to_platform'" @click="settle(c)" :disabled="busy"
                  class="px-3 py-1.5 rounded-lg text-xs font-semibold text-white"
                  :style="{ backgroundColor: 'var(--success)' }">Settle to vendor</button>
                <span v-if="c.settlement_status === 'settled_to_vendor'" class="text-xs"
                  :style="{ color: 'var(--text-secondary)' }">Done</span>
              </template>
              <span v-else class="text-xs" :style="{ color: 'var(--text-secondary)' }">—</span>
            </td>
          </tr>
          <tr v-if="!loading && !rows.length">
            <td colspan="7" class="p-8 text-center text-sm" :style="{ color: 'var(--text-secondary)' }">No COD collections.</td>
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

    <!-- Remit -->
    <div v-if="remitting" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
      <form @submit.prevent="confirmRemit" class="w-full max-w-sm rounded-2xl p-6 space-y-3"
        :style="{ backgroundColor: 'var(--surface)' }">
        <h2 class="text-lg font-bold">Mark remitted</h2>
        <p class="text-sm" :style="{ color: 'var(--text-secondary)' }">
          Record what the courier actually sent for {{ remitting.order?.order_number || 'this order' }}.
        </p>
        <label class="block text-xs font-semibold">Collected amount</label>
        <input v-model="form.collected_amount" type="number" step="0.01" min="0" required
          class="w-full rounded-xl border px-3 py-2 text-sm"
          :style="{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)', color: 'var(--text-primary)' }" />
        <label class="block text-xs font-semibold">Courier fee</label>
        <input v-model="form.courier_fee" type="number" step="0.01" min="0"
          class="w-full rounded-xl border px-3 py-2 text-sm"
          :style="{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)', color: 'var(--text-primary)' }" />
        <label class="block text-xs font-semibold">Reference code</label>
        <input v-model="form.reference_code" maxlength="100"
          class="w-full rounded-xl border px-3 py-2 text-sm"
          :style="{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)', color: 'var(--text-primary)' }" />
        <div class="flex justify-end gap-2">
          <button type="button" @click="remitting = null" class="px-4 py-2 rounded-xl text-sm font-semibold border"
            :style="{ borderColor: 'var(--border)', color: 'var(--text-secondary)' }">Cancel</button>
          <button type="submit" :disabled="busy"
            class="px-4 py-2 rounded-xl text-sm font-semibold text-white disabled:opacity-40"
            :style="{ backgroundColor: 'var(--color-primary)' }">Save</button>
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
const search = ref('')
const status = ref('')
const remitting = ref(null)
const form = ref({ collected_amount: '', courier_fee: '', reference_code: '' })
const pagination = ref({ total: 0, current_page: 1, last_page: 1 })

function money(v) {
  return '৳' + Number(v || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })
}

function label(s) {
  return (s || '').replaceAll('_', ' ')
}

function statusStyle(s) {
  const map = {
    pending: { backgroundColor: 'color-mix(in srgb, var(--warning) 15%, transparent)', color: 'var(--warning)' },
    collected_by_courier: { backgroundColor: 'color-mix(in srgb, var(--color-primary) 15%, transparent)', color: 'var(--color-primary)' },
    remitted_to_platform: { backgroundColor: 'color-mix(in srgb, var(--color-primary) 15%, transparent)', color: 'var(--color-primary)' },
    settled_to_vendor: { backgroundColor: 'color-mix(in srgb, var(--success) 15%, transparent)', color: 'var(--success)' },
  }
  return map[s] || { backgroundColor: 'var(--surface-hover)', color: 'var(--text-secondary)' }
}

async function load(page = 1) {
  loading.value = true
  try {
    const res = await financeApi.codCollections({
      settlement_status: status.value || undefined,
      search: search.value || undefined,
      page,
      per_page: 20,
    })
    rows.value = res.data.data
    pagination.value = res.data.pagination
  } catch {
    toast.error('Could not load COD collections.')
  } finally {
    loading.value = false
  }
}

function openRemit(c) {
  remitting.value = c
  form.value = {
    collected_amount: c.collected_amount ?? c.expected_amount ?? '',
    courier_fee: c.courier_fee ?? 0,
    reference_code: c.reference_code || '',
  }
}

async function confirmRemit() {
  busy.value = true
  try {
    await financeApi.remitCod(remitting.value.uuid, {
      collected_amount: Number(form.value.collected_amount),
      courier_fee: Number(form.value.courier_fee || 0),
      reference_code: form.value.reference_code || null,
    })
    toast.success('Remittance recorded.')
    remitting.value = null
    await load(pagination.value.current_page)
  } catch (e) {
    toast.error(e.response?.data?.message || 'Could not record that remittance.')
  } finally {
    busy.value = false
  }
}

async function settle(c) {
  busy.value = true
  try {
    await financeApi.settleCod(c.uuid)
    toast.success('Settled to vendor.')
    await load(pagination.value.current_page)
  } catch (e) {
    toast.error(e.response?.data?.message || 'Could not settle that collection.')
  } finally {
    busy.value = false
  }
}

onMounted(() => load(1))
</script>
