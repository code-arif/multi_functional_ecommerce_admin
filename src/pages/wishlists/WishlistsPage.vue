<template>
  <div class="space-y-5">
    <BreadcrumbHeader :items="breadcrumbItems" />

    <!-- KPI Cards -->
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <div class="card p-4 flex items-center justify-between">
        <div>
          <p class="text-xs font-medium uppercase tracking-wider" style="color:var(--text-muted)">Total Wishlists</p>
          <p class="text-2xl font-bold mt-1" style="color:var(--text-primary)">
            {{ Number(summary.total_wishlists || 0).toLocaleString() }}
          </p>
        </div>
        <div class="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
          <HeartIcon class="w-5 h-5" />
        </div>
      </div>

      <div class="card p-4 flex items-center justify-between">
        <div>
          <p class="text-xs font-medium uppercase tracking-wider" style="color:var(--text-muted)">Unique Customers</p>
          <p class="text-2xl font-bold mt-1" style="color:var(--text-primary)">
            {{ Number(summary.unique_customers || 0).toLocaleString() }}
          </p>
        </div>
        <div class="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
          <UsersIcon class="w-5 h-5" />
        </div>
      </div>

      <div class="card p-4 flex items-center justify-between">
        <div>
          <p class="text-xs font-medium uppercase tracking-wider" style="color:var(--text-muted)">Vendor Products</p>
          <p class="text-2xl font-bold mt-1" style="color:var(--text-primary)">
            {{ Number(summary.vendor_product_wishlists || 0).toLocaleString() }}
          </p>
        </div>
        <div class="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
          <BuildingStorefrontIcon class="w-5 h-5" />
        </div>
      </div>

      <div class="card p-4 flex items-center justify-between">
        <div>
          <p class="text-xs font-medium uppercase tracking-wider" style="color:var(--text-muted)">Platform Catalog</p>
          <p class="text-2xl font-bold mt-1" style="color:var(--text-primary)">
            {{ Number(summary.platform_product_wishlists || 0).toLocaleString() }}
          </p>
        </div>
        <div class="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
          <ShoppingBagIcon class="w-5 h-5" />
        </div>
      </div>
    </div>

    <!-- Main Monitor Table -->
    <DataTable
      :items="wishlists"
      :columns="columns"
      :loading="loading"
      searchable
      :pagination="pagination"
      search-placeholder="Search customer, product, SKU, or vendor..."
      empty-icon="💖"
      empty-text="No wishlist activity found"
      @search="q => { search = q; load(1) }"
      @page="load"
    >
      <template #filters>
        <SelectBox
          v-model="ownerFilter"
          :options="ownerOptions"
          placeholder="All Owners"
          size="md"
          @change="onOwnerChange"
        />
        <SelectBox
          v-model="vendorFilter"
          :options="vendorSelectOptions"
          placeholder="All Vendors"
          size="md"
          @change="load(1)"
        />
        <SelectBox
          v-model="stockFilter"
          :options="stockOptions"
          placeholder="All Stock"
          size="md"
          @change="load(1)"
        />
        <SelectBox
          v-model="sortBy"
          :options="sortOptions"
          placeholder="Sort By"
          size="md"
          @change="load(1)"
        />
      </template>

      <template #actions>
        <router-link
          to="/notifications/manage"
          class="px-3 py-2 rounded-lg border border-gray-300 text-gray-700 text-xs font-medium hover:bg-gray-50 transition-colors inline-flex items-center gap-1.5"
        >
          <BellAlertIcon class="w-4 h-4 text-blue-600" />
          Notification Manager
        </router-link>
        <button
          @click="exportWishlists"
          class="px-3 py-2 rounded-lg border border-gray-300 text-gray-600 text-xs font-medium hover:bg-gray-50 transition-colors inline-flex items-center gap-1.5"
          title="Export CSV"
        >
          <Download class="w-4 h-4" />
          Export
        </button>
        <button
          @click="load(pagination?.current_page || 1)"
          class="px-3 py-2 rounded-lg border border-gray-300 text-gray-600 text-xs font-medium hover:bg-gray-50 transition-colors inline-flex items-center gap-1.5"
          title="Refresh"
        >
          <ArrowPathIcon class="w-4 h-4" />
        </button>
      </template>

      <template #default="{ item }">
        <!-- Customer -->
        <td class="table-cell">
          <div class="flex items-center gap-2.5">
            <div class="w-9 h-9 rounded-full overflow-hidden shrink-0 bg-slate-100 flex items-center justify-center font-bold text-xs text-slate-600">
              <img v-if="item.user?.avatar_url" :src="item.user.avatar_url" class="w-full h-full object-cover" />
              <span v-else>{{ getInitials(item.user?.name) }}</span>
            </div>
            <div class="min-w-0">
              <p class="font-semibold text-sm truncate" style="color:var(--text-primary)">
                {{ item.user?.name || 'Unknown Customer' }}
              </p>
              <p class="text-xs truncate" style="color:var(--text-muted)">
                {{ item.user?.email || item.user?.phone || '—' }}
              </p>
            </div>
          </div>
        </td>

        <!-- Product -->
        <td class="table-cell">
          <div class="flex items-center gap-3">
            <div class="w-10 h-10 rounded-lg overflow-hidden shrink-0" style="background-color:var(--border-light)">
              <img v-if="item.product?.thumbnail_url" :src="item.product.thumbnail_url" class="w-full h-full object-cover" />
              <div v-else class="w-full h-full flex items-center justify-center">
                <Package class="w-4 h-4" style="color:var(--text-muted)" />
              </div>
            </div>
            <div class="min-w-0">
              <router-link
                v-if="item.product?.uuid"
                :to="`/products/${item.product.uuid}`"
                class="font-semibold text-sm hover:underline block truncate"
                style="color:var(--text-primary)"
              >
                {{ item.product?.name }}
              </router-link>
              <div class="flex items-center gap-2 mt-0.5 text-xs" style="color:var(--text-muted)">
                <span>{{ item.product?.sku || 'No SKU' }}</span>
                <span>•</span>
                <span class="font-medium" style="color:var(--text-primary)">
                  ৳{{ Number(item.product?.current_price || 0).toLocaleString() }}
                </span>
                <span class="inline-flex items-center gap-0.5 text-rose-600 font-medium">
                  ♥ {{ item.product?.wishlist_count || 0 }}
                </span>
              </div>
            </div>
          </div>
        </td>

        <!-- Vendor / Owner -->
        <td class="table-cell">
          <div v-if="item.vendor">
            <span class="inline-flex items-center px-2 py-0.5 rounded-sm whitespace-nowrap text-xs font-medium bg-indigo-50 text-indigo-700">
              {{ item.vendor.shop_name }}
            </span>
            <p class="text-[11px] mt-1" style="color:var(--text-muted)">
              Vendor Store
            </p>
          </div>
          <span
            v-else
            class="inline-flex items-center px-2 py-0.5 rounded-sm whitespace-nowrap text-xs font-medium bg-emerald-50 text-emerald-700"
          >
            Platform Catalog
          </span>
        </td>

        <!-- Stock -->
        <td class="table-cell">
          <span
            v-if="!item.product?.is_in_stock"
            class="inline-flex items-center px-2 py-0.5 rounded-sm whitespace-nowrap text-xs font-medium bg-red-50 text-red-700"
          >
            Out of stock
          </span>
          <span
            v-else-if="item.product?.is_low_stock"
            class="inline-flex items-center px-2 py-0.5 rounded-sm whitespace-nowrap text-xs font-medium bg-amber-50 text-amber-700"
          >
            Low ({{ item.product?.stock_quantity }})
          </span>
          <span
            v-else
            class="inline-flex items-center px-2 py-0.5 rounded-sm whitespace-nowrap text-xs font-medium bg-emerald-50 text-emerald-700"
          >
            In stock ({{ item.product?.stock_quantity }})
          </span>
        </td>

        <!-- Added Date -->
        <td class="table-cell text-xs" style="color:var(--text-muted)">
          {{ formatDate(item.added_at) }}
        </td>

        <!-- Actions -->
        <td class="table-cell text-right">
          <div class="flex items-center justify-end gap-1.5">
            <Tooltip text="Notify Customer (App & Email)">
              <button
                @click="openNotifyModal(item)"
                class="px-2.5 py-1.5 rounded-lg border border-blue-200 bg-blue-50/70 hover:bg-blue-100 text-blue-700 text-xs font-semibold inline-flex items-center gap-1 transition-all"
              >
                <PaperAirplaneIcon class="w-3.5 h-3.5" />
                Notify
              </button>
            </Tooltip>
            <Tooltip text="Remove Wishlist Entry">
              <button
                @click="deleteTarget = item"
                class="p-1.5 rounded-lg border border-gray-300 hover:border-red-400 text-red-400 hover:bg-red-50 transition-all"
              >
                <TrashIcon class="w-4 h-4" />
              </button>
            </Tooltip>
          </div>
        </td>
      </template>
    </DataTable>

    <!-- Send Notification Modal -->
    <div v-if="notifyTarget" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
      <div class="bg-white rounded-2xl shadow-xl border border-gray-200 w-full max-w-lg overflow-hidden">
        <div class="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
          <div>
            <h3 class="text-base font-bold text-gray-900">Notify Customer</h3>
            <p class="text-xs text-gray-500 mt-0.5">
              Sending to <span class="font-semibold text-gray-800">{{ notifyTarget.user?.name }}</span> ({{ notifyTarget.user?.email }})
            </p>
          </div>
          <button @click="notifyTarget = null" class="p-1 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100">
            <XMarkIcon class="w-5 h-5" />
          </button>
        </div>

        <form @submit.prevent="submitNotification" class="p-6 space-y-4">
          <div class="rounded-xl bg-slate-50 border border-slate-200 p-3 flex items-center justify-between gap-3">
            <div class="min-w-0">
              <p class="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Wishlisted Product</p>
              <p class="text-sm font-semibold text-slate-900 truncate">{{ notifyTarget.product?.name }}</p>
              <p class="text-xs text-slate-500">
                {{ notifyTarget.vendor ? `Vendor: ${notifyTarget.vendor.shop_name}` : 'Platform Catalog' }}
                • ৳{{ Number(notifyTarget.product?.current_price || 0).toLocaleString() }}
              </p>
            </div>
          </div>

          <!-- Delivery Channel -->
          <div>
            <label class="block text-xs font-semibold text-gray-700 mb-1.5">Delivery Channel</label>
            <div class="grid grid-cols-3 gap-2">
              <button
                v-for="ch in channelOptions"
                :key="ch.value"
                type="button"
                @click="notifyForm.channel = ch.value"
                :class="[
                  'py-2 px-3 rounded-lg border text-xs font-semibold transition-all text-center',
                  notifyForm.channel === ch.value
                    ? 'border-blue-600 bg-blue-50 text-blue-700 ring-1 ring-blue-600'
                    : 'border-gray-200 text-gray-600 hover:bg-gray-50'
                ]"
              >
                {{ ch.label }}
              </button>
            </div>
          </div>

          <!-- Quick Presets -->
          <div>
            <label class="block text-xs font-semibold text-gray-700 mb-1.5">Quick Templates</label>
            <div class="flex flex-wrap gap-1.5">
              <button
                type="button"
                @click="applyTemplate('price_drop')"
                class="px-2.5 py-1 rounded-md bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-medium"
              >
                Price Drop
              </button>
              <button
                type="button"
                @click="applyTemplate('back_in_stock')"
                class="px-2.5 py-1 rounded-md bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-medium"
              >
                Back in Stock
              </button>
              <button
                type="button"
                @click="applyTemplate('limited_offer')"
                class="px-2.5 py-1 rounded-md bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-medium"
              >
                Limited Stock Reminder
              </button>
            </div>
          </div>

          <div>
            <label class="block text-xs font-semibold text-gray-700 mb-1">Notification Title</label>
            <input
              v-model="notifyForm.title"
              type="text"
              required
              maxlength="160"
              class="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="e.g. Price Drop on Your Wishlisted Item"
            />
          </div>

          <div>
            <label class="block text-xs font-semibold text-gray-700 mb-1">Message</label>
            <textarea
              v-model="notifyForm.message"
              rows="4"
              required
              maxlength="2000"
              class="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Write a personalized alert for the customer..."
            />
          </div>

          <div class="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              @click="notifyTarget = null"
              class="px-4 py-2 text-xs font-semibold text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              :disabled="sending"
              class="btn-primary text-xs px-4 py-2 inline-flex items-center gap-1.5"
            >
              <PaperAirplaneIcon class="w-4 h-4" />
              {{ sending ? 'Sending...' : 'Send Notification' }}
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- Delete Confirmation -->
    <ConfirmModal
      :show="!!deleteTarget"
      title="Remove Wishlist Entry"
      :message="`Remove '${deleteTarget?.product?.name}' from ${deleteTarget?.user?.name}'s wishlist?`"
      :loading="deleting"
      @confirm="doDelete"
      @cancel="deleteTarget = null"
    />
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { useToast } from 'vue-toastification'
import BreadcrumbHeader from '@ecom/ui/components/BreadcrumbHeader.vue'
import DataTable from '@ecom/ui/components/DataTable.vue'
import SelectBox from '@ecom/ui/components/SelectBox.vue'
import ConfirmModal from '@ecom/ui/components/ConfirmModal.vue'
import Tooltip from '@ecom/ui/components/Tooltip.vue'
import { useCsvExport } from '@ecom/ui/composables/useCsvExport'
import { wishlistApi } from '@/api'
import { Package, Download } from 'lucide-vue-next'
import {
  HeartIcon,
  UsersIcon,
  BuildingStorefrontIcon,
  ShoppingBagIcon,
  ArrowPathIcon,
  PaperAirplaneIcon,
  TrashIcon,
  BellAlertIcon,
  XMarkIcon,
} from '@heroicons/vue/24/outline'

