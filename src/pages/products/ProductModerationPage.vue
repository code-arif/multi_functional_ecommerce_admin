<template>
  <div>
    <BreadcrumbHeader :items="breadcrumbItems" />

    <DataTable :items="products" :columns="columns" :loading="loading" searchable :pagination="pagination"
      search-placeholder="Search submissions..." empty-icon="🛡️" empty-text="Nothing is waiting for review"
      @search="q => { search = q; load(1) }" @page="load">
      <template #filters>
        <SelectBox v-model="statusFilter" :options="statusOptions" placeholder="Status" size="md" @change="load(1)" />
      </template>
      <template #actions>
        <button @click="load()"
          class="px-3 py-2 rounded-lg border border-gray-300 text-gray-600 text-xs font-medium hover:bg-gray-50 transition-colors inline-flex items-center gap-1.5"
          title="Refresh">
          <ArrowPathIcon class="w-4 h-4" />
        </button>
        <router-link to="/products"
          class="px-3 py-2 rounded-lg border border-gray-300 text-gray-600 text-xs font-medium hover:bg-gray-50 transition-colors">
          All Products
        </router-link>
      </template>

      <template #default="{ item }">
        <td class="table-cell">
          <div class="flex items-center gap-3">
            <div class="w-10 h-10 rounded-lg overflow-hidden shrink-0" style="background-color:var(--border-light)">
              <img v-if="item.thumbnail_url" :src="item.thumbnail_url" class="w-full h-full object-cover" />
              <div v-else class="w-full h-full flex items-center justify-center">
                <Package class="w-4 h-4" style="color:var(--text-muted)" />
              </div>
            </div>
            <div>
              <p class="font-semibold text-sm" style="color:var(--text-primary)">{{ item.name }}</p>
              <p class="text-xs" style="color:var(--text-muted)">{{ item.sku || 'No SKU' }}</p>
              <p v-if="item.rejection_reason" class="text-xs mt-0.5" style="color:#dc2626">
                {{ item.rejection_reason }}
              </p>
            </div>
          </div>
        </td>

        <td class="table-cell">
          <p class="text-sm" style="color:var(--text-primary)">{{ item.vendor?.shop_name || '—' }}</p>
          <p class="text-xs" style="color:var(--text-muted)">{{ item.category?.name || 'No category' }}</p>
        </td>

        <td class="table-cell">
          <p class="font-semibold text-sm" style="color:var(--text-primary)">
            ৳{{ Number(item.current_price || item.price || 0).toLocaleString() }}
          </p>
        </td>

        <td class="table-cell">
          <span class="text-sm" :style="{ color: waitingFor(item) > 2 ? '#dc2626' : 'var(--text-primary)' }">
            {{ waitingFor(item) }}d
          </span>
        </td>

        <td class="table-cell">
          <StatusBadge :value="item.status" />
        </td>

        <td class="table-cell text-right">
          <div class="flex items-center justify-end gap-1.5">
            <router-link :to="`/products/${item.uuid}/edit`"
              class="px-2.5 py-1.5 rounded-lg border border-gray-300 text-gray-600 text-xs font-medium hover:bg-gray-50">
              View
            </router-link>
            <button v-if="item.status === 'pending_review'" @click="approve(item)" :disabled="actingUuid === item.uuid"
              class="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-white disabled:opacity-40"
              style="background:#059669">
              Approve
            </button>
            <button v-if="item.status === 'pending_review'" @click="openReject(item)" :disabled="actingUuid === item.uuid"
              class="px-2.5 py-1.5 rounded-lg border text-xs font-semibold disabled:opacity-40"
              style="border-color:#fecaca;color:#dc2626">
              Reject
            </button>
          </div>
        </td>
      </template>
    </DataTable>

    <div v-if="rejectTarget" class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div class="w-full max-w-lg rounded-xl bg-white p-5 shadow-xl">
        <h3 class="text-base font-semibold" style="color:var(--text-primary)">
          Reject “{{ rejectTarget.name }}”
        </h3>
        <p class="text-xs mt-1" style="color:var(--text-muted)">
          The vendor sees this reason and can resubmit once it is fixed.
        </p>
        <textarea v-model="rejectReason" rows="4"
          class="w-full mt-3 rounded-lg border border-gray-300 p-3 text-sm focus:outline-none focus:ring-2 focus:ring-red-200"
          placeholder="Explain exactly what to change (at least 10 characters)"></textarea>
        <p v-if="rejectError" class="text-xs mt-1" style="color:#dc2626">{{ rejectError }}</p>
        <div class="flex justify-end gap-2 mt-4">
          <button @click="closeReject"
            class="px-3 py-2 rounded-lg border border-gray-300 text-gray-600 text-xs font-medium hover:bg-gray-50">
            Cancel
          </button>
          <button @click="doReject" :disabled="rejecting"
            class="px-3 py-2 rounded-lg text-xs font-semibold text-white disabled:opacity-40" style="background:#dc2626">
            {{ rejecting ? 'Rejecting…' : 'Reject Product' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useToast } from 'vue-toastification'
import BreadcrumbHeader from '@ecom/ui/components/BreadcrumbHeader.vue'
import DataTable from '@ecom/ui/components/DataTable.vue'
import StatusBadge from '@ecom/ui/components/StatusBadge.vue'
import SelectBox from '@ecom/ui/components/SelectBox.vue'
import { productApi } from '@/api'
import { ArrowPathIcon } from '@heroicons/vue/24/outline'
import { Package } from 'lucide-vue-next'

const toast = useToast()

const products = ref([])
const pagination = ref(null)
const loading = ref(true)
const search = ref('')
const statusFilter = ref('pending_review')
const actingUuid = ref('')

const rejectTarget = ref(null)
const rejectReason = ref('')
const rejectError = ref('')
const rejecting = ref(false)

const breadcrumbItems = computed(() => [
  { label: 'Products', to: '/products' },
  { label: 'Review Queue' },
])

const statusOptions = [
  { value: 'pending_review', label: 'In Review' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'draft', label: 'Draft' },
  { value: 'active', label: 'Active' },
  { value: 'all', label: 'All Vendor Products' },
]

const columns = [
  { key: 'name', label: 'Product', class: 'w-64' },
  { key: 'vendor', label: 'Vendor', class: 'w-48' },
  { key: 'price', label: 'Price', class: 'w-28' },
  { key: 'waiting', label: 'Waiting', class: 'w-24' },
  { key: 'status', label: 'Status', class: 'w-32' },
  { key: 'actions', label: 'Decision', class: 'w-52 text-right' },
]

function waitingFor(item) {
  if (!item.submitted_at) return 0
  const submitted = new Date(item.submitted_at.replace(' ', 'T'))
  return Math.max(0, Math.floor((Date.now() - submitted.getTime()) / 86400000))
}

async function load(page = 1) {
  loading.value = true
  try {
    const res = await productApi.moderation({
      page,
      search: search.value || undefined,
      status: statusFilter.value,
      per_page: 20,
    })
    products.value = res.data.data || []
    pagination.value = res.data.pagination || null
  } catch {
    toast.error('Failed to load the review queue.')
  } finally {
    loading.value = false
  }
}

async function approve(item) {
  actingUuid.value = item.uuid
  try {
    await productApi.approve(item.uuid)
    toast.success(`“${item.name}” is live.`)
    load()
  } catch (e) {
    toast.error(e?.response?.data?.message || 'Could not approve this product.')
  } finally {
    actingUuid.value = ''
  }
}

function openReject(item) {
  rejectTarget.value = item
  rejectReason.value = ''
  rejectError.value = ''
}

function closeReject() {
  rejectTarget.value = null
  rejectReason.value = ''
  rejectError.value = ''
}

async function doReject() {
  rejectError.value = ''

  if (rejectReason.value.trim().length < 10) {
    rejectError.value = 'Please give the vendor a reason of at least 10 characters.'
    return
  }

  rejecting.value = true
  try {
    await productApi.reject(rejectTarget.value.uuid, { reason: rejectReason.value.trim() })
    toast.success('Product rejected and the vendor has been notified.')
    closeReject()
    load()
  } catch (e) {
    const errors = e?.response?.data?.errors
    rejectError.value = errors ? Object.values(errors)[0]?.[0] : (e?.response?.data?.message || 'Could not reject this product.')
  } finally {
    rejecting.value = false
  }
}

onMounted(() => load())
</script>
