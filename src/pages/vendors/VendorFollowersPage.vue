<template>
  <div class="space-y-5">
    <BreadcrumbHeader :items="breadcrumbItems" />

    <!-- KPI Cards -->
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <div class="card p-4 flex items-center justify-between">
        <div>
          <p class="text-xs font-medium uppercase tracking-wider" style="color:var(--text-muted)">Total Follows</p>
          <p class="text-2xl font-bold mt-1" style="color:var(--text-primary)">
            {{ Number(summary.total_follows || 0).toLocaleString() }}
          </p>
        </div>
        <div class="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
          <UsersIcon class="w-5 h-5" />
        </div>
      </div>

      <div class="card p-4 flex items-center justify-between">
        <div>
          <p class="text-xs font-medium uppercase tracking-wider" style="color:var(--text-muted)">Unique Followers</p>
          <p class="text-2xl font-bold mt-1" style="color:var(--text-primary)">
            {{ Number(summary.unique_followers || 0).toLocaleString() }}
          </p>
        </div>
        <div class="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
          <UserPlusIcon class="w-5 h-5" />
        </div>
      </div>

      <div class="card p-4 flex items-center justify-between">
        <div>
          <p class="text-xs font-medium uppercase tracking-wider" style="color:var(--text-muted)">Followed Stores</p>
          <p class="text-2xl font-bold mt-1" style="color:var(--text-primary)">
            {{ Number(summary.unique_stores || 0).toLocaleString() }}
          </p>
        </div>
        <div class="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
          <BuildingStorefrontIcon class="w-5 h-5" />
        </div>
      </div>

      <div class="card p-4 flex items-center justify-between">
        <div>
          <p class="text-xs font-medium uppercase tracking-wider" style="color:var(--text-muted)">New (7 Days)</p>
          <p class="text-2xl font-bold mt-1" style="color:var(--text-primary)">
            {{ Number(summary.new_this_week || 0).toLocaleString() }}
          </p>
        </div>
        <div class="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
          <SparklesIcon class="w-5 h-5" />
        </div>
      </div>
    </div>

    <!-- Followers Table -->
    <DataTable
      :items="followers"
      :columns="columns"
      :loading="loading"
      searchable
      :pagination="pagination"
      search-placeholder="Search customer, email, phone, or store..."
      empty-icon="👥"
      empty-text="No store followers recorded yet"
      @search="q => { search = q; load(1) }"
      @page="load"
    >
      <template #filters>
        <SelectBox
          v-model="vendorFilter"
          :options="vendorSelectOptions"
          placeholder="All Stores"
          size="md"
          @change="load(1)"
        />
        <SelectBox
          v-model="notifyFilter"
          :options="notifyOptions"
          placeholder="All Alert Preferences"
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
        <button
          @click="exportFollowers"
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

        <!-- Followed Store -->
        <td class="table-cell">
          <router-link
            v-if="item.vendor?.uuid"
            :to="`/vendors/${item.vendor.uuid}`"
            class="flex items-center gap-2.5 group"
          >
            <div class="w-9 h-9 rounded-lg overflow-hidden shrink-0 border border-gray-200 bg-gray-50 flex items-center justify-center text-xs font-bold text-emerald-700">
              <img v-if="item.vendor.logo_url" :src="item.vendor.logo_url" class="w-full h-full object-cover" />
              <span v-else>{{ item.vendor.shop_name?.charAt(0)?.toUpperCase() || 'V' }}</span>
            </div>
            <div class="min-w-0">
              <p class="font-semibold text-sm group-hover:underline truncate" style="color:var(--text-primary)">
                {{ item.vendor.shop_name }}
              </p>
              <p class="text-[11px]" style="color:var(--text-muted)">
                {{ Number(item.vendor.followers_count || 0).toLocaleString() }} total followers
              </p>
            </div>
          </router-link>
        </td>

        <!-- Alert Preference -->
        <td class="table-cell">
          <span
            class="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium"
            :class="item.notify_new_products ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-100 text-gray-500'"
          >
            {{ item.notify_new_products ? 'Subscribed' : 'Muted' }}
          </span>
        </td>

        <!-- Followed At -->
        <td class="table-cell text-xs" style="color:var(--text-muted)">
          {{ formatDate(item.followed_at) }}
        </td>

        <!-- Actions -->
        <td class="table-cell text-right">
          <div class="flex items-center justify-end gap-1.5">
            <Tooltip text="Notify Follower (App & Email)">
              <button
                @click="openNotifyModal(item)"
                class="px-2.5 py-1.5 rounded-lg border border-blue-200 bg-blue-50/70 hover:bg-blue-100 text-blue-700 text-xs font-semibold inline-flex items-center gap-1 transition-all"
              >
                <PaperAirplaneIcon class="w-3.5 h-3.5" />
                Notify
              </button>
            </Tooltip>
            <Tooltip text="Remove Follower Entry">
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

    <!-- Notify Follower Modal -->
    <div v-if="notifyTarget" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
      <div class="bg-white rounded-2xl shadow-xl border border-gray-200 w-full max-w-lg overflow-hidden">
        <div class="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
          <div>
            <h3 class="text-base font-bold text-gray-900">Notify Store Follower</h3>
            <p class="text-xs text-gray-500 mt-0.5">
              Sending to <span class="font-semibold text-gray-800">{{ notifyTarget.user?.name }}</span> ({{ notifyTarget.user?.email }})
            </p>
          </div>
          <button @click="notifyTarget = null" class="p-1 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100">
            <XMarkIcon class="w-5 h-5" />
          </button>
        </div>

        <form @submit.prevent="submitNotification" class="p-6 space-y-4">
          <div class="rounded-xl bg-slate-50 border border-slate-200 p-3">
            <p class="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Followed Store</p>
            <p class="text-sm font-semibold text-slate-900">{{ notifyTarget.vendor?.shop_name }}</p>
          </div>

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

          <div>
            <label class="block text-xs font-semibold text-gray-700 mb-1">Notification Title</label>
            <input
              v-model="notifyForm.title"
              type="text"
              required
              maxlength="160"
              class="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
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

    <ConfirmModal
      :show="!!deleteTarget"
      title="Remove Follower Entry"
      :message="`Remove ${deleteTarget?.user?.name} from ${deleteTarget?.vendor?.shop_name}'s followers?`"
      :loading="deleting"
      @confirm="doDelete"
      @cancel="deleteTarget = null"
    />
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useToast } from 'vue-toastification'
import BreadcrumbHeader from '@ecom/ui/components/BreadcrumbHeader.vue'
import DataTable from '@ecom/ui/components/DataTable.vue'
import SelectBox from '@ecom/ui/components/SelectBox.vue'
import ConfirmModal from '@ecom/ui/components/ConfirmModal.vue'
import Tooltip from '@ecom/ui/components/Tooltip.vue'
import { useCsvExport } from '@ecom/ui/composables/useCsvExport'
import { vendorApi } from '@/api/vendor'
import { Download } from 'lucide-vue-next'
import {
  UsersIcon,
  UserPlusIcon,
  BuildingStorefrontIcon,
  SparklesIcon,
  ArrowPathIcon,
  PaperAirplaneIcon,
  TrashIcon,
  XMarkIcon,
} from '@heroicons/vue/24/outline'