const route = useRoute()
const toast = useToast()
const { exportToCsv } = useCsvExport()

const wishlists = ref([])
const vendors = ref([])
const pagination = ref(null)
const loading = ref(true)
const summary = ref({
  total_wishlists: 0,
  unique_customers: 0,
  unique_products: 0,
  vendor_product_wishlists: 0,
  platform_product_wishlists: 0,
})

const search = ref('')
const ownerFilter = ref('all')
const vendorFilter = ref('')
const stockFilter = ref('all')
const sortBy = ref('latest')

const deleteTarget = ref(null)
const deleting = ref(false)
const notifyTarget = ref(null)
const sending = ref(false)
const notifyForm = ref({
  channel: 'both',
  title: '',
  message: '',
  type: 'wishlist',
})

const breadcrumbItems = computed(() => [
  { label: 'Catalog', to: '/products' },
  { label: 'Customer Wishlists', icon: HeartIcon },
])

const columns = [
  { key: 'customer', label: 'Customer' },
  { key: 'product', label: 'Wishlisted Product' },
  { key: 'vendor', label: 'Seller / Owner', class: 'w-48' },
  { key: 'stock', label: 'Stock', class: 'w-36' },
  { key: 'added_at', label: 'Wishlisted On' },
  { key: 'actions', label: 'Actions', align: 'right' },
]

