<template>
  <div class="w-full">
    <BreadcrumbHeader :items="breadcrumbItems" />

    <form @submit.prevent="save" class="space-y-6">
      <div class="grid grid-cols-1 lg:grid-cols-3 gap-6 w-full">
        <!-- Left column: Main info -->
        <div class="lg:col-span-2 space-y-6">

          <!-- Basic Info -->
          <div class="card p-5">
            <h3 class="font-bold text-gray-900 mb-4">Basic Information</h3>
            <div class="space-y-4">
              <div>
                <label class="label">Product Name *</label>
                <input v-model="form.name" class="input" placeholder="Enter product name" />
                <p v-if="errors.name" class="text-red-500 text-xs mt-1">{{ errors.name[0] }}</p>
              </div>
              <div class="grid grid-cols-2 gap-4">
                <div>
                  <label class="label">Product Type *</label>
                  <SelectBox v-model="form.type" :options="typeOptions" full-width />
                  <p v-if="errors.type" class="text-red-500 text-xs mt-1">{{ errors.type[0] }}</p>
                </div>
                <div>
                  <label class="label">SKU</label>
                  <input v-model="form.sku" class="input" placeholder="e.g. PROD-001" />
                  <p v-if="errors.sku" class="text-red-500 text-xs mt-1">{{ errors.sku[0] }}</p>
                </div>
              </div>
              <div>
                <label class="label">Short Description</label>
                <textarea v-model="form.short_description" rows="2" class="input"
                  placeholder="Brief product summary..." />
                <p v-if="errors.short_description" class="text-red-500 text-xs mt-1">{{
                  errors.short_description[0]
                }}</p>
              </div>

              <!-- Full Description — Quill Rich Text Editor -->
              <div>
                <label class="label">Full Description</label>
                <div class="quill-wrapper" :class="{ 'quill-error': errors.description }">
                  <QuillEditor v-model:content="form.description" content-type="html" :options="quillOptions"
                    theme="snow" placeholder="Detailed product description..." />
                </div>
                <p v-if="errors.description" class="text-red-500 text-xs mt-1">{{ errors.description[0] }}</p>
              </div>
            </div>
          </div>

          <!-- Pricing (simple/affiliate) -->
          <div v-if="form.type !== 'variable'" class="card p-5">
            <h3 class="font-bold text-gray-900 mb-4">{{ form.type === 'affiliate' ? 'Display Price' : 'Pricing' }}</h3>
            <div class="grid grid-cols-2 md:grid-cols-3 gap-4">
              <div>
                <label class="label">{{ form.type === 'affiliate' ? 'Display Price' : 'Regular Price *' }}</label>
                <div class="relative">
                  <span class="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">৳</span>
                  <input v-model.number="form.price" type="number" min="0" step="0.01" class="input pl-7"
                    placeholder="0.00" />
                </div>
                <p v-if="errors.price" class="text-red-500 text-xs mt-1">{{ errors.price[0] }}</p>
              </div>
              <div v-if="form.type === 'simple'">
                <label class="label">Sale Price</label>
                <div class="relative">
                  <span class="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">৳</span>
                  <input v-model.number="form.sale_price" type="number" min="0" step="0.01" class="input pl-7"
                    placeholder="0.00" />
                </div>
                <p v-if="errors.sale_price" class="text-red-500 text-xs mt-1">{{ errors.sale_price[0] }}</p>
              </div>
              <div v-if="form.type === 'simple'">
                <label class="label">Cost Price</label>
                <div class="relative">
                  <span class="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">৳</span>
                  <input v-model.number="form.cost_price" type="number" min="0" step="0.01" class="input pl-7"
                    placeholder="0.00" />
                </div>
                <p v-if="errors.cost_price" class="text-red-500 text-xs mt-1">{{ errors.cost_price[0] }}</p>
              </div>
            </div>
            <!-- Affiliate link -->
            <div v-if="form.type === 'affiliate'" class="mt-4">
              <label class="label">Affiliate Link *</label>
              <input v-model="form.affiliate_link" class="input" placeholder="https://amazon.com/..." />
              <p v-if="errors.affiliate_link" class="text-red-500 text-xs mt-1">{{ errors.affiliate_link[0] }}</p>
              <div class="mt-3">
                <label class="label">Source Platform</label>
                <input v-model="form.source_platform" class="input" placeholder="Amazon, Daraz, etc." />
                <p v-if="errors.source_platform" class="text-red-500 text-xs mt-1">{{ errors.source_platform[0] }}</p>
              </div>
            </div>
          </div>

          <!-- Inventory (simple) -->
          <div v-if="form.type === 'simple'" class="card p-5">
            <h3 class="font-bold text-gray-900 mb-4">Inventory</h3>
            <div class="grid grid-cols-2 gap-4">
              <div>
                <label class="label">Stock Quantity</label>
                <input v-model.number="form.stock_quantity" type="number" min="0" class="input" />
                <p v-if="errors.stock_quantity" class="text-red-500 text-xs mt-1">{{ errors.stock_quantity[0] }}</p>
              </div>
              <div>
                <label class="label">Low Stock Alert At</label>
                <input v-model.number="form.low_stock_threshold" type="number" min="0" class="input" />
                <p v-if="errors.low_stock_threshold" class="text-red-500 text-xs mt-1">{{
                  errors.low_stock_threshold[0]
                }}</p>
              </div>
            </div>
            <div class="mt-3">
              <ToggleSwitch v-model="form.manage_stock" label="Manage stock quantity" />
            </div>
            <p v-if="errors.manage_stock" class="text-red-500 text-xs mt-1">{{ errors.manage_stock[0] }}</p>
          </div>

          <!-- Variable: Attributes & Variants -->
          <div v-if="form.type === 'variable'" class="card p-5">
            <div class="flex items-center justify-between mb-4">
              <h3 class="font-bold text-gray-900">Attributes & Variants</h3>
              <button type="button" @click="addAttribute" class="btn-secondary text-xs py-1.5 px-3">+ Add Attribute
              </button>
            </div>
            <p v-if="errors.attributes" class="text-red-500 text-xs mb-3">{{ errors.attributes[0] }}</p>
            <div v-for="(attr, ai) in form.attributes" :key="ai" class="border border-gray-200 rounded-xl p-4 mb-3">
              <div class="flex items-center gap-3 mb-3">
                <input v-model="attr.name" class="input flex-1" placeholder="Attribute name (e.g. Size, Color)" />
                <button type="button" @click="form.attributes.splice(ai, 1)"
                  class="text-red-400 hover:text-red-600 p-1">
                  <TrashIcon class="w-4 h-4" />
                </button>
              </div>
              <div class="flex flex-wrap gap-2 mb-2">
                <span v-for="(val, vi) in attr.values" :key="vi"
                  class="inline-flex items-center gap-1.5 bg-green-pale text-[#2E7D32] text-xs font-semibold px-2.5 py-1 rounded-full">
                  {{ val.value }}
                  <button type="button" @click="attr.values.splice(vi, 1)" class="hover:text-red-500 ml-0.5">×</button>
                </span>
              </div>
              <div class="flex gap-2">
                <input v-model="newAttrValues[ai]" @keyup.enter="addAttrValue(ai)" class="input-sm flex-1"
                  placeholder="Add value (press Enter)" />
                <button type="button" @click="addAttrValue(ai)" class="btn-primary text-xs py-1.5 px-3">Add</button>
              </div>
            </div>
            <!-- Variants table -->
            <div v-if="form.variants && form.variants.length" class="mt-4">
              <h4 class="text-sm font-bold text-gray-700 mb-3">Variants</h4>
              <p v-if="errors.variants" class="text-red-500 text-xs mb-2">{{ errors.variants[0] }}</p>
              <div class="overflow-x-auto">
                <table class="w-full text-sm">
                  <thead>
                    <tr class="bg-gray-50">
                      <th class="table-header">Combination</th>
                      <th class="table-header">Price</th>
                      <th class="table-header">Stock</th>
                      <th class="table-header">SKU</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="(variant, vi) in form.variants" :key="vi" class="border-b border-gray-100">
                      <td class="table-cell text-xs text-gray-600">
                        {{Object.entries(variant.attributes).map(([k, v]) => `${k}: ${v}`).join(', ')}}
                      </td>
                      <td class="table-cell">
                        <input v-model.number="variant.price" type="number" class="input-sm w-24" />
                      </td>
                      <td class="table-cell">
                        <input v-model.number="variant.stock_quantity" type="number" class="input-sm w-20" />
                      </td>
                      <td class="table-cell">
                        <input v-model="variant.sku" class="input-sm w-28" placeholder="SKU" />
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <button type="button" @click="generateVariants" class="mt-3 btn-secondary text-xs py-1.5">↺ Regenerate
                Variants
              </button>
            </div>
            <button v-else type="button" @click="generateVariants" class="mt-4 btn-primary text-sm">Generate Variants
            </button>
          </div>

          <!-- SEO -->
          <div class="card p-5">
            <h3 class="font-bold text-gray-900 mb-4">SEO</h3>
            <div class="space-y-3">
              <div>
                <label class="label">Meta Title</label>
                <input v-model="form.meta_title" class="input" />
                <p v-if="errors.meta_title" class="text-red-500 text-xs mt-1">{{ errors.meta_title[0] }}</p>
              </div>
              <div>
                <label class="label">Meta Description</label>
                <textarea v-model="form.meta_description" rows="2" class="input" />
                <p v-if="errors.meta_description" class="text-red-500 text-xs mt-1">{{ errors.meta_description[0] }}</p>
              </div>
              <div>
                <label class="label">Meta Keywords</label>
                <input v-model="form.meta_keywords" class="input" />
                <p v-if="errors.meta_keywords" class="text-red-500 text-xs mt-1">{{ errors.meta_keywords[0] }}</p>
              </div>
            </div>
          </div>
        </div>

        <!-- Right column: Sidebar -->
        <div class="space-y-5">
          <!-- Status & Visibility -->
          <div class="card p-5">
            <h3 class="font-bold text-gray-900 mb-4">Status</h3>
            <div class="space-y-3">
              <div>
                <label class="label">Publish Status</label>
                <SelectBox v-model="form.status" :options="statusOptions" full-width />
                <p v-if="errors.status" class="text-red-500 text-xs mt-1">{{ errors.status[0] }}</p>
              </div>
              <div class="space-y-2">
                <ToggleSwitch v-model="form.is_featured" label="Featured Product" />
                <p v-if="errors.is_featured" class="text-red-500 text-xs">{{ errors.is_featured[0] }}</p>
                <ToggleSwitch v-model="form.is_new" label="Mark as New" />
                <p v-if="errors.is_new" class="text-red-500 text-xs">{{ errors.is_new[0] }}</p>
                <ToggleSwitch v-model="form.is_bestseller" label="Bestseller" />
                <p v-if="errors.is_bestseller" class="text-red-500 text-xs">{{ errors.is_bestseller[0] }}</p>
              </div>
            </div>
          </div>

          <!-- Thumbnail -->
          <div class="card p-5">
            <h3 class="font-bold text-gray-900 mb-4">Thumbnail</h3>
            <div v-if="thumbnailPreview || form.thumbnail_url" class="mb-3">
              <img :src="thumbnailPreview || form.thumbnail_url"
                class="w-full aspect-square object-cover rounded-xl border border-gray-200" />
            </div>
            <div
              class="border-2 border-dashed border-gray-200 rounded-xl p-4 text-center hover:border-[#4CAF50] transition cursor-pointer"
              @click="$refs.thumbInput.click()">
              <PhotoIcon class="w-8 h-8 text-gray-300 mx-auto mb-2" />
              <p class="text-xs text-gray-400 font-medium">Click to upload thumbnail</p>
              <p class="text-[11px] text-gray-300 mt-0.5">JPG, PNG, WebP (max 2MB)</p>
            </div>
            <input ref="thumbInput" type="file" accept="image/*" class="hidden" @change="onThumbChange" />
            <p v-if="errors.thumbnail" class="text-red-500 text-xs mt-1">{{ errors.thumbnail[0] }}</p>
          </div>

          <!-- Gallery Images -->
          <!-- Gallery Images -->
          <div class="card p-5">
            <div class="flex items-center justify-between mb-4">
              <h3 class="font-bold text-gray-900">Product Gallery</h3>

              <span class="text-xs text-gray-400">
                {{ imagePreviews.length }} image(s)
              </span>
            </div>

            <!-- Upload Box -->
            <div
              class="border-2 border-dashed border-gray-200 rounded-2xl p-6 text-center cursor-pointer hover:border-[#4CAF50] hover:bg-green-50 transition"
              @click="$refs.galleryInput.click()">
              <ImagePlus class="w-8 h-8 text-gray-400 mx-auto mb-2" />
              <p class="text-sm font-medium text-gray-600">Upload Product Images</p>
              <p class="text-xs text-gray-400 mt-1">PNG, JPG, WEBP (Max 5MB)</p>
            </div>

            <input ref="galleryInput" type="file" multiple accept="image/*" class="hidden" @change="onGalleryChange" />

            <!-- Grid -->
            <div v-if="imagePreviews.length" class="grid grid-cols-2 sm:grid-cols-3 gap-4 mt-5">
              <div v-for="(img, index) in imagePreviews" :key="index"
                class="relative group rounded-2xl overflow-hidden border border-gray-200 bg-white shadow-sm">
                <!-- Image -->
                <img :src="img" class="w-full h-32 object-cover" />

                <!-- Primary Badge -->
                <div v-if="uploadedImages[index]?.is_primary"
                  class="absolute top-2 left-2 bg-[#2E7D32] text-white text-[10px] px-2 py-1 rounded-full font-semibold shadow">
                  Primary
                </div>

                <!-- Uploading Loader -->
                <div v-if="uploadedImages[index]?.uploading"
                  class="absolute inset-0 bg-black/50 flex items-center justify-center text-white text-xs">
                  Uploading...
                </div>

                <!-- Actions -->
                <div class="absolute top-2 right-2 flex gap-2 opacity-0 group-hover:opacity-100 transition">
                  <!-- Set Primary -->
                  <button type="button" @click="setPrimary(index)"
                    class="w-9 h-9 rounded-full bg-white shadow text-gray-700 flex items-center justify-center hover:bg-yellow-400 hover:text-white transition"
                    title="Set Primary">
                    <Star class="w-4 h-4" />
                  </button>

                  <!-- Remove -->
                  <button type="button" @click="removeImage(index)"
                    class="w-9 h-9 rounded-full bg-red-500 shadow text-white flex items-center justify-center hover:bg-red-600 transition"
                    title="Remove">
                    <Trash2 class="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          <!-- Product Videos -->
          <div class="card p-5">
            <div class="flex items-center justify-between mb-4">
              <h3 class="font-bold text-gray-900">Product Videos</h3>
              <span class="text-xs text-gray-400">{{ uploadedVideos.length }} video(s)</span>
            </div>

            <!-- Upload Video -->
            <div
              class="border-2 border-dashed border-gray-200 rounded-2xl p-4 text-center cursor-pointer hover:border-[#4CAF50] hover:bg-green-50 transition"
              @click="$refs.videoInput.click()">
              <Film class="w-7 h-7 text-gray-400 mx-auto mb-1.5" />
              <p class="text-sm font-medium text-gray-600">Upload Product Video</p>
              <p class="text-xs text-gray-400 mt-0.5">MP4, WebM, MOV (Max 100MB)</p>
            </div>
            <input ref="videoInput" type="file" accept="video/mp4,video/webm,video/quicktime" class="hidden" @change="onVideoUpload" />

            <!-- External / YouTube / Vimeo URL -->
            <div class="mt-4 space-y-2">
              <label class="label text-xs">Or Add YouTube / Vimeo / Direct Video URL</label>
              <input v-model="videoUrlTitle" class="input-sm w-full" placeholder="Video title (optional)" />
              <div class="flex gap-2">
                <input v-model="videoUrlInput" type="url" class="input-sm flex-1" placeholder="https://youtube.com/watch?v=..." />
                <button type="button" @click="addExternalVideo" class="btn-secondary text-xs px-3 py-1.5">Add</button>
              </div>
            </div>

            <!-- Video Items -->
            <div v-if="uploadedVideos.length" class="space-y-3 mt-4">
              <div v-for="(vid, vi) in uploadedVideos" :key="vi"
                class="flex items-center justify-between gap-3 p-3 rounded-xl border border-gray-200 bg-gray-50/50">
                <div class="min-w-0 flex-1">
                  <div class="flex items-center gap-1.5 flex-wrap">
                    <span class="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-slate-200 text-slate-700">
                      {{ vid.source_type || 'upload' }}
                    </span>
                    <span v-if="vid.is_primary"
                      class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#2E7D32] text-white">
                      Primary
                    </span>
                    <span v-if="vid.uploading" class="text-[11px] text-amber-600 font-medium">Uploading...</span>
                  </div>
                  <p class="text-xs font-medium text-gray-800 truncate mt-1">
                    {{ vid.title || vid.external_url || vid.video_path }}
                  </p>
                </div>
                <div class="flex items-center gap-1.5 shrink-0">
                  <button type="button" @click="setPrimaryVideo(vi)"
                    class="p-1.5 rounded-lg border border-gray-200 bg-white text-gray-600 hover:text-amber-500 transition"
                    title="Set Primary Video">
                    <Star class="w-3.5 h-3.5" />
                  </button>
                  <button type="button" @click="removeVideo(vi)"
                    class="p-1.5 rounded-lg border border-gray-200 bg-white text-red-500 hover:bg-red-50 transition"
                    title="Remove Video">
                    <Trash2 class="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          <!-- Category, Brand & Product Owner -->
          <div class="card p-5">
            <h3 class="font-bold text-gray-900 mb-4">Organization</h3>
            <div class="space-y-3">
              <div>
                <div class="flex items-center justify-between mb-1">
                  <label class="label mb-0">Product Owner (Vendor)</label>
                  <span
                    class="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium"
                    :class="form.vendor_uuid ? 'bg-indigo-50 text-indigo-700' : 'bg-emerald-50 text-emerald-700'"
                  >
                    {{ form.vendor_uuid ? 'Vendor Exclusive' : 'Platform Catalog' }}
                  </span>
                </div>
                <SelectBox
                  v-model="form.vendor_uuid"
                  :options="vendorOptions"
                  placeholder="Platform Catalog (No Vendor)"
                  searchable
                  remote
                  :loading="vendorLoading"
                  full-width
                  @search="onVendorSearch"
                  @change="onVendorChange"
                />
                <p class="text-[11px] text-gray-400 mt-1">
                  Select a vendor if creating on their behalf; otherwise leave as Platform Catalog.
                </p>
                <p v-if="errors.vendor_uuid" class="text-red-500 text-xs mt-1">{{ errors.vendor_uuid[0] }}</p>
              </div>
              <div>
                <label class="label">Category</label>
                <SelectBox
                  v-model="form.category_id"
                  :options="categoryOptions"
                  placeholder="No Category"
                  searchable
                  remote
                  :loading="categoryLoading"
                  full-width
                  @search="onCategorySearch"
                  @change="onCategoryChange"
                />
                <p v-if="errors.category_id" class="text-red-500 text-xs mt-1">{{ errors.category_id[0] }}</p>
              </div>
              <div>
                <label class="label">Brand</label>
                <SelectBox
                  v-model="form.brand_id"
                  :options="brandOptions"
                  placeholder="No Brand"
                  searchable
                  remote
                  :loading="brandLoading"
                  full-width
                  @search="onBrandSearch"
                  @change="onBrandChange"
                />
                <p v-if="errors.brand_id" class="text-red-500 text-xs mt-1">{{ errors.brand_id[0] }}</p>
              </div>
            </div>
          </div>

          <!-- Tags -->
          <div class="card p-5">
            <h3 class="font-bold text-gray-900 mb-4">Tags</h3>
            <div class="flex flex-wrap gap-2 mb-2">
              <span v-for="(tag, ti) in form.tags" :key="ti"
                class="inline-flex items-center gap-1 bg-gray-100 text-gray-600 text-xs px-2.5 py-1 rounded-full">
                {{ tag }} <button type="button" @click="form.tags.splice(ti, 1)" class="hover:text-red-500">×</button>
              </span>
            </div>
            <div class="flex gap-2">
              <input v-model="newTag" @keyup.enter="addTag" class="input-sm flex-1"
                placeholder="Add tag, press Enter" />
              <button type="button" @click="addTag" class="btn-primary text-xs py-1.5 px-3">+</button>
            </div>
            <p v-if="errors.tags" class="text-red-500 text-xs mt-1">{{ errors.tags[0] }}</p>
          </div>
        </div>
      </div>

      <!-- Submit -->
      <div class="flex gap-3">
        <button type="submit" :disabled="saving" class="btn-primary px-8 py-2.5">
          {{ saving ? 'Saving...' : (isEdit ? 'Update Product' : 'Create Product') }}
        </button>
        <button type="button" @click="$router.push('/products')"
          class="border border-gray-300 text-gray-700 px-6 py-1 rounded-lg hover:border-red-400 hover:text-red-500 transition">
          Cancel
        </button>
      </div>
    </form>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useToast } from 'vue-toastification'
