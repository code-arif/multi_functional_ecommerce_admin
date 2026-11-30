<template>
  <div class="space-y-5">
    <BreadcrumbHeader :items="breadcrumbItems" />

    <DataTable
      :items="couriers"
      :columns="columns"
      :loading="loading"
      searchable
      :pagination="pagination"
      search-placeholder="Search courier name, display name or slug..."
      empty-icon="🚛"
      empty-text="No courier partners configured yet"
      @search="q => { search = q; load(1) }"
      @page="load"
    >
      <template #filters>
        <SelectBox
          v-model="statusFilter"
          :options="statusOptions"
          placeholder="All Status"
          size="md"
          @change="load(1)"
        />
      </template>

      <template #actions>
        <button
          @click="openModal(null)"
          class="btn-primary text-xs px-3.5 py-2 inline-flex items-center gap-1.5"
        >
          <PlusIcon class="w-4 h-4" />
          Add Courier
        </button>
        <button
          @click="load(pagination?.current_page || 1)"
          class="px-3 py-2 rounded-lg border border-gray-300 text-gray-600 text-xs font-medium hover:bg-gray-50 transition-colors inline-flex items-center gap-1.5"
          title="Refresh"
        >
          <ArrowPathIcon class="w-4 h-4" />
          Refresh
        </button>
      </template>

      <template #default="{ item }">
        <!-- Courier Info -->
        <td class="table-cell align-top">
          <p class="text-sm font-bold" style="color:var(--text-primary)">
            {{ item.display_name || item.name }}
          </p>
          <p class="text-[11px] font-mono text-gray-500">
            {{ item.name }} • /{{ item.slug }}
          </p>
          <p v-if="item.description" class="text-xs text-gray-500 mt-1 line-clamp-2">
            {{ item.description }}
          </p>
        </td>

        <!-- Contact & Tracking -->
        <td class="table-cell align-top">
          <p class="text-xs text-gray-700">{{ item.contact_phone || '—' }}</p>
          <p class="text-[11px] text-gray-500">{{ item.contact_email || '—' }}</p>
          <p v-if="item.tracking_url_template" class="text-[10px] font-mono truncate max-w-[230px] mt-0.5" style="color:var(--color-primary)">
            {{ item.tracking_url_template }}
          </p>
        </td>

        <!-- Services & Rates Count -->
        <td class="table-cell align-top">
          <div class="flex flex-wrap gap-1">
            <span
              v-for="svc in (item.supported_services || [])"
              :key="svc"
              class="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-semibold uppercase"
            >
              {{ svc }}
            </span>
            <span v-if="!(item.supported_services || []).length" class="text-xs text-gray-400">Standard</span>
          </div>
          <p class="text-[11px] text-gray-500 mt-1">
            {{ Number(item.rates_count || 0) }} active rate rules
          </p>
        </td>

        <!-- Status -->
        <td class="table-cell align-top">
          <StatusBadge
            :value="item.is_active ? 'active' : 'inactive'"
            :label="item.is_active ? 'Active' : 'Inactive'"
          />
          <p class="text-[11px] text-gray-400 mt-1">Order #{{ item.sort_order ?? 0 }}</p>
        </td>

        <!-- Actions -->
        <td class="table-cell align-top text-right">
          <div class="inline-flex items-center justify-end gap-1.5">
            <Tooltip text="Edit Courier">
              <button
                @click="openModal(item)"
                class="p-1.5 rounded-lg border border-gray-300 text-gray-600 hover:bg-gray-50 transition-colors"
              >
                <PencilSquareIcon class="w-4 h-4" />
              </button>
            </Tooltip>
            <Tooltip text="Delete Courier">
              <button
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

    <!-- Create / Edit Courier Modal -->
    <Teleport to="body">
      <div v-if="modal.show" class="fixed inset-0 z-[100] flex items-center justify-center p-4">
        <div class="absolute inset-0 bg-slate-900/55 backdrop-blur-sm" @click="modal.show = false" />
        <div
          class="relative w-full max-w-xl bg-white rounded-2xl border border-slate-200 overflow-hidden max-h-[90vh] flex flex-col"
          style="box-shadow: 0 24px 60px rgba(15, 23, 42, 0.25)"
        >
          <div class="px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0">
            <div>
              <h3 class="text-base font-bold text-slate-900">
                {{ modal.editing ? 'Edit Courier Partner' : 'Add Courier Partner' }}
              </h3>
              <p class="text-xs text-slate-500 mt-0.5">Configure carrier tracking template and service options</p>
            </div>
            <button @click="modal.show = false" class="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100">
              <XMarkIcon class="w-5 h-5" />
            </button>
          </div>

          <form @submit.prevent="submitForm" class="p-6 overflow-y-auto space-y-4 bg-white">
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label class="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">Courier Name *</label>
                <input
                  v-model="form.name"
                  type="text"
                  required
                  placeholder="e.g. Steadfast Courier"
                  class="input input-sm"
                />
              </div>
              <div>
                <label class="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">Display Name</label>
                <input
                  v-model="form.display_name"
                  type="text"
                  placeholder="e.g. Steadfast Express BD"
                  class="input input-sm"
                />
              </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label class="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">Contact Phone</label>
                <input
                  v-model="form.contact_phone"
                  type="text"
                  placeholder="+88017..."
                  class="input input-sm"
                />
              </div>
              <div>
                <label class="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">Contact Email</label>
                <input
                  v-model="form.contact_email"
                  type="email"
                  placeholder="support@courier.com"
                  class="input input-sm"
                />
              </div>
            </div>

            <div>
              <label class="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">Website URL</label>
              <input
                v-model="form.website"
                type="url"
                placeholder="https://courier.example.com"
                class="input input-sm"
              />
            </div>

            <div>
              <label class="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                Tracking URL Template
              </label>
              <input
                v-model="form.tracking_url_template"
                type="text"
                placeholder="https://track.example.com/{tracking_number}"
                class="input input-sm font-mono"
              />
              <p class="text-[11px] text-slate-400 mt-1">Use <code class="text-slate-600">{tracking_number}</code> as placeholder</p>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label class="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">Supported Services (comma separated)</label>
                <input
                  v-model="form.supported_services_text"
                  type="text"
                  placeholder="standard, express, same_day"
                  class="input input-sm"
                />
              </div>
              <div>
                <label class="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">Sort Order</label>
                <input
                  v-model.number="form.sort_order"
                  type="number"
                  min="0"
                  class="input input-sm"
                />
              </div>
            </div>

            <div>
              <label class="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">Description</label>
              <textarea
                v-model="form.description"
                rows="2"
                placeholder="Coverage summary or SLA notes..."
                class="input input-sm"
              ></textarea>
            </div>

            <label class="flex items-center gap-2.5 text-xs font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                v-model="form.is_active"
                class="w-4 h-4 rounded cursor-pointer"
                style="accent-color:var(--color-primary)"
              />
              Active for Rate Calculation &amp; Shipment Assignment
            </label>

            <div class="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button type="button" @click="modal.show = false" class="btn-ghost border text-xs" style="border-color:var(--border)">
                Cancel
              </button>
              <button
                type="submit"
                :disabled="modal.loading"
                class="btn-primary text-xs px-5 py-2 disabled:opacity-50"
              >
                {{ modal.loading ? 'Saving...' : (modal.editing ? 'Save Changes' : 'Create Courier') }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </Teleport>

    <ConfirmModal
      :show="!!deleteTarget"
      title="Delete Courier"
      :message="`Delete '${deleteTarget?.display_name || deleteTarget?.name}'? Couriers with active shipping rates must clear rates first.`"
      :loading="deleting"
      @confirm="doDelete"
      @cancel="deleteTarget = null"
    />
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { useToast } from 'vue-toastification'
import BreadcrumbHeader from '@ecom/ui/components/BreadcrumbHeader.vue'
import DataTable from '@ecom/ui/components/DataTable.vue'
import SelectBox from '@ecom/ui/components/SelectBox.vue'
import StatusBadge from '@ecom/ui/components/StatusBadge.vue'
import ConfirmModal from '@ecom/ui/components/ConfirmModal.vue'
import Tooltip from '@ecom/ui/components/Tooltip.vue'
import { shippingApi } from '@/api'
import {
  TruckIcon,
  BuildingStorefrontIcon,
  PlusIcon,
  ArrowPathIcon,
  PencilSquareIcon,
  TrashIcon,
  XMarkIcon,
} from '@heroicons/vue/24/outline'

const toast = useToast()

const couriers = ref([])
const pagination = ref(null)
const loading = ref(true)
const search = ref('')
const statusFilter = ref('all')

const deleteTarget = ref(null)
const deleting = ref(false)

const modal = reactive({
  show: false,
  loading: false,
  editing: null,
})

const form = reactive({
  name: '',
  display_name: '',
  contact_phone: '',
  contact_email: '',
  website: '',
  tracking_url_template: '',
  supported_services_text: 'standard, express',
  sort_order: 0,
  description: '',
  is_active: true,
})

const breadcrumbItems = computed(() => [
  { label: 'Shipping & Logistics', to: '/shipping/shipments', icon: TruckIcon },
  { label: 'Couriers', icon: BuildingStorefrontIcon },
])

const statusOptions = [
  { value: 'all', label: 'All Status' },
  { value: 'active', label: 'Active Only' },
  { value: 'inactive', label: 'Inactive Only' },
]

const columns = [
  { key: 'name', label: 'Courier Partner' },
  { key: 'contact', label: 'Contact & Tracking', class: 'w-60' },
  { key: 'services', label: 'Services & Rates', class: 'w-52' },
  { key: 'status', label: 'Status', class: 'w-28' },
  { key: 'actions', label: 'Actions', class: 'w-28 text-right' },
]

async function load(page = 1) {
  loading.value = true
  try {
    const { data } = await shippingApi.couriers({
      search: search.value || undefined,
      status: statusFilter.value !== 'all' ? statusFilter.value : undefined,
      page,
      per_page: 25,
    })
    couriers.value = data.data || []
    pagination.value = data.pagination || data.meta || null
  } catch (err) {
    toast.error(err?.response?.data?.message || 'Failed to load couriers')
  } finally {
    loading.value = false
  }
}

function openModal(item) {
  modal.editing = item
  form.name = item?.name || ''
  form.display_name = item?.display_name || ''
  form.contact_phone = item?.contact_phone || ''
  form.contact_email = item?.contact_email || ''
  form.website = item?.website || ''
  form.tracking_url_template = item?.tracking_url_template || ''
  form.supported_services_text = Array.isArray(item?.supported_services)
    ? item.supported_services.join(', ')
    : 'standard, express'
  form.sort_order = item?.sort_order ?? 0
  form.description = item?.description || ''
  form.is_active = item ? Boolean(item.is_active) : true
  modal.show = true
}

async function submitForm() {
  modal.loading = true
  try {
    const services = form.supported_services_text
      .split(',')
      .map(s => s.trim())
      .filter(Boolean)

    const payload = {
      name: form.name.trim(),
      display_name: form.display_name.trim() || null,
      contact_phone: form.contact_phone.trim() || null,
      contact_email: form.contact_email.trim() || null,
      website: form.website.trim() || null,
      tracking_url_template: form.tracking_url_template.trim() || null,
      supported_services: services,
      sort_order: Number(form.sort_order || 0),
      description: form.description.trim() || null,
      is_active: Boolean(form.is_active),
    }

    if (modal.editing) {
      await shippingApi.updateCourier(modal.editing.uuid, payload)
      toast.success('Courier updated')
    } else {
      await shippingApi.createCourier(payload)
      toast.success('Courier created')
    }

    modal.show = false
    await load(pagination.value?.current_page || 1)
  } catch (err) {
    toast.error(err?.response?.data?.message || 'Failed to save courier')
  } finally {
    modal.loading = false
  }
}

async function doDelete() {
  if (!deleteTarget.value) return
  deleting.value = true
  try {
    await shippingApi.deleteCourier(deleteTarget.value.uuid)
    toast.success('Courier deleted')
    deleteTarget.value = null
    await load(pagination.value?.current_page || 1)
  } catch (err) {
    toast.error(err?.response?.data?.message || 'Failed to delete courier')
  } finally {
    deleting.value = false
  }
}

onMounted(() => load(1))
</script>
