<template>
    <div class="space-y-4">
        <BreadcrumbHeader :items="breadcrumbItems" />

        <!-- Bulk Action Banner -->
        <div
            v-if="selectedIds.length > 0"
            class="card px-4 py-3 flex flex-wrap items-center justify-between gap-3"
            style="background-color:var(--color-primary-pale); border-color:color-mix(in srgb, var(--color-primary) 30%, transparent)"
        >
            <span class="text-xs font-semibold" style="color:var(--color-primary-dark, var(--color-primary))">
                {{ selectedIds.length }} {{ selectedIds.length === 1 ? 'banner' : 'banners' }} selected
            </span>
            <div class="flex flex-wrap items-center gap-2">
                <button
                    type="button"
                    :disabled="bulkUpdating"
                    @click="runBulkStatus(true)"
                    class="btn-primary text-xs px-3 py-1.5"
                >
                    {{ bulkUpdating ? 'Updating...' : 'Activate Selected' }}
                </button>
                <button
                    type="button"
                    :disabled="bulkUpdating"
                    @click="runBulkStatus(false)"
                    class="px-3 py-1.5 rounded-lg border bg-white text-xs font-medium transition-colors hover:bg-gray-50 disabled:opacity-50"
                    style="border-color:color-mix(in srgb, var(--color-primary) 35%, transparent); color:var(--color-primary-dark, var(--color-primary))"
                >
                    Deactivate Selected
                </button>
                <button
                    type="button"
                    @click="selectedIds = []"
                    class="px-3 py-1.5 rounded-lg border border-gray-300 bg-white text-gray-600 text-xs font-medium hover:bg-gray-50 transition-colors"
                >
                    Clear Selection
                </button>
            </div>
        </div>

        <DataTable
            class="banners-table"
            :items="banners"
            :columns="columns"
            :loading="loading"
            searchable
            search-placeholder="Search title, subtitle or position..."
            empty-icon="🖼️"
            empty-text="No banners yet"
            @search="q => { search = q; load() }"
        >
            <template #filters>
                <label
                    v-if="banners.length > 0"
                    class="banner-select-all inline-flex items-center gap-2 px-3 rounded-lg border border-gray-200 bg-white text-xs font-medium cursor-pointer select-none hover:bg-gray-50 transition-colors"
                    style="color:var(--text-secondary)"
                >
                    <input
                        type="checkbox"
                        :checked="allSelected"
                        :indeterminate.prop="partiallySelected"
                        @change="toggleSelectAll"
                        class="w-4 h-4 rounded cursor-pointer"
                        style="accent-color: var(--color-primary)"
                    />
                    <span>{{ allSelected ? 'Deselect All' : `Select All (${banners.length})` }}</span>
                </label>
            </template>

            <template #actions>
                <div class="flex flex-wrap items-center gap-2.5">
                    <div class="w-56 select-box-wrapper">
                        <SelectBox
                            v-model="filterPosition"
                            :options="filterPositionOptions"
                            placeholder="All Positions"
                            fullWidth
                            @update:modelValue="load"
                        />
                    </div>
                    <button type="button" @click="openForm()" class="btn-primary">
                        Add Banner
                    </button>
                </div>
            </template>

            <template #default="{ item }">
                <td class="table-cell">
                    <div class="flex items-center gap-3">
                        <input
                            type="checkbox"
                            :value="itemKey(item)"
                            v-model="selectedIds"
                            class="w-4 h-4 rounded shrink-0 cursor-pointer"
                            style="accent-color: var(--color-primary)"
                        />
                        <img
                            v-if="item.image_url"
                            :src="item.image_url"
                            class="w-16 h-10 object-cover rounded-lg shrink-0"
                            style="background-color:var(--border-light)"
                        />
                        <div
                            v-else
                            class="w-16 h-10 rounded-lg shrink-0 flex items-center justify-center"
                            style="background-color:var(--border-light);color:var(--text-muted)"
                        >
                            🖼️
                        </div>
                        <div class="min-w-0">
                            <div class="flex items-center gap-2">
                                <p class="font-semibold text-sm truncate" style="color:var(--text-primary)">{{ item.title }}</p>
                                <span
                                    v-if="item.badge"
                                    class="px-1.5 py-0.5 rounded text-[10px] font-semibold"
                                    style="background-color: var(--color-primary-pale); color: var(--color-primary)"
                                >
                                    {{ item.badge }}
                                </span>
                            </div>
                            <p v-if="item.subtitle" class="text-xs line-clamp-1" style="color:var(--text-muted)">{{ item.subtitle }}</p>
                            <p v-if="item.link" class="text-[11px] truncate" style="color:var(--text-muted)">{{ item.link }}</p>
                        </div>
                    </div>
                </td>
                <td class="table-cell">
                    <span
                        class="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium whitespace-nowrap"
                        style="background-color: var(--color-primary-pale); color: var(--color-primary)"
                    >
                        {{ formatPositionLabel(item.position) }}
                    </span>
                </td>
                <td class="table-cell text-sm" style="color:var(--text-secondary)">{{ item.sort_order }}</td>
                <td class="table-cell">
                    <ToggleSwitch
                        :model-value="!!item.is_active"
                        size="sm"
                        :disabled="!!togglingIds[itemKey(item)]"
                        :label="item.is_active ? 'Active' : 'Inactive'"
                        @update:modelValue="val => toggleBannerActive(item, val)"
                    />
                </td>
                <td class="table-cell text-right">
                    <div class="flex items-center justify-end gap-1 whitespace-nowrap">
                        <Tooltip text="Edit">
                            <button
                                type="button"
                                @click="openForm(item)"
                                class="p-1.5 rounded-lg border border-gray-300 transition-all hover:bg-gray-50"
                                style="color: var(--color-primary)"
                            >
                                <PencilIcon class="w-4 h-4" />
                            </button>
                        </Tooltip>
                        <Tooltip text="Delete">
                            <button
                                type="button"
                                @click="confirmDelete(item)"
                                class="p-1.5 rounded-lg border border-gray-300 hover:border-red-400 text-red-500 hover:text-red-600 transition-all"
                            >
                                <TrashIcon class="w-4 h-4" />
                            </button>
                        </Tooltip>
                    </div>
                </td>
            </template>
        </DataTable>

        <Teleport to="body">
            <div v-if="showForm" class="fixed inset-0 z-50 overflow-y-auto">
                <div class="fixed inset-0 bg-black/50 backdrop-blur-sm" @click="showForm = false" />
                <div class="flex min-h-full items-center justify-center p-4 py-10">
                    <div
                        class="relative bg-white rounded-2xl p-6 w-full max-w-2xl animate-in"
                        style="box-shadow:0 20px 60px rgba(0,0,0,0.15)"
                    >
                        <h2 class="font-bold text-lg mb-5" style="color:var(--text-primary)">
                            {{ editing ? 'Edit' : 'Add' }} Banner
                        </h2>
                        <form @submit.prevent="save" class="space-y-4">
                            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                    <label class="label">Title *</label>
                                    <input v-model="form.title" required class="input" placeholder="Precision 4K Aerial Drones" />
                                </div>
                                <div>
                                    <label class="label">Subtitle</label>
                                    <input v-model="form.subtitle" class="input" placeholder="Short tagline or promo text" />
                                </div>
                            </div>

                            <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                <div class="select-box-wrapper sm:col-span-2">
                                    <label class="label">Position *</label>
                                    <SelectBox
                                        v-model="form.position"
                                        :options="positionOptions"
                                        placeholder="Select position"
                                        fullWidth
                                    />
                                </div>
                                <div>
                                    <label class="label">Sort Order</label>
                                    <input v-model.number="form.sort_order" type="number" min="0" class="input" />
                                </div>
                            </div>

                            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                    <label class="label">Badge Text (optional)</label>
                                    <input v-model="form.badge" class="input" placeholder="e.g. Exclusive Deal" />
                                </div>
                                <div>
                                    <label class="label">Price / Promo Note (optional)</label>
                                    <input v-model="form.price_note" class="input" placeholder="e.g. Starting at $275.00" />
                                </div>
                            </div>

                            <div class="grid grid-cols-10 gap-3">
                                <div class="col-span-7">
                                    <label class="label">Link URL</label>
                                    <input v-model="form.link" class="input" placeholder="/shop?category=... or https://..." />
                                </div>
                                <div class="col-span-3">
                                    <label class="label">Button Text</label>
                                    <input v-model="form.button_text" class="input" placeholder="Shop Now" />
                                </div>
                            </div>

                            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <ImagePicker
                                    v-model="imageFile"
                                    :label="editing ? 'Desktop Image (leave empty to keep)' : 'Desktop Image *'"
                                    :preview-url="editing?.image_url || ''"
                                    hint="Recommended based on slot (e.g. 1200×450 for Hero)"
                                />
                                <ImagePicker
                                    v-model="mobileImageFile"
                                    label="Mobile Image (optional)"
                                    :preview-url="editing?.mobile_image_url || ''"
                                    hint="Optional responsive image for small screens"
                                />
                            </div>

                            <div class="grid grid-cols-2 gap-3">
                                <div class="date-picker-wrapper">
                                    <label class="label">Starts At</label>
                                    <DatePicker v-model="form.starts_at" placeholder="Start date" />
                                </div>
                                <div class="date-picker-wrapper">
                                    <label class="label">Ends At</label>
                                    <DatePicker v-model="form.ends_at" placeholder="End date" />
                                </div>
                            </div>

                            <ToggleSwitch v-model="form.is_active" :label="form.is_active ? 'Active' : 'Inactive'" />

                            <div class="flex gap-3 pt-2">
                                <button type="submit" :disabled="saving" class="btn-primary flex-1 justify-center">
                                    {{ saving ? 'Saving...' : 'Save Banner' }}
                                </button>
                                <button
                                    type="button"
                                    @click="showForm = false"
                                    class="px-5 py-2.5 rounded-xl border border-gray-300 text-gray-600 text-sm font-medium hover:bg-gray-50 transition-colors"
                                >
                                    Cancel
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        </Teleport>

        <ConfirmModal
            :show="!!deleteTarget"
            title="Delete Banner"
            :message="`Delete '${deleteTarget?.title}'?`"
            :loading="deleting"
            @confirm="doDelete"
            @cancel="deleteTarget = null"
        />
    </div>