const ownerOptions = [
  { value: 'all', label: 'All Owners' },
  { value: 'vendor', label: 'Vendor Products' },
  { value: 'platform', label: 'Platform Catalog' },
]

const stockOptions = [
  { value: 'all', label: 'All Stock' },
  { value: 'in_stock', label: 'In Stock' },
  { value: 'low_stock', label: 'Low Stock' },
  { value: 'out_of_stock', label: 'Out of Stock' },
]

const sortOptions = [
  { value: 'latest', label: 'Newest First' },
  { value: 'oldest', label: 'Oldest First' },
  { value: 'popular', label: 'Most Wishlisted' },
  { value: 'price_desc', label: 'Price: High to Low' },
  { value: 'price_asc', label: 'Price: Low to High' },
]

const channelOptions = [
  { value: 'both', label: 'Both (App + Email)' },
  { value: 'in_app', label: 'In-App Only' },
  { value: 'email', label: 'Email Only' },
]

const vendorSelectOptions = computed(() => [
  { value: '', label: 'All Vendors' },
  ...vendors.value.map(v => ({ value: v.uuid, label: v.shop_name })),
])

const getInitials = name => {
  if (!name) return '?'
  return name.split(' ').slice(0, 2).map(s => s[0]).join('').toUpperCase()
}

