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
                {{ selectedIds.length }} {{ selectedIds.length === 1 ? 'page' : 'pages' }} selected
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
            :items="pages"
            :columns="columns"
            :loading="loading"
            searchable
            search-placeholder="Search page title..."
            empty-icon="📄"
            empty-text="No CMS pages yet"
            @search="q => { search = q; load() }"
        >
            <template #filters>
                <label
                    v-if="pages.length > 0"
                    class="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-gray-200 bg-white text-xs font-medium cursor-pointer select-none hover:bg-gray-50 transition-colors"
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
                    <span>{{ allSelected ? 'Deselect All' : `Select All (${pages.length})` }}</span>
                </label>
            </template>

            <template #actions>
                <button type="button" @click="openForm()" class="btn-primary">
                    New Page
                </button>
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
                        <div class="min-w-0">
                            <p class="font-semibold text-sm truncate" style="color:var(--text-primary)">{{ item.title }}</p>
                            <p class="text-xs truncate" style="color:var(--text-muted)">/{{ item.slug }}</p>
                        </div>
                    </div>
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
                    <ToggleSwitch
                        :model-value="!!item.is_published"
                        size="sm"
                        :disabled="!!togglingIds[itemKey(item)]"
                        :label="item.is_published ? 'Active' : 'Inactive'"
                        @update:modelValue="val => togglePageStatus(item, val)"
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
            <div v-if="showForm" class="fixed inset-0 z-50 flex items-center justify-center p-4">
                <div class="absolute inset-0 bg-black/50 backdrop-blur-sm" @click="showForm = false" />
                <div
                    class="relative bg-white rounded-2xl p-6 w-full max-w-3xl animate-in max-h-[90vh] overflow-y-auto"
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
                            <div class="flex items-center justify-between mb-1.5">
                                <label class="label mb-0">Content</label>
                                <div class="inline-flex rounded-lg border border-gray-200 bg-gray-50 p-0.5 text-xs">
                                    <button
                                        type="button"
                                        @click="editorMode = 'visual'"
                                        class="px-2.5 py-1 rounded-md font-medium transition-colors"
                                        :style="editorMode === 'visual' ? { backgroundColor: 'var(--color-primary)', color: '#fff' } : { color: 'var(--text-secondary)' }"
                                    >
                                        Visual
                                    </button>
                                    <button
                                        type="button"
                                        @click="editorMode = 'code'"
                                        class="px-2.5 py-1 rounded-md font-medium transition-colors"
                                        :style="editorMode === 'code' ? { backgroundColor: 'var(--color-primary)', color: '#fff' } : { color: 'var(--text-secondary)' }"
                                    >
                                        HTML Code
                                    </button>
                                </div>
                            </div>
                            <div v-if="editorMode === 'visual'" class="quill-wrapper">
                                <QuillEditor
                                    :key="`quill-${editorKey}`"
                                    v-model:content="form.content"
                                    content-type="html"
                                    :options="quillOptions"
                                    theme="snow"
                                    placeholder="Write formatted page content..."
                                />
                            </div>
                            <textarea
                                v-else
                                v-model="form.content"
                                rows="11"
                                class="input font-mono text-xs leading-relaxed"
                                placeholder="<h2>About Us</h2><p>Write raw HTML content...</p>"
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
                            :label="form.is_published ? 'Active' : 'Inactive'"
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
import { ref, reactive, onMounted, computed } from 'vue'
import { useToast } from 'vue-toastification'
import DataTable from '@ecom/ui/components/DataTable.vue'
import SelectBox from '@ecom/ui/components/SelectBox.vue'
import ConfirmModal from '@ecom/ui/components/ConfirmModal.vue'
import BreadcrumbHeader from '@ecom/ui/components/BreadcrumbHeader.vue'
import ToggleSwitch from '@ecom/ui/components/ToggleSwitch.vue'
import { cmsApi } from '@/api'
import Tooltip from '@ecom/ui/components/Tooltip.vue'
import { PencilIcon, TrashIcon, DocumentTextIcon } from '@heroicons/vue/24/outline'
import { QuillEditor } from '@vueup/vue-quill'
import '@vueup/vue-quill/dist/vue-quill.snow.css'