import { QuillEditor } from '@vueup/vue-quill'
import '@vueup/vue-quill/dist/vue-quill.snow.css'
import BreadcrumbHeader from '@ecom/ui/components/BreadcrumbHeader.vue'
import SelectBox from '@ecom/ui/components/SelectBox.vue'
import { productApi, categoryApi, brandApi } from '@/api'
import { vendorApi } from '@/api/vendor'
import { TrashIcon, PhotoIcon, CubeIcon } from '@heroicons/vue/24/outline'
import { Star, Trash2, ImagePlus, Film } from 'lucide-vue-next'
import ToggleSwitch from '@ecom/ui/components/ToggleSwitch.vue'

const route = useRoute()
const router = useRouter()
const toast = useToast()
const isEdit = computed(() => !!route.params.uuid)

const saving = ref(false), errors = ref({})

const breadcrumbItems = computed(() => [
  { label: 'Products', to: '/products', icon: CubeIcon },
  { label: isEdit.value ? 'Edit Product' : 'Add Product' }
])

const typeOptions = [
  { value: 'simple', label: 'Simple' },
  { value: 'variable', label: 'Variable' },
  { value: 'affiliate', label: 'Affiliate' },
]

const statusOptions = [
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
  { value: 'draft', label: 'Draft' },
]

