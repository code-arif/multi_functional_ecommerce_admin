<template>
  <div class="space-y-5">
    <BreadcrumbHeader :items="breadcrumbItems" />

    <!-- KPI Strip -->
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <div class="card p-4 flex items-center justify-between">
        <div>
          <p class="text-xs font-medium uppercase tracking-wider" style="color:var(--text-muted)">Active Carts</p>
          <p class="text-2xl font-bold mt-1" style="color:var(--text-primary)">
            {{ Number(summary.active_carts || 0).toLocaleString() }}
          </p>
          <p class="text-[11px] mt-0.5" style="color:var(--text-muted)">
            {{ summary.customer_carts }} customers • {{ summary.guest_carts }} guests
          </p>
        </div>
        <div
          class="w-10 h-10 rounded-xl flex items-center justify-center"
          style="background-color:var(--color-primary-pale); color:var(--color-primary)"
        >
          <ShoppingCartIcon class="w-5 h-5" />
        </div>
      </div>

      <div class="card p-4 flex items-center justify-between">
        <div>
          <p class="text-xs font-medium uppercase tracking-wider" style="color:var(--text-muted)">Potential Cart Value</p>
          <p class="text-2xl font-bold mt-1" style="color:var(--text-primary)">
            ৳{{ Number(summary.potential_revenue || 0).toLocaleString() }}
          </p>
          <p class="text-[11px] mt-0.5 text-emerald-600 font-medium">
            Gross pipeline in open carts
          </p>
        </div>
        <div class="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
          <BanknotesIcon class="w-5 h-5" />
        </div>
      </div>

      <div class="card p-4 flex items-center justify-between">
        <div>
          <p class="text-xs font-medium uppercase tracking-wider" style="color:var(--text-muted)">Abandoned (&gt;24h)</p>
          <div class="flex items-center gap-2 mt-1">
            <p
              class="text-2xl font-bold"
              :class="Number(summary.abandoned_24h_count || 0) > 0 ? 'text-amber-600' : ''"
              :style="Number(summary.abandoned_24h_count || 0) === 0 ? { color: 'var(--text-primary)' } : {}"
            >
              {{ Number(summary.abandoned_24h_count || 0).toLocaleString() }}
            </p>
            <button
              v-if="Number(summary.abandoned_24h_count || 0) > 0"
              type="button"
              @click="filterAbandoned24h"
              class="px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-semibold hover:bg-amber-100"
            >
              Recover Queue
            </button>
          </div>
          <p class="text-[11px] mt-0.5" style="color:var(--text-muted)">
            Inactive for more than 24h
          </p>
        </div>
        <div class="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
          <ClockIcon class="w-5 h-5" />
        </div>
      </div>

      <div class="card p-4 flex items-center justify-between">
        <div>
          <p class="text-xs font-medium uppercase tracking-wider" style="color:var(--text-muted)">Abandoned Value</p>
          <p class="text-2xl font-bold mt-1 text-rose-600">
            ৳{{ Number(summary.abandoned_revenue || 0).toLocaleString() }}
          </p>
          <p class="text-[11px] mt-0.5" style="color:var(--text-muted)">
            Recoverable missed checkout value
          </p>
        </div>
        <div class="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
          <ExclamationTriangleIcon class="w-5 h-5" />
        </div>
      </div>
    </div>

    <!-- Bulk Recovery & Delete Action Bar -->
    <div
      v-if="selectedUuids.length > 0"
      class="card px-4 py-3 flex flex-wrap items-center justify-between gap-3"
      style="background-color:var(--color-primary-pale); border-color:color-mix(in srgb, var(--color-primary) 30%, transparent)"
    >
      <span class="text-xs font-semibold" style="color:var(--color-primary-dark, var(--color-primary))">
        {{ selectedUuids.length }} {{ selectedUuids.length === 1 ? 'cart' : 'carts' }} selected
        <span v-if="selectedCustomerUuids.length !== selectedUuids.length" class="font-normal opacity-80">
          ({{ selectedCustomerUuids.length }} customer, {{ selectedUuids.length - selectedCustomerUuids.length }} guest)
        </span>
      </span>
      <div class="flex flex-wrap items-center gap-2">
        <button
          type="button"
          :disabled="selectedCustomerUuids.length === 0"
          @click="openBulkNotifyModal"
          class="btn-primary text-xs px-3 py-1.5 inline-flex items-center gap-1.5 disabled:opacity-45 disabled:cursor-not-allowed"
          :title="selectedCustomerUuids.length ? 'Send reminder to selected customer carts' : 'Select at least one registered customer cart to send reminders'"
        >
          <PaperAirplaneIcon class="w-3.5 h-3.5" />
          Send Bulk Reminder ({{ selectedCustomerUuids.length }})
        </button>
        <button
          type="button"
          @click="bulkDeleteOpen = true"
          class="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition-colors inline-flex items-center gap-1.5"
        >
          <TrashIcon class="w-3.5 h-3.5" />
          Delete Selected ({{ selectedUuids.length }})
        </button>
        <button
          type="button"
          @click="selectedUuids = []"
          class="px-3 py-1.5 rounded-lg border bg-white text-xs font-medium transition-colors hover:bg-gray-50"
          style="border-color:color-mix(in srgb, var(--color-primary) 35%, transparent); color:var(--color-primary-dark, var(--color-primary))"
        >
          Clear Selection
        </button>
      </div>
    </div>

    <!-- Main Monitor Table -->
    <DataTable
      :items="carts"
      :columns="columns"
      :loading="loading"
      searchable
      :pagination="pagination"
      search-placeholder="Search customer, email, session ID, product, SKU, vendor or coupon..."
      empty-icon="🛒"
      empty-text="No active or abandoned carts match the current filters"
      @search="q => { search = q; load(1) }"
      @page="load"
    >
      <template #filters>
        <label
          v-if="carts.length > 0"
          class="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-gray-200 bg-white text-xs font-medium cursor-pointer select-none hover:bg-gray-50 transition-colors"
          style="color:var(--text-secondary)"
        >
          <input
            type="checkbox"
            :checked="allCartsSelected"
            :indeterminate.prop="partiallySelected"
            @change="toggleSelectAll"
            class="w-4 h-4 rounded cursor-pointer"
            style="accent-color:var(--color-primary)"
          />
          <span>
            {{ allCartsSelected ? 'Deselect All' : `Select All (${carts.length})` }}
          </span>
        </label>

        <SelectBox
          v-model="cartTypeFilter"
          :options="cartTypeOptions"
          placeholder="All Shoppers"
          size="md"
          @change="load(1)"
        />
        <SelectBox
          v-model="abandonmentFilter"
          :options="abandonmentOptions"
          placeholder="All Activity"
          size="md"
          @change="load(1)"
        />
        <SelectBox
          v-model="vendorFilter"
          :options="vendorSelectOptions"
          placeholder="All Vendors"
          size="md"
          @change="load(1)"
        />
        <SelectBox
          v-model="sortBy"
          :options="sortOptions"
          size="md"
          @change="load(1)"
        />
      </template>

      <template #actions>
        <button
          type="button"
          @click="exportCsv"
          class="px-3 py-2 rounded-lg border border-gray-300 text-gray-600 text-xs font-medium hover:bg-gray-50 transition-colors inline-flex items-center gap-1.5"
          title="Export CSV"
        >
          <Download class="w-4 h-4" />
          Export
        </button>
        <button
          type="button"
          @click="load(pagination?.current_page || 1)"
          class="px-3 py-2 rounded-lg border border-gray-300 text-gray-600 text-xs font-medium hover:bg-gray-50 transition-colors inline-flex items-center gap-1.5"
          title="Refresh"
        >
          <ArrowPathIcon class="w-4 h-4" />
          Refresh
        </button>
      </template>

      <template #default="{ item }">
        <!-- Customer / Guest Session -->
        <td class="table-cell align-top">
          <div class="flex items-start gap-2.5">
            <input
              type="checkbox"
              :value="item.uuid"
              v-model="selectedUuids"
              title="Select cart for bulk reminder or deletion"
              class="mt-0.5 w-4 h-4 rounded shrink-0 cursor-pointer"
              style="accent-color:var(--color-primary)"
            />
            <div v-if="item.user" class="space-y-0.5 min-w-0">
              <div class="flex items-center gap-1.5">
                <span class="font-semibold text-xs truncate" style="color:var(--text-primary)">
                  {{ item.user.name }}
                </span>
                <span class="px-1.5 py-0.5 rounded-sm bg-emerald-50 text-emerald-700 text-[10px] font-semibold">
                  Customer
                </span>
              </div>
              <p class="text-[11px] text-gray-500 truncate">{{ item.user.email || item.user.phone || '—' }}</p>
            </div>
            <div v-else class="space-y-0.5 min-w-0">
              <span class="px-1.5 py-0.5 rounded-sm bg-slate-100 text-slate-700 text-[10px] font-semibold">
                Guest Session
              </span>
              <p class="text-[11px] font-mono text-gray-500 truncate max-w-[160px]" :title="item.session_id">
                {{ item.session_id }}
              </p>
            </div>
          </div>
        </td>

        <!-- Cart Items & Vendors -->
        <td class="table-cell align-top">
          <div class="space-y-1.5 max-w-md">
            <div
              v-for="ci in (item.items || []).slice(0, 3)"
              :key="ci.uuid"
              class="flex items-center justify-between gap-2 text-xs"
            >
              <div class="flex items-center gap-2 min-w-0">
                <img
                  v-if="ci.thumbnail"
                  :src="ci.thumbnail"
                  class="w-7 h-7 rounded object-cover border border-gray-200 shrink-0"
                />
                <div class="min-w-0">
                  <p class="font-medium truncate" style="color:var(--text-primary)">
                    {{ ci.product_name }}
                    <span v-if="ci.variant_name" class="text-gray-500">({{ ci.variant_name }})</span>
                  </p>
                  <p class="text-[10px] text-gray-500">
                    {{ ci.vendor_name }} • Qty {{ ci.quantity }}
                  </p>
                </div>
              </div>
              <span class="font-semibold text-gray-700 shrink-0">
                ৳{{ Number(ci.total_price || 0).toLocaleString() }}
              </span>
            </div>

            <p v-if="(item.items || []).length > 3" class="text-[11px] font-medium" style="color:var(--color-primary)">
              +{{ item.items.length - 3 }} more items ({{ item.item_count }} total units)
            </p>

            <span
              v-if="item.coupon_code"
              class="inline-block px-2 py-0.5 rounded-sm bg-amber-50 text-amber-800 text-[10px] font-semibold"
            >
              Coupon: {{ item.coupon_code }} (-৳{{ Number(item.discount_amount || 0).toLocaleString() }})
            </span>
          </div>
        </td>

        <!-- Value -->
        <td class="table-cell align-top">
          <p class="text-sm font-bold" style="color:var(--text-primary)">
            ৳{{ Number(item.total || 0).toLocaleString() }}
          </p>
          <p class="text-[11px] text-gray-500">
            {{ item.item_count }} {{ item.item_count === 1 ? 'unit' : 'units' }}
          </p>
        </td>

        <!-- Activity / Abandonment -->
        <td class="table-cell align-top whitespace-nowrap">
          <div class="inline-flex items-center gap-2 whitespace-nowrap">
            <span
              class="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm text-[11px] font-semibold whitespace-nowrap shrink-0"
              :class="
                item.is_abandoned_24h
                  ? 'bg-rose-100 text-rose-700'
                  : item.is_abandoned_1h
                    ? 'bg-amber-100 text-amber-800'
                    : 'bg-emerald-100 text-emerald-700'
              "
            >
              {{
                item.is_abandoned_24h
                  ? 'Abandoned >24h'
                  : item.is_abandoned_1h
                    ? 'Idle >1h'
                    : 'Active'
              }}
            </span>
            <span class="text-[11px] text-gray-500 whitespace-nowrap">
              {{ formatDateTime(item.last_activity_at) }}
            </span>
          </div>
        </td>

        <!-- Actions -->
        <td class="table-cell align-top text-right">
          <div class="inline-flex items-center justify-end gap-1.5">
            <Tooltip :text="item.user ? 'Send In-App & Email Reminder' : 'Guest session has no email/account'">
              <button
                type="button"
                @click="openNotifyModal(item)"
                :disabled="!item.user"
                class="px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-colors inline-flex items-center gap-1 disabled:opacity-40 disabled:cursor-not-allowed hover:opacity-90"
                style="background-color:var(--color-primary-pale); border-color:color-mix(in srgb, var(--color-primary) 30%, transparent); color:var(--color-primary)"
              >
                <PaperAirplaneIcon class="w-3.5 h-3.5" />
                Remind
              </button>
            </Tooltip>

            <Tooltip text="Purge Cart">
              <button
                type="button"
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

    <!-- Single / Bulk Cart Recovery Notification Modal -->
    <Teleport to="body">
      <div v-if="isNotifyModalOpen" class="fixed inset-0 z-[100] flex items-center justify-center p-4">
        <div class="absolute inset-0 bg-slate-900/55 backdrop-blur-sm" @click="closeNotifyModal" />

        <div
          class="relative w-full max-w-lg bg-white rounded-2xl border border-slate-200 overflow-hidden"
          style="box-shadow: 0 24px 60px rgba(15, 23, 42, 0.25)"
        >
          <div class="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h3 class="text-base font-bold text-slate-900">
                {{ isBulkMode ? 'Send Bulk Cart Recovery Reminder' : 'Send Cart Recovery Reminder' }}
              </h3>
              <p class="text-xs text-slate-500 mt-0.5">
                <template v-if="isBulkMode">
                  Sending to {{ selectedCustomerUuids.length }} selected customer {{ selectedCustomerUuids.length === 1 ? 'cart' : 'carts' }}
                </template>
                <template v-else>
                  To {{ notifyTarget.user?.name }} ({{ notifyTarget.user?.email }})
                </template>
              </p>
            </div>
            <button
              type="button"
              @click="closeNotifyModal"
              class="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
            >
              <XMarkIcon class="w-5 h-5" />
            </button>
          </div>

          <form @submit.prevent="submitNotification" class="p-6 space-y-4 bg-white">
            <div v-if="!isBulkMode" class="rounded-xl bg-slate-50 border border-slate-200 p-3 flex items-center justify-between text-xs">
              <span class="font-medium text-slate-700">
                {{ notifyTarget.item_count }} items waiting in cart
              </span>
              <span class="font-bold text-slate-900">
                ৳{{ Number(notifyTarget.total || 0).toLocaleString() }}
              </span>
            </div>
            <div v-else class="rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs text-slate-600 space-y-1">
              <p class="font-semibold text-slate-800">
                Personalized placeholders supported:
              </p>
              <p>
                Use <code class="px-1 py-0.5 rounded bg-white border border-slate-200">{name}</code>,
                <code class="px-1 py-0.5 rounded bg-white border border-slate-200">{count}</code>, and
                <code class="px-1 py-0.5 rounded bg-white border border-slate-200">{total}</code>
                to customize each customer's message automatically.
              </p>
            </div>

            <div>
              <label class="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">Delivery Channel</label>
              <div class="grid grid-cols-3 gap-2">
                <button
                  v-for="ch in channelOptions"
                  :key="ch.value"
                  type="button"
                  @click="notifyForm.channel = ch.value"
                  class="py-2 px-3 rounded-xl border text-xs font-semibold transition-all text-center"
                  :style="
                    notifyForm.channel === ch.value
                      ? {
                          borderColor: 'var(--color-primary)',
                          backgroundColor: 'var(--color-primary-pale)',
                          color: 'var(--color-primary)',
                        }
                      : { borderColor: '#e2e8f0', color: '#475569' }
                  "
                >
                  {{ ch.label }}
                </button>
              </div>
            </div>

            <div>
              <label class="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">Title</label>
              <input
                v-model="notifyForm.title"
                type="text"
                required
                maxlength="160"
                class="input"
              />
            </div>

            <div>
              <label class="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">Message</label>
              <textarea
                v-model="notifyForm.message"
                rows="4"
                required
                maxlength="2000"
                class="input"
              ></textarea>
            </div>

            <div class="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                @click="closeNotifyModal"
                class="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                :disabled="sending"
                class="btn-primary text-xs px-5 py-2"
              >
                {{ sending ? 'Sending...' : (isBulkMode ? `Send to ${selectedCustomerUuids.length} Customer(s)` : 'Send Reminder') }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </Teleport>

    <!-- Single / Bulk Delete Confirmation -->
    <ConfirmModal
      :show="!!deleteTarget || bulkDeleteOpen"
      :title="bulkDeleteOpen ? 'Purge Selected Carts' : 'Purge Cart'"
      :message="
        bulkDeleteOpen
          ? `Permanently delete ${selectedUuids.length} selected cart(s) and all their items?`
          : `Delete this cart (${deleteTarget?.item_count || 0} items, ৳${Number(deleteTarget?.total || 0).toLocaleString()})?`
      "
      :loading="deleting"
      @confirm="doDelete"
      @cancel="closeDeleteModal"
    />
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { useToast } from 'vue-toastification'
import BreadcrumbHeader from '@ecom/ui/components/BreadcrumbHeader.vue'
import DataTable from '@ecom/ui/components/DataTable.vue'
import SelectBox from '@ecom/ui/components/SelectBox.vue'
import ConfirmModal from '@ecom/ui/components/ConfirmModal.vue'
import Tooltip from '@ecom/ui/components/Tooltip.vue'
import { useCsvExport } from '@ecom/ui/composables/useCsvExport'
import { cartApi } from '@/api'
import { Download } from 'lucide-vue-next'
import {
  ShoppingCartIcon,
  ShoppingBagIcon,
  BanknotesIcon,
  ClockIcon,
  ExclamationTriangleIcon,
  ArrowPathIcon,
  PaperAirplaneIcon,
  TrashIcon,
  XMarkIcon,
} from '@heroicons/vue/24/outline'

const toast = useToast()
const { exportToCsv } = useCsvExport()

const carts = ref([])
const vendors = ref([])
const pagination = ref(null)
const loading = ref(true)

const search = ref('')
const cartTypeFilter = ref('all')
const abandonmentFilter = ref('all')
const vendorFilter = ref('')
const sortBy = ref('latest_activity')

const selectedUuids = ref([])
const notifyTarget = ref(null)
const isBulkMode = ref(false)
const sending = ref(false)
const deleteTarget = ref(null)
const bulkDeleteOpen = ref(false)
const deleting = ref(false)

const notifyForm = reactive({
  channel: 'both',
  title: '',
  message: '',
})

const isNotifyModalOpen = computed(() => isBulkMode.value || !!notifyTarget.value)

const selectedCustomerUuids = computed(() => {
  const customerUuidSet = new Set(carts.value.filter(c => !!c.user).map(c => c.uuid))
  return selectedUuids.value.filter(u => customerUuidSet.has(u))
})

const allCartsSelected = computed(() =>
  carts.value.length > 0 &&
  carts.value.every(c => selectedUuids.value.includes(c.uuid))
)

const partiallySelected = computed(() => {
  const count = carts.value.filter(c => selectedUuids.value.includes(c.uuid)).length
  return count > 0 && count < carts.value.length
})

function toggleSelectAll() {
  if (allCartsSelected.value) {
    selectedUuids.value = []
  } else {
    selectedUuids.value = carts.value.map(c => c.uuid)
  }
}

const summary = ref({
  active_carts: 0,
  customer_carts: 0,
  guest_carts: 0,
  abandoned_24h_count: 0,
  potential_revenue: 0,
  abandoned_revenue: 0,
})

const breadcrumbItems = computed(() => [
  { label: 'Catalog', to: '/products', icon: ShoppingBagIcon },
  { label: 'Shopping Carts Monitor', icon: ShoppingCartIcon },
])

const cartTypeOptions = [
  { value: 'all', label: 'All Shoppers' },
  { value: 'customer', label: 'Registered Customers' },
  { value: 'guest', label: 'Guest Sessions' },
]

const abandonmentOptions = [
  { value: 'all', label: 'All Cart Activity' },
  { value: 'active', label: 'Active (<1h)' },
  { value: 'abandoned_1h', label: 'Abandoned (>1h)' },
  { value: 'abandoned_24h', label: 'Abandoned (>24h)' },
]

const vendorSelectOptions = computed(() => [
  { value: '', label: 'All Vendors' },
  ...vendors.value.map(v => ({ value: v.uuid, label: v.shop_name })),
])

const sortOptions = [
  { value: 'latest_activity', label: 'Latest Activity' },
  { value: 'highest_value', label: 'Highest Value' },
  { value: 'most_items', label: 'Most Items' },
  { value: 'oldest', label: 'Oldest Activity' },
]

const channelOptions = [
  { value: 'both', label: 'In-App & Email' },
  { value: 'in_app', label: 'In-App Only' },
  { value: 'email', label: 'Email Only' },
]

const columns = [
  { key: 'user', label: 'Customer / Session', class: 'w-60' },
  { key: 'items', label: 'Cart Items & Vendors' },
  { key: 'total', label: 'Cart Value', class: 'w-32' },
  { key: 'activity', label: 'Status & Activity', class: 'whitespace-nowrap' },
  { key: 'actions', label: 'Actions', class: 'w-40 text-right' },
]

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

async function load(page = 1) {
  loading.value = true
  try {
    const { data } = await cartApi.list({
      search: search.value || undefined,
      cart_type: cartTypeFilter.value,
      abandonment: abandonmentFilter.value,
      vendor_uuid: vendorFilter.value || undefined,
      sort: sortBy.value,
      page,
      per_page: 20,
    })

    carts.value = data.data || []
    if (data.summary) summary.value = data.summary
    if (data.vendors) vendors.value = data.vendors
    pagination.value = data.meta || null

    const visibleUuids = new Set(carts.value.map(c => c.uuid))
    selectedUuids.value = selectedUuids.value.filter(u => visibleUuids.has(u))
  } catch (err) {
    toast.error(err?.response?.data?.message || 'Failed to load shopping carts')
  } finally {
    loading.value = false
  }
}

function filterAbandoned24h() {
  abandonmentFilter.value = 'abandoned_24h'
  load(1)
}

function openNotifyModal(item) {
  if (!item.user) return
  isBulkMode.value = false
  notifyTarget.value = item
  notifyForm.channel = 'both'
  notifyForm.title = 'You left items in your Z-SHOP cart'
  notifyForm.message = `Hi ${item.user.name}, ${item.item_count} item(s) worth ৳${Number(item.total || 0).toLocaleString()} are waiting in your cart. Complete your checkout before stock runs out!`
}

function openBulkNotifyModal() {
  if (!selectedCustomerUuids.value.length) return
  notifyTarget.value = null
  isBulkMode.value = true
  notifyForm.channel = 'both'
  notifyForm.title = 'You left items in your Z-SHOP cart'
  notifyForm.message = 'Hi {name}, {count} item(s) worth ৳{total} are waiting in your cart. Complete your checkout before stock runs out!'
}

function closeNotifyModal() {
  notifyTarget.value = null
  isBulkMode.value = false
}

async function submitNotification() {
  sending.value = true
  try {
    if (isBulkMode.value) {
      const { data } = await cartApi.bulkNotify({
        cart_uuids: selectedCustomerUuids.value,
        channel: notifyForm.channel,
        title: notifyForm.title,
        message: notifyForm.message,
      })
      toast.success(data?.message || `Bulk reminder sent to ${data?.data?.sent_count || selectedCustomerUuids.value.length} customer(s)`)
      selectedUuids.value = []
      closeNotifyModal()
    } else if (notifyTarget.value) {
      await cartApi.notifyCustomer(notifyTarget.value.uuid, {
        channel: notifyForm.channel,
        title: notifyForm.title,
        message: notifyForm.message,
      })
      toast.success('Cart recovery notification dispatched (in-app & email)')
      closeNotifyModal()
    }
  } catch (err) {
    toast.error(err?.response?.data?.message || 'Failed to dispatch notification')
  } finally {
    sending.value = false
  }
}

function closeDeleteModal() {
  deleteTarget.value = null
  bulkDeleteOpen.value = false
}

async function doDelete() {
  if (!deleteTarget.value && !bulkDeleteOpen.value) return
  deleting.value = true
  try {
    if (bulkDeleteOpen.value) {
      const { data } = await cartApi.bulkDestroy({ cart_uuids: selectedUuids.value })
      toast.success(data?.message || `${selectedUuids.value.length} cart(s) deleted successfully`)
      selectedUuids.value = []
    } else if (deleteTarget.value) {
      await cartApi.destroy(deleteTarget.value.uuid)
      toast.success('Cart purged successfully')
    }
    closeDeleteModal()
    await load(pagination.value?.current_page || 1)
  } catch (err) {
    toast.error(err?.response?.data?.message || 'Failed to purge cart(s)')
  } finally {
    deleting.value = false
  }
}

function exportCsv() {
  if (!carts.value.length) return toast.warning('Nothing to export')
  const exportRows = carts.value.map(c => ({
    Type: c.is_guest ? 'Guest' : 'Customer',
    Customer: c.user?.name || c.session_id,
    Email: c.user?.email || '',
    Items: c.item_count,
    Subtotal: c.subtotal,
    Coupon: c.coupon_code || '',
    Discount: c.discount_amount,
    Total: c.total,
    Abandoned24h: c.is_abandoned_24h ? 'Yes' : 'No',
    LastActivity: c.last_activity_at || '',
  }))
  exportToCsv('admin_shopping_carts.csv', exportRows)
}

onMounted(() => load(1))
</script>
