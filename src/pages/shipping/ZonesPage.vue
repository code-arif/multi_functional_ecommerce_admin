<template>
  <div class="space-y-5">
    <BreadcrumbHeader :items="breadcrumbItems" />

    <DataTable
      :items="zones"
      :columns="columns"
      :loading="loading"
      searchable
      :pagination="pagination"
      search-placeholder="Search zone name or description..."
      empty-icon="🗺️"
      empty-text="No shipping zones configured yet"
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
          Add Zone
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
        <!-- Zone Name -->
        <td class="table-cell align-top">
          <p class="text-sm font-bold" style="color:var(--text-primary)">{{ item.name }}</p>
          <p class="text-[11px] font-mono text-gray-400">/{{ item.slug }}</p>
          <p v-if="item.description" class="text-xs text-gray-500 mt-1 line-clamp-2">{{ item.description }}</p>
        </td>

        <!-- Geographic Coverage -->
        <td class="table-cell align-top">
          <div class="space-y-1 text-xs">
            <p>
              <span class="font-semibold text-gray-600">Countries:</span>
              <span class="ml-1 text-gray-800">{{ (item.countries || []).length ? item.countries.join(', ') : 'All (Global)' }}</span>
            </p>
            <p v-if="(item.states || []).length">
              <span class="font-semibold text-gray-600">States/Divisions:</span>
              <span class="ml-1 text-gray-800">{{ item.states.join(', ') }}</span>
            </p>
            <p v-if="(item.cities || []).length">
              <span class="font-semibold text-gray-600">Cities:</span>
              <span class="ml-1 text-gray-800">{{ item.cities.join(', ') }}</span>
            </p>
            <p v-if="(item.postal_codes || []).length">
              <span class="font-semibold text-gray-600">Postal Codes:</span>
              <span class="ml-1 font-mono text-gray-700">{{ item.postal_codes.join(', ') }}</span>
            </p>
          </div>
        </td>

        <!-- Linked Rates -->
        <td class="table-cell align-top">
          <span
            class="px-2.5 py-1 rounded-full text-xs font-bold"
            style="background-color:var(--color-primary-pale); color:var(--color-primary)"
          >
            {{ Number(item.rates_count || 0) }} rates
          </span>
        </td>

        <!-- Status -->
        <td class="table-cell align-top">
          <StatusBadge
            :value="item.is_active ? 'active' : 'inactive'"
            :label="item.is_active ? 'Active' : 'Inactive'"
          />
        </td>

        <!-- Actions -->
        <td class="table-cell align-top text-right">
          <div class="inline-flex items-center justify-end gap-1.5">
            <Tooltip text="Edit Zone">
              <button
                @click="openModal(item)"
                class="p-1.5 rounded-lg border border-gray-300 text-gray-600 hover:bg-gray-50 transition-colors"
              >
                <PencilSquareIcon class="w-4 h-4" />
              </button>
            </Tooltip>
            <Tooltip text="Delete Zone">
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

    <!-- Create / Edit Zone Modal -->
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
                {{ modal.editing ? 'Edit Shipping Zone' : 'Add Shipping Zone' }}
              </h3>
              <p class="text-xs text-slate-500 mt-0.5">Define regional delivery boundaries (leave arrays blank for wildcard)</p>
            </div>
            <button @click="modal.show = false" class="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100">
              <XMarkIcon class="w-5 h-5" />
            </button>
          </div>

          <form @submit.prevent="submitForm" class="p-6 overflow-y-auto space-y-4 bg-white">
            <div>
              <label class="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">Zone Name *</label>
              <input
                v-model="form.name"
                type="text"
                required
                placeholder="e.g. Inside Dhaka Metro"
                class="input input-sm"
              />
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label class="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">Country Codes (ISO, comma separated)</label>
                <input
                  v-model="form.countries_text"
                  type="text"
                  placeholder="BD, IN, US (blank = All)"
                  class="input input-sm uppercase"
                />
              </div>
              <div>
                <label class="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">States / Divisions</label>
                <input
                  v-model="form.states_text"
                  type="text"
                  placeholder="Dhaka, Chattogram"
                  class="input input-sm"
                />
              </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label class="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">Cities</label>
                <input
                  v-model="form.cities_text"
                  type="text"
                  placeholder="Dhaka, Gazipur, Savar"
                  class="input input-sm"
                />
              </div>
              <div>
                <label class="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">Postal Codes (supports * wildcard)</label>
                <input
                  v-model="form.postal_codes_text"
                  type="text"
                  placeholder="1205, 121*, 1000"
                  class="input input-sm font-mono"
                />
              </div>
            </div>

            <div>
              <label class="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">Description</label>
              <textarea
                v-model="form.description"
                rows="2"
                placeholder="Coverage notes for operations team..."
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
              Active Zone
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
                {{ modal.loading ? 'Saving...' : (modal.editing ? 'Save Changes' : 'Create Zone') }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </Teleport>

    <ConfirmModal
      :show="!!deleteTarget"
      title="Delete Shipping Zone"
      :message="`Delete zone '${deleteTarget?.name}'? Zones with active shipping rates must clear rates first.`"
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
  MapPinIcon,
  PlusIcon,
  ArrowPathIcon,
  PencilSquareIcon,
  TrashIcon,
  XMarkIcon,
} from '@heroicons/vue/24/outline'