const categoryOptions = computed(() => {
  const list = [...categories.value]
  if (selectedCategory.value && !list.some(c => Number(c.id) === Number(selectedCategory.value.id))) {
    list.unshift(selectedCategory.value)
  }
  return [
    { value: null, label: 'No Category' },
    ...list.map(c => ({ value: Number(c.id), label: c.name })),
  ]
})

const brandOptions = computed(() => {
  const list = [...brands.value]
  if (selectedBrand.value && !list.some(b => Number(b.id) === Number(selectedBrand.value.id))) {
    list.unshift(selectedBrand.value)
  }
  return [
    { value: null, label: 'No Brand' },
    ...list.map(b => ({ value: Number(b.id), label: b.name })),
  ]
})

const vendorOptions = computed(() => {
  const list = [...vendors.value]
  if (selectedVendor.value && !list.some(v => v.uuid === selectedVendor.value.uuid)) {
    list.unshift(selectedVendor.value)
  }
  return [
    { value: '', label: 'Platform Catalog (No Vendor)' },
    ...list.map(v => {
      const owner = v.owner_name ? ` — ${v.owner_name}` : ''
      const statusSuffix = v.status && v.status !== 'active' ? ` (${v.status})` : ''
      return { value: v.uuid, label: `${v.shop_name}${owner}${statusSuffix}` }
    }),
  ]
})