</template>

<script setup>
import { ref, reactive, onMounted, computed } from 'vue'
import { useToast } from 'vue-toastification'
import DataTable from '@ecom/ui/components/DataTable.vue'
import ConfirmModal from '@ecom/ui/components/ConfirmModal.vue'
import BreadcrumbHeader from '@ecom/ui/components/BreadcrumbHeader.vue'
import { bannerApi } from '@/api'
import Tooltip from '@ecom/ui/components/Tooltip.vue'
import { PencilIcon, TrashIcon, PhotoIcon } from '@heroicons/vue/24/outline'
import SelectBox from '@ecom/ui/components/SelectBox.vue'
import DatePicker from '@ecom/ui/components/DatePicker.vue'
import ToggleSwitch from '@ecom/ui/components/ToggleSwitch.vue'
import ImagePicker from '@ecom/ui/components/ImagePicker.vue'

const toast = useToast()
const banners = ref([])
const loading = ref(true)
const showForm = ref(false)
const saving = ref(false)
const editing = ref(null)
const deleteTarget = ref(null)
const deleting = ref(false)
const imageFile = ref(null)
const mobileImageFile = ref(null)
const filterPosition = ref('')
const search = ref('')
const selectedIds = ref([])
const bulkUpdating = ref(false)
const togglingIds = reactive({})

