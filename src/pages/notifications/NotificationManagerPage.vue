<template>
  <div class="space-y-5">
    <BreadcrumbHeader :items="breadcrumbItems" />

    <!-- KPI Cards -->
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
      <div class="card p-4">
        <p class="text-xs font-medium uppercase tracking-wider" style="color:var(--text-muted)">Total Dispatches</p>
        <p class="text-2xl font-bold mt-1" style="color:var(--text-primary)">
          {{ Number(summary.total_dispatches || 0).toLocaleString() }}
        </p>
      </div>
      <div class="card p-4">
        <p class="text-xs font-medium uppercase tracking-wider" style="color:var(--text-muted)">Wishlist Outreach</p>
        <p class="text-2xl font-bold mt-1 text-rose-600">
          {{ Number(summary.outreach_sent || 0).toLocaleString() }}
        </p>
      </div>
      <div class="card p-4">
        <p class="text-xs font-medium uppercase tracking-wider" style="color:var(--text-muted)">In-App Delivered</p>
        <p class="text-2xl font-bold mt-1 text-blue-600">
          {{ Number(summary.in_app_deliveries || 0).toLocaleString() }}
        </p>
      </div>
      <div class="card p-4">
        <p class="text-xs font-medium uppercase tracking-wider" style="color:var(--text-muted)">Emails Delivered</p>
        <p class="text-2xl font-bold mt-1 text-emerald-600">
          {{ Number(summary.email_deliveries || 0).toLocaleString() }}
        </p>
      </div>
      <div class="card p-4">
        <p class="text-xs font-medium uppercase tracking-wider" style="color:var(--text-muted)">Partial / Failed</p>
        <p class="text-2xl font-bold mt-1 text-amber-600">
          {{ Number(summary.failed_or_partial || 0).toLocaleString() }}
        </p>
      </div>
    </div>

    <!-- Dispatch Log Table -->
    <DataTable
      :items="dispatches"
      :columns="columns"
      :loading="loading"
      searchable
      :pagination="pagination"
      search-placeholder="Search title, recipient, product..."
      empty-icon="🔔"
      empty-text="No notification dispatches recorded yet"
      @search="q => { search = q; load(1) }"
      @page="load"
    >
      <template #filters>
        <SelectBox
          v-model="contextFilter"
          :options="contextOptions"
          placeholder="All Contexts"
          size="md"
          @change="load(1)"
        />
        <SelectBox
          v-model="channelFilter"
          :options="channelOptions"
          placeholder="All Channels"
          size="md"
          @change="load(1)"
        />
        <SelectBox
          v-model="statusFilter"
          :options="statusOptions"
          placeholder="All Statuses"
          size="md"
          @change="load(1)"
        />
      </template>

      <template #actions>
        <button
          @click="load(pagination?.current_page || 1)"
          class="px-3 py-2 rounded-lg border border-gray-300 text-gray-600 text-xs font-medium hover:bg-gray-50 transition-colors inline-flex items-center gap-1.5"
          title="Refresh"
        >
          <ArrowPathIcon class="w-4 h-4" />
        </button>
        <button @click="openSendModal" class="btn-primary inline-flex items-center gap-1.5">
          <PaperAirplaneIcon class="w-4 h-4" />
          Send Notification
        </button>
      </template>

      <template #default="{ item }">
        <!-- Title & Message -->
        <td class="table-cell max-w-xs">
          <p class="font-semibold text-sm truncate" style="color:var(--text-primary)">{{ item.title }}</p>
          <p class="text-xs line-clamp-2 mt-0.5" style="color:var(--text-muted)">{{ item.message }}</p>
          <p v-if="item.product" class="text-[11px] mt-1 text-blue-600 font-medium truncate">
            Product: {{ item.product.name }}
          </p>
        </td>

        <!-- Recipient -->
        <td class="table-cell">
          <div v-if="item.recipient_group === 'admins'">
            <span class="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-purple-50 text-purple-700">
              Admin Team
            </span>
          </div>
          <div v-else-if="item.recipient">
            <p class="font-medium text-sm" style="color:var(--text-primary)">{{ item.recipient.name }}</p>
            <p class="text-xs" style="color:var(--text-muted)">
              {{ item.recipient.email }}
              <span v-if="item.recipient_group === 'vendor'" class="ml-1 text-indigo-600 font-semibold">(Vendor)</span>
            </p>
          </div>
          <span v-else class="text-xs" style="color:var(--text-muted)">—</span>
        </td>

        <!-- Context -->
        <td class="table-cell">
          <span class="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700">
            {{ formatContext(item.context) }}
          </span>
        </td>

        <!-- Channel Delivery -->
        <td class="table-cell">
          <div class="flex flex-wrap gap-1">
            <span
              v-if="item.channel === 'in_app' || item.channel === 'both'"
              :class="[
                'inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold',
                item.in_app_sent ? 'bg-blue-50 text-blue-700' : 'bg-gray-100 text-gray-500'
              ]"
            >
              App {{ item.in_app_sent ? '✓' : '✕' }}
            </span>
            <span
              v-if="item.channel === 'email' || item.channel === 'both'"
              :class="[
                'inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold',
                item.email_sent ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-100 text-gray-500'
              ]"
            >
              Email {{ item.email_sent ? '✓' : '✕' }}
            </span>
          </div>
        </td>

        <!-- Status -->
        <td class="table-cell">
          <span
            :class="[
              'inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold capitalize',
              item.status === 'dispatched'
                ? 'bg-emerald-50 text-emerald-700'
                : item.status === 'partial'
                  ? 'bg-amber-50 text-amber-700'
                  : 'bg-red-50 text-red-700'
            ]"
          >
            {{ item.status }}
          </span>
        </td>

        <!-- Sent At -->
        <td class="table-cell text-xs" style="color:var(--text-muted)">
          {{ formatDate(item.sent_at || item.created_at) }}
        </td>

        <!-- Actions -->
        <td class="table-cell text-right">
          <Tooltip text="Delete Log">
            <button
              @click="deleteTarget = item"
              class="p-1.5 rounded-lg border border-gray-300 hover:border-red-400 text-red-400 hover:bg-red-50 transition-all"
            >
              <TrashIcon class="w-4 h-4" />
            </button>
          </Tooltip>
        </td>
      </template>
    </DataTable>

    <!-- Compose & Send Notification Modal -->
    <div v-if="showSendModal" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
      <div class="bg-white rounded-2xl shadow-xl border border-gray-200 w-full max-w-lg overflow-hidden">
        <div class="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
          <div>
            <h3 class="text-base font-bold text-gray-900">Send Customer Notification</h3>
            <p class="text-xs text-gray-500 mt-0.5">Dispatch an in-app alert, email, or both</p>
          </div>
          <button @click="showSendModal = false" class="p-1 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100">
            <XMarkIcon class="w-5 h-5" />
          </button>
        </div>

        <form @submit.prevent="submitSend" class="p-6 space-y-4">
          <div>
            <label class="block text-xs font-semibold text-gray-700 mb-1">Select Customer</label>
            <select
              v-model="sendForm.user_uuid"
              required
              class="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
            >
              <option value="" disabled>
                {{ loadingCustomers ? 'Loading customers...' : 'Choose a customer...' }}
              </option>
              <option v-for="c in customers" :key="c.uuid" :value="c.uuid">
                {{ c.name }} ({{ c.email }})
              </option>
            </select>
          </div>

          <div>
            <label class="block text-xs font-semibold text-gray-700 mb-1.5">Channel</label>
            <div class="grid grid-cols-3 gap-2">
              <button
                v-for="ch in sendChannelOptions"
                :key="ch.value"
                type="button"
                @click="sendForm.channel = ch.value"
                :class="[
                  'py-2 px-3 rounded-lg border text-xs font-semibold transition-all text-center',
                  sendForm.channel === ch.value
                    ? 'border-blue-600 bg-blue-50 text-blue-700 ring-1 ring-blue-600'
                    : 'border-gray-200 text-gray-600 hover:bg-gray-50'
                ]"
              >
                {{ ch.label }}
              </button>
            </div>
          </div>

          <div>
            <label class="block text-xs font-semibold text-gray-700 mb-1">Title</label>
            <input
              v-model="sendForm.title"
              type="text"
              required
              maxlength="160"
              class="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Notification title..."
            />
          </div>

          <div>
            <label class="block text-xs font-semibold text-gray-700 mb-1">Message</label>
            <textarea
              v-model="sendForm.message"
              rows="4"
              required
              maxlength="2000"
              class="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Write your customer notification message..."
            />
          </div>

          <div>
            <label class="block text-xs font-semibold text-gray-700 mb-1">Action Link (optional)</label>
            <input
              v-model="sendForm.action_url"
              type="text"
              maxlength="255"
              class="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="/products/example-slug"
            />
          </div>

          <div class="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              @click="showSendModal = false"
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
              {{ sending ? 'Dispatching...' : 'Send Notification' }}
            </button>
          </div>
        </form>
      </div>
    </div>

    <ConfirmModal
      :show="!!deleteTarget"
      title="Delete Dispatch Log"
      :message="`Delete notification dispatch '${deleteTarget?.title}'?`"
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
import { notificationApi, customerApi } from '@/api'
import {
  BellAlertIcon,
  ArrowPathIcon,
  PaperAirplaneIcon,
  TrashIcon,
  XMarkIcon,
} from '@heroicons/vue/24/outline'