const thumbnailPreview = ref(null), thumbnailFile = ref(null)
const categories = ref([]), selectedCategory = ref(null), categoryLoading = ref(false)
const brands = ref([]), selectedBrand = ref(null), brandLoading = ref(false)
const vendors = ref([]), selectedVendor = ref(null), vendorLoading = ref(false)
let categorySearchTimer = null
let brandSearchTimer = null
let vendorSearchTimer = null
const newTag = ref(''), newAttrValues = ref([])
const thumbInput = ref(null)

// image uploading state
const imageFiles = ref([])      // raw files
const imagePreviews = ref([])   // preview URLs
const uploadedImages = ref([])  // final data (path, is_primary, alt_text)

// video uploading state
const uploadedVideos = ref([])
const videoUrlInput = ref('')
const videoUrlTitle = ref('')
const videoInput = ref(null)

// Quill toolbar configuration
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
      ['clean'],
    ],
  },
}

const form = reactive({
  name: '', type: 'simple', sku: '', status: 'active',
  price: null, sale_price: null, cost_price: null,
  stock_quantity: 0, low_stock_threshold: 5, manage_stock: true,
  short_description: '', description: '',
  vendor_uuid: '', category_id: null, brand_id: null,
  is_featured: false, is_new: false, is_bestseller: false,
  meta_title: '', meta_description: '', meta_keywords: '',
  thumbnail_url: '', tags: [], attributes: [], variants: [],
  affiliate_link: '', source_platform: '',
})