const form = reactive({
    title: '',
    subtitle: '',
    badge: '',
    price_note: '',
    position: 'hero_slider',
    link: '',
    button_text: '',
    sort_order: 0,
    starts_at: '',
    ends_at: '',
    is_active: true
})

const breadcrumbItems = computed(() => [
    { label: 'Banners & Sliders', icon: PhotoIcon }
])

const positionOptions = [
    { value: 'hero_slider', label: 'Hero Slider (Home Carousel)' },
    { value: 'home_top_left', label: 'Home Top Grid: Left Banner' },
    { value: 'home_top_mid_1', label: 'Home Top Grid: Center Top' },
    { value: 'home_top_mid_2', label: 'Home Top Grid: Center Bottom' },
    { value: 'home_top_right', label: 'Home Top Grid: Right Banner' },
    { value: 'homepage_top', label: 'Homepage Top (General)' },
    { value: 'homepage_middle', label: 'Homepage Middle Wide Banner' },
    { value: 'home_mid_left', label: 'Homepage Split: Left Banner' },
    { value: 'home_mid_right', label: 'Homepage Split: Right Banner' },
    { value: 'homepage_bottom', label: 'Homepage Bottom' },
    { value: 'shop_top', label: 'Shop Page Top Banner' },
    { value: 'shop_sidebar', label: 'Shop Sidebar Promo Banner' },
    { value: 'category_banner', label: 'Category Banner (Fallback)' },
    { value: 'vendor_banner', label: 'Vendor Banner (Fallback)' },
    { value: 'promotional', label: 'General Promotional' }
]

