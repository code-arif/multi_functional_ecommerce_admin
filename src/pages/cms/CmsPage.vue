<template>
    <div>
        <BreadcrumbHeader :items="breadcrumbItems" />
        <DataTable :items="pages" :columns="columns" :loading="loading" empty-icon="📄" empty-text="No CMS pages yet">
            <template #actions>
                <button @click="openForm()" class="btn-primary">
                    New Page
                </button>
            </template>
            <template #default="{ item }">
                <td class="table-cell">
                    <p class="font-semibold text-sm" style="color:var(--text-primary)">{{ item.title }}</p>
                    <p class="text-xs" style="color:var(--text-muted)">/{{ item.slug }}</p>
                </td>
                <td class="table-cell">
                    <span
                        class="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium capitalize"
                        style="background-color: var(--color-primary-pale); color: var(--color-primary)"
                    >
                        {{ item.template || 'default' }}
                    </span>
                </td>
                <td class="table-cell text-sm" style="color:var(--text-secondary)">{{ item.order ?? 0 }}</td>
                <td class="table-cell">
                    <div class="relative">
                        <button
                            @click="toggleDropdown(item.uuid || item.id)"
                            class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-colors"
                            :class="statusBtnClass(item.is_published)"
                        >
                            {{ item.is_published ? 'Published' : 'Draft' }}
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
                                :class="item.is_published === opt.value ? 'bg-gray-50 font-medium' : 'hover:bg-gray-50'"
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
            <div v-if="showForm" class="fixed inset-0 z-50 flex items-center justify-center p-4">
                <div class="absolute inset-0 bg-black/50 backdrop-blur-sm" @click="showForm = false" />
                <div
                    class="relative bg-white rounded-2xl p-6 w-full max-w-2xl animate-in max-h-[90vh] overflow-y-auto"
                    style="box-shadow:0 20px 60px rgba(0,0,0,0.15)"
                >
                    <h2 class="font-bold text-lg mb-5" style="color:var(--text-primary)">
                        {{ editing ? 'Edit' : 'New' }} Page
                    </h2>
                    <form @submit.prevent="save" class="space-y-4">
                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                                <label class="label">Page Title *</label>
                                <input v-model="form.title" required class="input" placeholder="About Us" />
                            </div>
                            <div>
                                <label class="label">Slug (optional)</label>
                                <input v-model="form.slug" class="input" placeholder="about-us" />
                            </div>
                        </div>

                        <div>
                            <label class="label">Excerpt</label>
                            <input v-model="form.excerpt" class="input" placeholder="Brief summary for listings and SEO" />
                        </div>

                        <div>
                            <label class="label">Content</label>
                            <textarea
                                v-model="form.content"
                                rows="8"
                                class="input font-mono text-sm"
                                placeholder="HTML or plain text content..."
                            />
                        </div>

                        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <div class="select-box-wrapper">
                                <label class="label">Template</label>
                                <SelectBox v-model="form.template" :options="templateOptions" placeholder="Select template" fullWidth />
                            </div>
                            <div>
                                <label class="label">Sort Order</label>
                                <input v-model.number="form.order" type="number" min="0" class="input" />
                            </div>
                            <div>
                                <label class="label">Meta Title</label>
                                <input v-model="form.meta_title" class="input" />
                            </div>
                        </div>

                        <div>
                            <label class="label">Meta Description</label>
                            <textarea v-model="form.meta_description" rows="2" class="input" />
                        </div>

                        <ToggleSwitch
                            v-model="form.is_published"
                            :label="form.is_published ? 'Published' : 'Draft'"
                        />

                        <div class="flex gap-3 pt-2">
                            <button type="submit" :disabled="saving" class="btn-primary flex-1 justify-center">
                                {{ saving ? 'Saving...' : 'Save Page' }}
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
        </Teleport>

        <ConfirmModal
            :show="!!deleteTarget"
            title="Delete Page"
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
import SelectBox from '@ecom/ui/components/SelectBox.vue'
import ConfirmModal from '@ecom/ui/components/ConfirmModal.vue'
import BreadcrumbHeader from '@ecom/ui/components/BreadcrumbHeader.vue'
import ToggleSwitch from '@ecom/ui/components/ToggleSwitch.vue'
import { cmsApi } from '@/api'
import Tooltip from '@ecom/ui/components/Tooltip.vue'
import { PencilIcon, TrashIcon, DocumentTextIcon, ChevronDownIcon } from '@heroicons/vue/24/outline'