const toast = useToast()
const { exportToCsv } = useCsvExport()

const followers = ref([])
const vendors = ref([])
const pagination = ref(null)
const loading = ref(true)
const summary = ref({
  total_follows: 0,
  unique_followers: 0,
  unique_stores: 0,
  new_this_week: 0,
})

const search = ref('')
const vendorFilter = ref('')
const notifyFilter = ref('')
const sortBy = ref('latest')

const deleteTarget = ref(null)
const deleting = ref(false)
const notifyTarget = ref(null)
const sending = ref(false)
const notifyForm = ref({
  channel: 'both',
  type: 'vendor',
  title: '',
  message: '',
})

const breadcrumbItems = computed(() => [
  { label: 'Marketplace', to: '/vendors' },
  { label: 'Store Followers', icon: UsersIcon },
])

const columns = [
  { key: 'customer', label: 'Follower' },
  { key: 'vendor', label: 'Followed Store' },
  { key: 'notify_new_products', label: 'Alert Preference' },
  { key: 'followed_at', label: 'Followed On' },
  { key: 'actions', label: 'Actions', align: 'right' },
]

const notifyOptions = [
  { value: '', label: 'All Alert Preferences' },
  { value: 'subscribed', label: 'Subscribed' },
  { value: 'muted', label: 'Muted' },
]

const sortOptions = [
  { value: 'latest', label: 'Newest First' },
  { value: 'oldest', label: 'Oldest First' },
  { value: 'customer_name', label: 'Customer Name (A-Z)' },
  { value: 'store_popular', label: 'Most Popular Store' },
]

const channelOptions = [
  { value: 'both', label: 'Both (App + Email)' },
  { value: 'in_app', label: 'In-App Only' },
  { value: 'email', label: 'Email Only' },
]

const vendorSelectOptions = computed(() => [
  { value: '', label: 'All Stores' },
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

const load = async (page = 1) => {
  loading.value = true
  try {
    const { data } = await vendorApi.allFollowers({
      page,
      per_page: 15,
      search: search.value || undefined,
      vendor_uuid: vendorFilter.value || undefined,
      notify: notifyFilter.value || undefined,
      sort: sortBy.value,
    })
    followers.value = data.data || []
    pagination.value = data.meta || null
    if (data.summary) summary.value = data.summary
    if (data.vendors) vendors.value = data.vendors
  } catch {
    toast.error('Failed to load store followers')
  } finally {
    loading.value = false
  }
}

const openNotifyModal = item => {
  notifyTarget.value = item
  notifyForm.value = {
    channel: 'both',
    type: 'vendor',
    title: `New Updates from ${item.vendor?.shop_name || 'Your Followed Store'}`,
    message: `Hi ${item.user?.name || 'there'}, ${item.vendor?.shop_name || 'a store you follow'} has fresh deals and arrivals waiting for you.`,
  }
}

const submitNotification = async () => {
  if (!notifyTarget.value) return
  sending.value = true
  try {
    await vendorApi.notifyFollower(notifyTarget.value.uuid, notifyForm.value)
    toast.success('Notification dispatched to follower')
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
    await vendorApi.removeFollower(deleteTarget.value.uuid)
    toast.success('Follower entry removed')
    deleteTarget.value = null
    load(pagination.value?.current_page || 1)
  } catch {
    toast.error('Failed to remove follower entry')
  } finally {
    deleting.value = false
  }
}

const exportFollowers = () => {
  if (!followers.value.length) return toast.warning('Nothing to export')
  const rows = followers.value.map(item => ({
    Customer: item.user?.name || '',
    Email: item.user?.email || '',
    Phone: item.user?.phone || '',
    Store: item.vendor?.shop_name || '',
    Alerts: item.notify_new_products ? 'Subscribed' : 'Muted',
    FollowedAt: item.followed_at || '',
  }))
  exportToCsv('admin_store_followers.csv', rows)
}

onMounted(() => load(1))
</script>