const filterPositionOptions = [
    { value: '', label: 'All Positions' },
    ...positionOptions
]

const positionLabelMap = Object.fromEntries(positionOptions.map((p) => [p.value, p.label]))

function itemKey(item) {
    return item.uuid || item.id
}

function formatPositionLabel(pos) {
    return positionLabelMap[pos] || (pos ? pos.replace(/_/g, ' ') : '')
}

const columns = [
    { key: 'image', label: 'Banner' },
    { key: 'position', label: 'Position', class: 'w-52' },
    { key: 'sort', label: 'Order', class: 'w-16' },
    { key: 'status', label: 'Status', class: 'w-32' },
    { key: 'actions', label: 'Action', class: 'w-24 text-right' }
]

const allSelected = computed(() =>
    banners.value.length > 0 && selectedIds.value.length === banners.value.length
)

const partiallySelected = computed(() =>
    selectedIds.value.length > 0 && selectedIds.value.length < banners.value.length
)

function toggleSelectAll() {
    if (allSelected.value) {
        selectedIds.value = []
    } else {
        selectedIds.value = banners.value.map(itemKey)
    }
}

async function load() {
    loading.value = true
    try {
        const params = {}
        if (filterPosition.value) params.position = filterPosition.value
        if (search.value.trim()) params.search = search.value.trim()
        const r = await bannerApi.list(params)
        banners.value = r.data.data || []
        const validKeys = new Set(banners.value.map(itemKey))
        selectedIds.value = selectedIds.value.filter((k) => validKeys.has(k))
    } finally {
        loading.value = false
    }
}

function openForm(item = null) {
    editing.value = item
    if (item) {
        Object.assign(form, {
            title: item.title,
            subtitle: item.subtitle || '',
            badge: item.badge || '',
            price_note: item.price_note || '',
            position: item.position,
            link: item.link || '',
            button_text: item.button_text || '',
            sort_order: item.sort_order ?? 0,
            starts_at: item.starts_at?.slice(0, 16) || '',
            ends_at: item.ends_at?.slice(0, 16) || '',
            is_active: !!item.is_active
        })
    } else {
        Object.assign(form, {
            title: '',
            subtitle: '',
            badge: '',
            price_note: '',
            position: filterPosition.value || 'hero_slider',
            link: '',
            button_text: '',
            sort_order: 0,
            starts_at: '',
            ends_at: '',
            is_active: true
        })
    }
    imageFile.value = null
    mobileImageFile.value = null
    showForm.value = true
}