const toast = useToast()
const pages = ref([])
const loading = ref(true)
const showForm = ref(false)
const saving = ref(false)
const editing = ref(null)
const deleteTarget = ref(null)
const deleting = ref(false)
const openDropdownId = ref(null)

const form = reactive({
    title: '',
    slug: '',
    excerpt: '',
    content: '',
    meta_title: '',
    meta_description: '',
    template: 'default',
    order: 0,
    is_published: true
})

const breadcrumbItems = computed(() => [
    { label: 'CMS Pages', icon: DocumentTextIcon }
])

const statusOptions = [
    { value: true, label: 'Published' },
    { value: false, label: 'Draft' }
]

const templateOptions = [
    { value: 'default', label: 'Default' },
    { value: 'full-width', label: 'Full Width' },
    { value: 'landing', label: 'Landing Page' },
    { value: 'legal', label: 'Legal / Policy' }
]

const columns = [
    { key: 'title', label: 'Page' },
    { key: 'template', label: 'Template', class: 'w-32' },
    { key: 'order', label: 'Order', class: 'w-20' },
    { key: 'status', label: 'Status', class: 'w-28' },
    { key: 'actions', label: 'Action', class: 'w-24 text-right' }
]

async function load() {
    loading.value = true
    try {
        const r = await cmsApi.list()
        pages.value = r.data.data || []
    } finally {
        loading.value = false
    }
}

function openForm(item = null) {
    editing.value = item
    if (item) {
        Object.assign(form, {
            title: item.title,
            slug: item.slug || '',
            excerpt: item.excerpt || '',
            content: item.content || '',
            meta_title: item.meta_title || '',
            meta_description: item.meta_description || '',
            template: item.template || 'default',
            order: item.order ?? 0,
            is_published: !!item.is_published
        })
    } else {
        Object.assign(form, {
            title: '',
            slug: '',
            excerpt: '',
            content: '',
            meta_title: '',
            meta_description: '',
            template: 'default',
            order: 0,
            is_published: true
        })
    }
    showForm.value = true
}

async function save() {
    saving.value = true
    try {
        const payload = {
            title: form.title,
            slug: form.slug || undefined,
            excerpt: form.excerpt || undefined,
            content: form.content,
            meta_title: form.meta_title || undefined,
            meta_description: form.meta_description || undefined,
            template: form.template,
            order: form.order ?? 0,
            is_published: !!form.is_published
        }
        if (editing.value) {
            await cmsApi.update(editing.value.uuid || editing.value.id, payload)
        } else {
            await cmsApi.store(payload)
        }
        toast.success('Page saved.')
        showForm.value = false
        await load()
    } catch (e) {
        toast.error(e.response?.data?.message || 'Failed to save page.')
    } finally {
        saving.value = false
    }
}

function toggleDropdown(id) {
    openDropdownId.value = openDropdownId.value === id ? null : id
}

async function updateStatus(item, status) {
    openDropdownId.value = null
    if (!!item.is_published === status) return
    try {
        const r = await cmsApi.toggle(item.uuid || item.id)
        item.is_published = r.data?.data?.is_published ?? status
        toast.success(item.is_published ? 'Page published.' : 'Page set to draft.')
    } catch (e) {
        toast.error(e.response?.data?.message || 'Failed to update page status.')
    }
}

function statusBtnClass(isPublished) {
    return isPublished
        ? 'text-green-700 bg-green-50 hover:bg-green-100'
        : 'text-gray-600 bg-gray-100 hover:bg-gray-200'
}

function statusDotClass(isPublished) {
    return isPublished ? 'bg-green-500' : 'bg-gray-400'
}

function onDocumentClick(e) {
    if (openDropdownId.value !== null) {
        const dropdown = e.target.closest('.relative')
        if (!dropdown) openDropdownId.value = null
    }
}

function confirmDelete(item) {
    deleteTarget.value = item
}

async function doDelete() {
    deleting.value = true
    try {
        await cmsApi.destroy(deleteTarget.value.uuid || deleteTarget.value.id)
        toast.success('Page deleted.')
        deleteTarget.value = null
        await load()
    } catch (e) {
        toast.error(e.response?.data?.message || 'Failed to delete page.')
    } finally {
        deleting.value = false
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
