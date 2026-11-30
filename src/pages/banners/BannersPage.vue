<template>
    <div>
        <BreadcrumbHeader :items="breadcrumbItems" />
        <DataTable :items="banners" :columns="columns" :loading="loading" empty-icon="🖼️" empty-text="No banners yet">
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
                    <button @click="openForm()" class="btn-primary">
                        Add Banner
                    </button>
                </div>
            </template>
            <template #default="{ item }">
                <td class="table-cell">
                    <div class="flex items-center gap-3">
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
                    <div class="relative">
                        <button
                            @click="toggleDropdown(item.uuid || item.id)"
                            class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-colors"
                            :class="statusBtnClass(item.is_active)"
                        >
                            {{ item.is_active ? 'Active' : 'Inactive' }}
                            <ChevronDownIcon class="w-3.5 h-3.5" />
                        </button>
                        <div
                            v-if="openDropdownId === (item.uuid || item.id)"
                            class="absolute left-0 top-full mt-1 z-50 w-36 bg-white rounded-xl border border-gray-200 shadow-lg py-1 animate-in"
                        >
                            <button
                                v-for="opt in statusOptions"
                                :key="String(opt.value)"
                                @click="updateStatus(item, opt.value)"
                                class="flex items-center gap-2 w-full px-3 py-2 text-sm text-left transition-colors"
                                :class="item.is_active === opt.value ? 'bg-gray-50 font-medium' : 'hover:bg-gray-50'"
                            >
                                <span class="w-2 h-2 rounded-full" :class="statusDotClass(opt.value)"></span>
                                {{ opt.label }}
                            </button>
                        </div>
                    </div>
                </td>
                <td class="table-cell text-right">
                    <div class="flex items-center justify-end gap-1 whitespace-nowrap">
                        <Tooltip text="Edit">
                            <button
                                @click="openForm(item)"
                                class="p-1.5 rounded-lg border border-gray-300 transition-all hover:bg-gray-50"
                                style="color: var(--color-primary)"
                            >
                                <PencilIcon class="w-4 h-4" />
                            </button>
                        </Tooltip>
                        <Tooltip text="Delete">
                            <button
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
import { ref, reactive, onMounted, onUnmounted, computed } from 'vue'
import { useToast } from 'vue-toastification'
import DataTable from '@ecom/ui/components/DataTable.vue'
import ConfirmModal from '@ecom/ui/components/ConfirmModal.vue'
import BreadcrumbHeader from '@ecom/ui/components/BreadcrumbHeader.vue'
import { bannerApi } from '@/api'
import Tooltip from '@ecom/ui/components/Tooltip.vue'
import { PencilIcon, TrashIcon, ChevronDownIcon, PhotoIcon } from '@heroicons/vue/24/outline'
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
const openDropdownId = ref(null)
const filterPosition = ref('')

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

function formatPositionLabel(pos) {
    return positionLabelMap[pos] || (pos ? pos.replace(/_/g, ' ') : '')
}

const statusOptions = [
    { value: true, label: 'Active' },
    { value: false, label: 'Inactive' }
]

const columns = [
    { key: 'image', label: 'Banner' },
    { key: 'position', label: 'Position', class: 'w-52' },
    { key: 'sort', label: 'Order', class: 'w-16' },
    { key: 'status', label: 'Status', class: 'w-28' },
    { key: 'actions', label: 'Action', class: 'w-24 text-right' }
]

async function load() {
    loading.value = true
    try {
        const params = {}
        if (filterPosition.value) params.position = filterPosition.value
        const r = await bannerApi.list(params)
        banners.value = r.data.data || []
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
            await bannerApi.update(editing.value.uuid || editing.value.id, fd)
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

function confirmDelete(item) {
    deleteTarget.value = item
}

async function doDelete() {
    deleting.value = true
    try {
        await bannerApi.destroy(deleteTarget.value.uuid || deleteTarget.value.id)
        toast.success('Banner deleted.')
        deleteTarget.value = null
        await load()
    } catch (e) {
        toast.error(e.response?.data?.message || 'Failed to delete banner.')
    } finally {
        deleting.value = false
    }
}

function toggleDropdown(id) {
    openDropdownId.value = openDropdownId.value === id ? null : id
}

async function updateStatus(item, status) {
    openDropdownId.value = null
    if (item.is_active === status) return
    try {
        const r = await bannerApi.toggle(item.uuid || item.id)
        item.is_active = r.data?.data?.is_active ?? status
        toast.success(item.is_active ? 'Banner activated.' : 'Banner deactivated.')
    } catch (e) {
        toast.error(e.response?.data?.message || 'Failed to update status.')
    }
}

function statusBtnClass(isActive) {
    return isActive
        ? 'text-green-700 bg-green-50 hover:bg-green-100'
        : 'text-gray-600 bg-gray-100 hover:bg-gray-200'
}

function statusDotClass(isActive) {
    return isActive ? 'bg-green-500' : 'bg-gray-400'
}

function onDocumentClick(e) {
    if (openDropdownId.value !== null) {
        const dropdown = e.target.closest('.relative')
        if (!dropdown) openDropdownId.value = null
    }
}

onMounted(() => {
    load()
    document.addEventListener('click', onDocumentClick)
})

onUnmounted(() => {
    document.removeEventListener('click', onDocumentClick)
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

.date-picker-wrapper :deep(.dp-single-text) {
    font-size: 0.875rem;
}

.date-picker-wrapper :deep(.dp-root) {
    width: 100%;
}
</style>