async function save() {
    if (!editing.value && !imageFile.value) {
        toast.error('Please select a desktop banner image.')
        return
    }
    saving.value = true
    try {
        const fd = new FormData()
        Object.entries(form).forEach(([k, v]) => {
            if (v !== null && v !== undefined) {
                if (k === 'is_active') {
                    fd.append(k, v ? '1' : '0')
                } else {
                    fd.append(k, v)
                }
            }
        })

        if (imageFile.value) fd.append('image', imageFile.value)
        if (mobileImageFile.value) fd.append('mobile_image', mobileImageFile.value)

        if (editing.value) {
            await bannerApi.update(itemKey(editing.value), fd)
        } else {
            await bannerApi.store(fd)
        }
        toast.success('Banner saved.')
        showForm.value = false
        await load()
    } catch (e) {
        toast.error(e.response?.data?.message || 'Failed to save banner.')
    } finally {
        saving.value = false
    }
}

async function toggleBannerActive(item, nextValue) {
    const key = itemKey(item)
    if (!!item.is_active === nextValue || togglingIds[key]) return
    togglingIds[key] = true
    try {
        const r = await bannerApi.toggle(key)
        item.is_active = r.data?.data?.is_active ?? nextValue
        toast.success(item.is_active ? 'Banner activated.' : 'Banner deactivated.')
    } catch (e) {
        toast.error(e.response?.data?.message || 'Failed to update status.')
    } finally {
        delete togglingIds[key]
    }
}

async function runBulkStatus(isActive) {
    if (!selectedIds.value.length || bulkUpdating.value) return
    bulkUpdating.value = true
    try {
        const r = await bannerApi.bulkStatus({
            ids: selectedIds.value,
            is_active: isActive
        })
        const updatedSet = new Set(selectedIds.value)
        banners.value.forEach((b) => {
            if (updatedSet.has(itemKey(b))) b.is_active = isActive
        })
        toast.success(r.data?.message || (isActive ? 'Selected banners activated.' : 'Selected banners deactivated.'))
        selectedIds.value = []
    } catch (e) {
        toast.error(e.response?.data?.message || 'Failed to update selected banners.')
    } finally {
        bulkUpdating.value = false
    }
}

function confirmDelete(item) {
    deleteTarget.value = item
}

async function doDelete() {
    deleting.value = true
    try {
        await bannerApi.destroy(itemKey(deleteTarget.value))
        toast.success('Banner deleted.')
        deleteTarget.value = null
        await load()
    } catch (e) {
        toast.error(e.response?.data?.message || 'Failed to delete banner.')
    } finally {
        deleting.value = false
    }
}

onMounted(() => {
    load()
})
</script>

<style scoped>
.select-box-wrapper :deep(.sb-trigger),
.date-picker-wrapper :deep(.dp-input) {
    min-height: 42px;
    padding-top: 0.625rem;
    padding-bottom: 0.625rem;
    font-size: 0.875rem;
}

.banners-table :deep(.input),
.banners-table :deep(.sb-trigger),
.banners-table :deep(.btn-primary),
.banner-select-all {
    box-sizing: border-box;
    height: 36px;
    min-height: 36px;
}

.banners-table :deep(.input),
.banners-table :deep(.sb-trigger) {
    padding-top: 0.375rem;
    padding-bottom: 0.375rem;
}

.banners-table :deep(.btn-primary) {
    padding-top: 0;
    padding-bottom: 0;
}

.date-picker-wrapper :deep(.dp-single-text) {
    font-size: 0.875rem;
}

.date-picker-wrapper :deep(.dp-root) {
    width: 100%;
}
</style>