const formatDate = iso => {
  if (!iso) return '—'
  return new Date(iso).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

const onOwnerChange = () => {
  if (ownerFilter.value === 'platform') {
    vendorFilter.value = ''
  }
  load(1)
}

const load = async (page = 1) => {
  loading.value = true
  try {
    const { data } = await wishlistApi.list({
      page,
      per_page: 15,
      search: search.value || undefined,
      owner_type: ownerFilter.value,
      vendor_uuid: vendorFilter.value || undefined,
      stock: stockFilter.value,
      sort: sortBy.value,
    })
    wishlists.value = data.data || []
    pagination.value = data.meta || null
    if (data.summary) summary.value = data.summary
    if (data.vendors) vendors.value = data.vendors
  } catch {
    toast.error('Failed to load wishlist monitor data')
  } finally {
    loading.value = false
  }
}

const openNotifyModal = item => {
  notifyTarget.value = item
  notifyForm.value = {
    channel: 'both',
    type: 'wishlist',
    title: `Special Update on ${item.product?.name || 'Your Wishlisted Item'}`,
    message: `Hi ${item.user?.name || 'there'}, "${item.product?.name || 'this item'}" in your wishlist is ready to order now at ৳${Number(item.product?.current_price || 0).toLocaleString()}.`,
  }
}

const applyTemplate = key => {
  const productName = notifyTarget.value?.product?.name || 'your wishlisted product'
  const customerName = notifyTarget.value?.user?.name || 'there'
  const price = Number(notifyTarget.value?.product?.current_price || 0).toLocaleString()

  if (key === 'price_drop') {
    notifyForm.value.title = `Price Drop Alert: ${productName}`
    notifyForm.value.message = `Hi ${customerName}, great news! "${productName}" from your wishlist is now available at ৳${price}. Grab yours before the offer ends.`
  } else if (key === 'back_in_stock') {
    notifyForm.value.title = `Back in Stock: ${productName}`
    notifyForm.value.message = `Hi ${customerName}, "${productName}" from your wishlist is back in stock! Visit our store to complete your order.`
  } else if (key === 'limited_offer') {
    notifyForm.value.title = `Low Stock Reminder: ${productName}`
    notifyForm.value.message = `Hi ${customerName}, only a few units of "${productName}" are left in stock. Complete your purchase while supplies last.`
  }
}

const submitNotification = async () => {
  if (!notifyTarget.value) return
  sending.value = true
  try {
    await wishlistApi.notifyCustomer(notifyTarget.value.uuid, notifyForm.value)
    toast.success('Notification dispatched to customer')
    notifyTarget.value = null
  } catch (err) {
    toast.error(err.response?.data?.message || 'Failed to send notification')
  } finally {
    sending.value = false
  }
}

const doDelete = async () => {
  if (!deleteTarget.value) return
  deleting.value = true
  try {
    await wishlistApi.destroy(deleteTarget.value.uuid)
    toast.success('Wishlist entry removed')
    deleteTarget.value = null
    load(pagination.value?.current_page || 1)
  } catch {
    toast.error('Failed to remove wishlist entry')
  } finally {
    deleting.value = false
  }
}

const exportWishlists = () => {
  if (!wishlists.value.length) return toast.warning('Nothing to export')
  const rows = wishlists.value.map(item => ({
    Customer: item.user?.name || '',
    Email: item.user?.email || '',
    Phone: item.user?.phone || '',
    Product: item.product?.name || '',
    SKU: item.product?.sku || '',
    Price: item.product?.current_price || 0,
    Seller: item.vendor?.shop_name || 'Platform Catalog',
    Stock: item.product?.stock_quantity || 0,
    WishlistedAt: item.added_at || '',
  }))
  exportToCsv('admin_wishlist_monitor.csv', rows)
}

onMounted(() => {
  if (typeof route.query.search === 'string' && route.query.search.trim()) {
    search.value = route.query.search.trim()
  }
  load(1)
})
</script>