const toast = useToast()

const dispatches = ref([])
const pagination = ref(null)
const loading = ref(true)
const summary = ref({
  total_dispatches: 0,
  outreach_sent: 0,
  in_app_deliveries: 0,
  email_deliveries: 0,
  failed_or_partial: 0,
})

const search = ref('')
const contextFilter = ref('')
const channelFilter = ref('')
const statusFilter = ref('')

const deleteTarget = ref(null)
const deleting = ref(false)

const showSendModal = ref(false)
const sending = ref(false)
const loadingCustomers = ref(false)
const customers = ref([])
const sendForm = ref({
  user_uuid: '',
  channel: 'both',
  type: 'promotion',
  title: '',
  message: '',
  action_url: '',
})

const breadcrumbItems = computed(() => [
  { label: 'Notifications', to: '/notifications' },
  { label: 'Notification Manager', icon: BellAlertIcon },
])

const columns = [
  { key: 'title', label: 'Notification' },
  { key: 'recipient', label: 'Recipient' },
  { key: 'context', label: 'Source / Context' },
  { key: 'channel', label: 'Channels' },
  { key: 'status', label: 'Status' },
  { key: 'sent_at', label: 'Dispatched' },
  { key: 'actions', label: 'Actions', align: 'right' },
]

const contextOptions = [
  { value: '', label: 'All Contexts' },
  { value: 'wishlist_outreach', label: 'Wishlist Outreach' },
  { value: 'wishlist_vendor_alert', label: 'Wishlist Vendor Alert' },
  { value: 'wishlist_admin_alert', label: 'Wishlist Admin Alert' },
  { value: 'general', label: 'General Alert' },
]