const toast = useToast()

const zones = ref([])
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
  description: '',
  countries_text: 'BD',
  states_text: '',
  cities_text: '',
  postal_codes_text: '',
  is_active: true,
})

const breadcrumbItems = computed(() => [
  { label: 'Shipping & Logistics', to: '/shipping/shipments', icon: TruckIcon },
  { label: 'Shipping Zones', icon: MapPinIcon },
])

const statusOptions = [
  { value: 'all', label: 'All Status' },
  { value: 'active', label: 'Active Only' },
  { value: 'inactive', label: 'Inactive Only' },
]

const columns = [
  { key: 'name', label: 'Zone Name', class: 'w-56' },
  { key: 'coverage', label: 'Geographic Coverage' },
  { key: 'rates_count', label: 'Rates', class: 'w-28' },
  { key: 'status', label: 'Status', class: 'w-28' },
  { key: 'actions', label: 'Actions', class: 'w-28 text-right' },
]

function parseCsvList(text) {
  return String(text || '')
    .split(',')
    .map(v => v.trim())
    .filter(Boolean)
}

async function load(page = 1) {
  loading.value = true
  try {
    const { data } = await shippingApi.zones({
      search: search.value || undefined,
      status: statusFilter.value !== 'all' ? statusFilter.value : undefined,
      page,
      per_page: 25,
    })
    zones.value = data.data || []
    pagination.value = data.pagination || data.meta || null
  } catch (err) {
    toast.error(err?.response?.data?.message || 'Failed to load shipping zones')
  } finally {
    loading.value = false
  }
}

function openModal(item) {
  modal.editing = item
  form.name = item?.name || ''
  form.description = item?.description || ''
  form.countries_text = Array.isArray(item?.countries) ? item.countries.join(', ') : (item ? '' : 'BD')
  form.states_text = Array.isArray(item?.states) ? item.states.join(', ') : ''
  form.cities_text = Array.isArray(item?.cities) ? item.cities.join(', ') : ''
  form.postal_codes_text = Array.isArray(item?.postal_codes) ? item.postal_codes.join(', ') : ''
  form.is_active = item ? Boolean(item.is_active) : true
  modal.show = true
}

async function submitForm() {
  modal.loading = true
  try {
    const payload = {
      name: form.name.trim(),
      description: form.description.trim() || null,
      countries: parseCsvList(form.countries_text).map(c => c.toUpperCase().slice(0, 5)),
      states: parseCsvList(form.states_text),
      cities: parseCsvList(form.cities_text),
      postal_codes: parseCsvList(form.postal_codes_text),
      is_active: Boolean(form.is_active),
    }

    if (modal.editing) {
      await shippingApi.updateZone(modal.editing.uuid, payload)
      toast.success('Shipping zone updated')
    } else {
      await shippingApi.createZone(payload)
      toast.success('Shipping zone created')
    }

    modal.show = false
    await load(pagination.value?.current_page || 1)
  } catch (err) {
    toast.error(err?.response?.data?.message || 'Failed to save zone')
  } finally {
    modal.loading = false
  }
}

async function doDelete() {
  if (!deleteTarget.value) return
  deleting.value = true
  try {
    await shippingApi.deleteZone(deleteTarget.value.uuid)
    toast.success('Shipping zone deleted')
    deleteTarget.value = null
    await load(pagination.value?.current_page || 1)
  } catch (err) {
    toast.error(err?.response?.data?.message || 'Failed to delete zone')
  } finally {
    deleting.value = false
  }
}

onMounted(() => load(1))
</script>