function onThumbChange(e) {
  const f = e.target.files[0]
  if (!f) return
  thumbnailFile.value = f
  thumbnailPreview.value = URL.createObjectURL(f)
}

function addTag() {
  if (newTag.value.trim()) {
    form.tags.push(newTag.value.trim())
    newTag.value = ''
  }
}

function addAttribute() {
  form.attributes.push({ name: '', values: [] })
  newAttrValues.value.push('')
}

function addAttrValue(ai) {
  const v = newAttrValues.value[ai]?.trim()
  if (v) {
    form.attributes[ai].values.push({ value: v })
    newAttrValues.value[ai] = ''
  }
}

function generateVariants() {
  const attrs = form.attributes.filter(a => a.values.length)
  if (!attrs.length) return
  const combos = attrs.reduce((acc, attr) =>
    acc.flatMap(combo => attr.values.map(val => ({ ...combo, [attr.name]: val.value }))), [{}])
  form.variants = combos.map(attrs => ({
    attributes: attrs,
    price: form.price || 0,
    stock_quantity: 0,
    sku: '',
    sale_price: null,
  }))
}

async function save() {
  saving.value = true
  errors.value = {}

  try {
    const fd = new FormData()

    // ── Basic fields ──────────────────────────────
    fd.append('name', form.name)
    fd.append('type', form.type)
    fd.append('status', form.status)
    fd.append('sku', form.sku || '')
    fd.append('short_description', form.short_description || '')
    fd.append('description', form.description || '')
    fd.append('vendor_uuid', form.vendor_uuid || '')
    fd.append('category_id', form.category_id || '')
    fd.append('brand_id', form.brand_id || '')
    fd.append('meta_title', form.meta_title || '')
    fd.append('meta_description', form.meta_description || '')
    fd.append('meta_keywords', form.meta_keywords || '')

    // ── Booleans ──────────────────────────────────
    fd.append('is_featured', form.is_featured ? '1' : '0')
    fd.append('is_new', form.is_new ? '1' : '0')
    fd.append('is_bestseller', form.is_bestseller ? '1' : '0')
    fd.append('manage_stock', form.manage_stock ? '1' : '0')

    // ── Thumbnail: actual FILE, no pre-upload ─────
    if (thumbnailFile.value) {
      fd.append('thumbnail', thumbnailFile.value)  // raw File object
    }

    // ── Type-specific fields ──────────────────────
    if (form.type === 'simple') {
      fd.append('price', form.price ?? '')
      fd.append('sale_price', form.sale_price || '')
      fd.append('cost_price', form.cost_price || '')
      fd.append('stock_quantity', form.stock_quantity ?? 0)
      fd.append('low_stock_threshold', form.low_stock_threshold ?? 5)
    }

    if (form.type === 'affiliate') {
      fd.append('price', form.price ?? '')
      fd.append('affiliate_link', form.affiliate_link || '')
      fd.append('source_platform', form.source_platform || '')
    }

    // ── Arrays/Objects → JSON string ─────────────
    // prepareForValidation() এ json_decode করে নেবে
    fd.append('tags', JSON.stringify(form.tags || []))
    fd.append('images', JSON.stringify(
      uploadedImages.value
        .filter(img => img.path)
        .map((img, index) => ({
          id: img.id || null,
          path: img.path,
          is_primary: img.is_primary,
          alt_text: img.alt_text || null,
          sort_order: index,
        }))
    ))

    fd.append('videos', JSON.stringify(
      uploadedVideos.value
        .filter(v => v.video_path || v.external_url)
        .map((v, index) => ({
          id: v.id || null,
          source_type: v.source_type || 'upload',
          title: v.title || null,
          video_path: v.video_path || null,
          external_url: v.external_url || null,
          poster_path: v.poster_path || null,
          mime_type: v.mime_type || null,
          file_size: v.file_size || null,
          is_primary: !!v.is_primary,
          sort_order: index,
        }))
    ))

    if (form.type === 'variable') {
      fd.append('attributes', JSON.stringify(form.attributes || []))
      fd.append('variants', JSON.stringify(form.variants || []))
    }

    // ── API call ──────────────────────────────────
    if (isEdit.value) {
      await productApi.update(route.params.uuid, fd)
      toast.success('Product updated successfully.')
    } else {
      await productApi.store(fd)
      toast.success('Product created successfully.')
    }

    router.push('/products')

  } catch (e) {
    console.error('Save error:', e)

    if (e.response?.status === 422) {
      errors.value = e.response.data.errors || {}
      const firstError = Object.values(errors.value)[0]?.[0]
      toast.error(firstError || 'Validation failed.')
    } else if (e.response?.status === 403) {
      toast.error('Permission denied.')
    } else if (e.response?.status === 500) {
      toast.error('Server error. Please try again.')
    } else if (!e.response) {
      toast.error('Network error. Check your connection.')
    } else {
      toast.error(e.response.data?.message || 'Something went wrong.')
    }
  } finally {
    saving.value = false
  }
}