const channelOptions = [
  { value: '', label: 'All Channels' },
  { value: 'both', label: 'Both (App + Email)' },
  { value: 'in_app', label: 'In-App' },
  { value: 'email', label: 'Email' },
]

const sendChannelOptions = [
  { value: 'both', label: 'Both (App + Email)' },
  { value: 'in_app', label: 'In-App Only' },
  { value: 'email', label: 'Email Only' },
]

const statusOptions = [
  { value: '', label: 'All Statuses' },
  { value: 'dispatched', label: 'Dispatched' },
  { value: 'partial', label: 'Partial' },
  { value: 'failed', label: 'Failed' },
]

const formatContext = ctx => ({
  wishlist_outreach: 'Wishlist Outreach',
  wishlist_vendor_alert: 'Wishlist Vendor Alert',
  wishlist_admin_alert: 'Wishlist Admin Alert',
  general: 'Direct Notice',
}[ctx] || ctx)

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
    const { data } = await notificationApi.adminDispatches({
      page,
      per_page: 15,
      search: search.value || undefined,
      context: contextFilter.value || undefined,
      channel: channelFilter.value || undefined,
      status: statusFilter.value || undefined,
    })
    dispatches.value = data.data || []
    pagination.value = data.meta || null
    if (data.summary) summary.value = data.summary
  } catch {
    toast.error('Failed to load notification dispatches')
  } finally {
    loading.value = false
  }
}

const openSendModal = async () => {
  showSendModal.value = true
  sendForm.value = {
    user_uuid: '',
    channel: 'both',
    type: 'promotion',
    title: '',
    message: '',
    action_url: '',
  }
  if (!customers.value.length) {
    loadingCustomers.value = true
    try {
      const { data } = await customerApi.list({ per_page: 50 })
      customers.value = data.data || []
    } catch {
      toast.error('Failed to load customers')
    } finally {
      loadingCustomers.value = false
    }
  }
}

const submitSend = async () => {
  sending.value = true
  try {
    await notificationApi.adminSend(sendForm.value)
    toast.success('Notification dispatched successfully')
    showSendModal.value = false
    load(1)
  } catch (err) {
    toast.error(err.response?.data?.message || 'Failed to dispatch notification')
  } finally {
    sending.value = false
  }
}

const doDelete = async () => {
  if (!deleteTarget.value) return
  deleting.value = true
  try {
    await notificationApi.adminDestroyDispatch(deleteTarget.value.uuid)
    toast.success('Dispatch log deleted')
    deleteTarget.value = null
    load(pagination.value?.current_page || 1)
  } catch {
    toast.error('Failed to delete dispatch log')
  } finally {
    deleting.value = false
  }
}

onMounted(() => load(1))
</script>