const toast = useToast()
const pages = ref([])
const loading = ref(true)
const showForm = ref(false)
const saving = ref(false)
const editing = ref(null)
const deleteTarget = ref(null)
const deleting = ref(false)
const editorMode = ref('visual')
const editorKey = ref(0)
const search = ref('')
const selectedIds = ref([])
const bulkUpdating = ref(false)
const togglingIds = reactive({})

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
    { key: 'status', label: 'Status', class: 'w-32' },
    { key: 'actions', label: 'Action', class: 'w-24 text-right' }
]

function itemKey(item) {
    return item.uuid || item.id
}

const allSelected = computed(() =>
    pages.value.length > 0 && selectedIds.value.length === pages.value.length
)

const partiallySelected = computed(() =>
    selectedIds.value.length > 0 && selectedIds.value.length < pages.value.length
)

function toggleSelectAll() {
    if (allSelected.value) {
        selectedIds.value = []
    } else {
        selectedIds.value = pages.value.map(itemKey)
    }
}

async function load() {
    loading.value = true
    try {
        const params = {}
        if (search.value.trim()) params.search = search.value.trim()
        const r = await cmsApi.list(params)
        pages.value = r.data.data || []
        const validKeys = new Set(pages.value.map(itemKey))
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
    editorMode.value = 'visual'
    editorKey.value += 1
    showForm.value = true
}

const quillOptions = {
    modules: {
        toolbar: [
            [{ header: [1, 2, 3, false] }],
            ['bold', 'italic', 'underline', 'strike'],
            [{ color: [] }, { background: [] }],
            [{ list: 'ordered' }, { list: 'bullet' }],
            [{ indent: '-1' }, { indent: '+1' }],
            [{ align: [] }],
            ['link', 'image'],
            ['blockquote', 'code-block'],
            ['clean']
        ]
    }
}

async function save() {
    saving.value = true
    try {
        const cleanContent = form.content === '<p><br></p>' ? '' : form.content
        const payload = {
            title: form.title,
            slug: form.slug || undefined,
            excerpt: form.excerpt || undefined,
            content: cleanContent,
            meta_title: form.meta_title || undefined,
            meta_description: form.meta_description || undefined,
            template: form.template,
            order: form.order ?? 0,
            is_published: !!form.is_published
        }
        if (editing.value) {
            await cmsApi.update(itemKey(editing.value), payload)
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

async function togglePageStatus(item, nextValue) {
    const key = itemKey(item)
    if (!!item.is_published === nextValue || togglingIds[key]) return
    togglingIds[key] = true
    try {
        const r = await cmsApi.toggle(key)
        item.is_published = r.data?.data?.is_published ?? nextValue
        toast.success(item.is_published ? 'Page activated.' : 'Page deactivated.')
    } catch (e) {
        toast.error(e.response?.data?.message || 'Failed to update page status.')
    } finally {
        delete togglingIds[key]
    }
}

async function runBulkStatus(isPublished) {
    if (!selectedIds.value.length || bulkUpdating.value) return
    bulkUpdating.value = true
    try {
        const r = await cmsApi.bulkStatus({
            ids: selectedIds.value,
            is_published: isPublished
        })
        const updatedSet = new Set(selectedIds.value)
        pages.value.forEach((p) => {
            if (updatedSet.has(itemKey(p))) p.is_published = isPublished
        })
        toast.success(r.data?.message || (isPublished ? 'Selected pages activated.' : 'Selected pages deactivated.'))
        selectedIds.value = []
    } catch (e) {
        toast.error(e.response?.data?.message || 'Failed to update selected pages.')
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
        await cmsApi.destroy(itemKey(deleteTarget.value))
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
})
</script>

<style scoped>
.quill-wrapper :deep(.ql-toolbar) {
    border-radius: 0.75rem 0.75rem 0 0;
    border-color: #e5e7eb;
    background: #f9fafb;
}

.quill-wrapper :deep(.ql-container) {
    border-radius: 0 0 0.75rem 0.75rem;
    border-color: #e5e7eb;
    min-height: 220px;
}

.quill-wrapper :deep(.ql-editor) {
    min-height: 220px;
    font-size: 14px;
    color: var(--text-primary, #111827);
}

.quill-wrapper :deep(.ql-editor.ql-blank::before) {
    color: #9ca3af;
    font-style: normal;
}

.quill-wrapper :deep(.ql-container:focus-within) {
    border-color: var(--color-primary, #2E7D32);
    box-shadow: 0 0 0 3px color-mix(in srgb, var(--color-primary, #2E7D32) 14%, transparent);
}
</style>