async function onGalleryChange(e) {
  const files = Array.from(e.target.files)
  if (!files.length) return

  // Reset input so same file can be re-selected if needed
  e.target.value = ''

  for (const file of files) {
    // Size check (5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast.error(`${file.name} is too large. Max 5MB allowed.`)
      continue
    }

    // Optimistically add preview
    const previewUrl = URL.createObjectURL(file)
    const previewIndex = imagePreviews.value.length
    imageFiles.value.push(file)
    imagePreviews.value.push(previewUrl)
    // Placeholder so index stays consistent
    uploadedImages.value.push({ path: null, is_primary: false, alt_text: '', uploading: true })

    try {
      const fd = new FormData()
      fd.append('image', file)   // key = 'image'
      const res = await productApi.uploadImage(fd)

      uploadedImages.value[previewIndex] = {
        path: res.data.data.path,
        url: res.data.data.url,
        is_primary: previewIndex === 0 && !uploadedImages.value.some(i => i.is_primary && i.path),
        alt_text: '',
        uploading: false,
      }

      toast.success(`${file.name} uploaded.`)

    } catch (err) {
      console.error('Gallery upload error:', err)
      // Remove the failed preview
      imageFiles.value.splice(previewIndex, 1)
      imagePreviews.value.splice(previewIndex, 1)
      uploadedImages.value.splice(previewIndex, 1)
      toast.error(`Failed to upload ${file.name}. Please try again.`)
    }
  }
}

function setPrimary(index) {
  uploadedImages.value.forEach((img, i) => {
    img.is_primary = i === index
  })
}

function removeImage(index) {
  imageFiles.value.splice(index, 1)
  imagePreviews.value.splice(index, 1)
  uploadedImages.value.splice(index, 1)

  // ensure at least one primary
  if (!uploadedImages.value.find(i => i.is_primary) && uploadedImages.value.length) {
    uploadedImages.value[0].is_primary = true
  }
}

async function onVideoUpload(e) {
  const file = e.target.files?.[0]
  if (!file) return
  e.target.value = ''

  if (file.size > 100 * 1024 * 1024) {
    toast.error(`${file.name} exceeds 100MB limit.`)
    return
  }

  const idx = uploadedVideos.value.length
  uploadedVideos.value.push({
    source_type: 'upload',
    title: file.name.replace(/\.[^/.]+$/, ''),
    video_path: null,
    is_primary: idx === 0 && !uploadedVideos.value.some(v => v.is_primary),
    uploading: true,
  })

  try {
    const fd = new FormData()
    fd.append('video', file)
    const res = await productApi.uploadVideo(fd)
    const data = res.data.data
    uploadedVideos.value[idx] = {
      ...uploadedVideos.value[idx],
      video_path: data.path,
      mime_type: data.mime_type || file.type,
      file_size: data.file_size || file.size,
      uploading: false,
    }
    toast.success(`${file.name} uploaded.`)
  } catch (err) {
    uploadedVideos.value.splice(idx, 1)
    toast.error(err.response?.data?.message || `Failed to upload ${file.name}.`)
  }
}

function addExternalVideo() {
  const url = videoUrlInput.value.trim()
  if (!url) return

  let sourceType = 'external'
  if (/youtube\.com|youtu\.be/i.test(url)) sourceType = 'youtube'
  else if (/vimeo\.com/i.test(url)) sourceType = 'vimeo'

  uploadedVideos.value.push({
    source_type: sourceType,
    title: videoUrlTitle.value.trim() || url,
    external_url: url,
    is_primary: uploadedVideos.value.length === 0,
    uploading: false,
  })

  videoUrlInput.value = ''
  videoUrlTitle.value = ''
}

function setPrimaryVideo(index) {
  uploadedVideos.value.forEach((v, i) => {
    v.is_primary = i === index
  })
}

function removeVideo(index) {
  uploadedVideos.value.splice(index, 1)
  if (!uploadedVideos.value.some(v => v.is_primary) && uploadedVideos.value.length) {
    uploadedVideos.value[0].is_primary = true
  }
}

async function fetchCategories(query = '') {
  categoryLoading.value = true
  try {
    const res = await categoryApi.list({
      search: query.trim() || undefined,
      per_page: 25,
    })
    categories.value = res.data.data || []
  } catch {
    categories.value = []
  } finally {
    categoryLoading.value = false
  }
}

function onCategorySearch(query) {
  clearTimeout(categorySearchTimer)
  categoryLoading.value = true
  categorySearchTimer = setTimeout(() => {
    fetchCategories(query)
  }, 300)
}

function onCategoryChange(id) {
  if (!id) {
    selectedCategory.value = null
    return
  }
  const match = categories.value.find(c => Number(c.id) === Number(id))
  if (match) selectedCategory.value = match
}

async function fetchBrands(query = '') {
  brandLoading.value = true
  try {
    const res = await brandApi.list({
      search: query.trim() || undefined,
      per_page: 25,
    })
    brands.value = res.data.data || []
  } catch {
    brands.value = []
  } finally {
    brandLoading.value = false
  }
}

function onBrandSearch(query) {
  clearTimeout(brandSearchTimer)
  brandLoading.value = true
  brandSearchTimer = setTimeout(() => {
    fetchBrands(query)
  }, 300)
}

function onBrandChange(id) {
  if (!id) {
    selectedBrand.value = null
    return
  }
  const match = brands.value.find(b => Number(b.id) === Number(id))
  if (match) selectedBrand.value = match
}

async function fetchVendors(query = '') {
  vendorLoading.value = true
  try {
    const res = await vendorApi.list({
      search: query.trim() || undefined,
      per_page: 25,
    })
    vendors.value = res.data.data || []
  } catch {
    vendors.value = []
  } finally {
    vendorLoading.value = false
  }
}

function onVendorSearch(query) {
  clearTimeout(vendorSearchTimer)
  vendorLoading.value = true
  vendorSearchTimer = setTimeout(() => {
    fetchVendors(query)
  }, 300)
}

function onVendorChange(uuid) {
  if (!uuid) {
    selectedVendor.value = null
    return
  }
  const match = vendors.value.find(v => v.uuid === uuid)
  if (match) selectedVendor.value = match
}

onMounted(async () => {
  await Promise.allSettled([
    fetchCategories(),
    fetchBrands(),
    fetchVendors(),
  ])

  if (isEdit.value) {
    try {
      const res = await productApi.show(route.params.uuid)
      const p = res.data.data

      Object.keys(form).forEach(k => {
        if (p[k] !== undefined) form[k] = p[k]
      })

      form.category_id = p.category?.id ? Number(p.category.id) : (p.category_id ? Number(p.category_id) : null)
      selectedCategory.value = p.category || null

      form.brand_id = p.brand?.id ? Number(p.brand.id) : (p.brand_id ? Number(p.brand_id) : null)
      selectedBrand.value = p.brand || null

      form.vendor_uuid = p.vendor?.uuid || ''
      selectedVendor.value = p.vendor || null

      form.tags = p.tags || []
      form.attributes = p.attributes?.map(a => ({ name: a.name, values: a.values || [] })) || []
      form.variants = p.variants || []

      // ── Existing gallery images restore করা ──
      if (p.images?.length) {
        uploadedImages.value = p.images.map(img => ({
          id: img.id,           // existing image ID (update)
          path: img.image_path,
          url: img.url || asset('storage/' + img.image_path),
          is_primary: img.is_primary,
          alt_text: img.alt_text || '',
          uploading: false,
        }))
        imagePreviews.value = p.images.map(img =>
          img.url || `/storage/${img.image_path}`
        )
      }

      if (p.videos?.length) {
        uploadedVideos.value = p.videos.map(v => ({
          id: v.id,
          source_type: v.source_type,
          title: v.title || '',
          video_path: v.video_path || null,
          external_url: v.external_url || null,
          poster_path: v.poster_path || null,
          is_primary: !!v.is_primary,
          uploading: false,
        }))
      }

    } catch (err) {
      toast.error('Failed to load product data.')
      console.error(err)
    }
  }
})

onUnmounted(() => {
  clearTimeout(categorySearchTimer)
  clearTimeout(brandSearchTimer)
  clearTimeout(vendorSearchTimer)
})
</script>

<style>
/* Quill editor custom styling to match your design system */
.quill-wrapper .ql-toolbar {
  border-radius: 0.5rem 0.5rem 0 0;
  border-color: #e5e7eb;
  background-color: #f9fafb;
  padding: 8px 10px;
  flex-wrap: wrap;
  gap: 2px;
}

.quill-wrapper .ql-container {
  border-radius: 0 0 0.5rem 0.5rem;
  border-color: #e5e7eb;
  font-size: 0.9rem;
  font-family: inherit;
  min-height: 200px;
}

.quill-wrapper .ql-editor {
  min-height: 200px;
  padding: 12px 14px;
  line-height: 1.7;
  color: #111827;
}

.quill-wrapper .ql-editor.ql-blank::before {
  color: #9ca3af;
  font-style: normal;
}

/* Focus ring — match your input focus style */
.quill-wrapper .ql-container.ql-snow:focus-within {
  border-color: #4CAF50;
  outline: none;
  box-shadow: 0 0 0 3px rgba(76, 175, 80, 0.12);
}

/* Error state */
.quill-wrapper.quill-error .ql-toolbar,
.quill-wrapper.quill-error .ql-container {
  border-color: #ef4444;
}

/* Toolbar button hover */
.quill-wrapper .ql-toolbar button:hover,
.quill-wrapper .ql-toolbar button.ql-active {
  color: #2E7D32;
}

.quill-wrapper .ql-toolbar button:hover .ql-stroke,
.quill-wrapper .ql-toolbar button.ql-active .ql-stroke {
  stroke: #2E7D32;
}

.quill-wrapper .ql-toolbar button:hover .ql-fill,
.quill-wrapper .ql-toolbar button.ql-active .ql-fill {
  fill: #2E7D32;
}

.quill-wrapper .ql-toolbar .ql-picker-label:hover,
.quill-wrapper .ql-toolbar .ql-picker-item:hover {
  color: #2E7D32;
}
</style>