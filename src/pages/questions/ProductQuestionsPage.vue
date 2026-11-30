<template>
  <div class="space-y-5">
    <BreadcrumbHeader :items="breadcrumbItems" />

    <!-- Primary SLA KPI Strip -->
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <div class="card p-4 flex items-center justify-between">
        <div>
          <p class="text-xs font-medium uppercase tracking-wider" style="color:var(--text-muted)">Total Questions</p>
          <p class="text-2xl font-bold mt-1" style="color:var(--text-primary)">
            {{ Number(summary.total_questions || 0).toLocaleString() }}
          </p>
          <p class="text-[11px] mt-0.5" style="color:var(--text-muted)">
            {{ Number(summary.answered_count || 0).toLocaleString() }} answered • {{ Number(summary.pending_count || 0).toLocaleString() }} pending
          </p>
        </div>
        <div class="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
          <ChatBubbleLeftRightIcon class="w-5 h-5" />
        </div>
      </div>

      <div class="card p-4 flex items-center justify-between">
        <div>
          <p class="text-xs font-medium uppercase tracking-wider" style="color:var(--text-muted)">Answer Rate &amp; SLA</p>
          <p class="text-2xl font-bold mt-1" style="color:var(--text-primary)">
            {{ Number(summary.answer_rate_pct || 0).toFixed(1) }}%
          </p>
          <p class="text-[11px] mt-0.5 text-emerald-600 font-medium">
            {{ Number(summary.timing_ratios?.within_24h_pct || 0).toFixed(1) }}% replied within 24h
          </p>
        </div>
        <div class="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
          <CheckCircleIcon class="w-5 h-5" />
        </div>
      </div>

      <div class="card p-4 flex items-center justify-between">
        <div>
          <p class="text-xs font-medium uppercase tracking-wider" style="color:var(--text-muted)">Avg Response Time</p>
          <p class="text-2xl font-bold mt-1" style="color:var(--text-primary)">
            {{ formatDuration(summary.avg_response_seconds) || '—' }}
          </p>
          <p class="text-[11px] mt-0.5" style="color:var(--text-muted)">
            Fastest: {{ formatDuration(summary.min_response_seconds) || '—' }} • Max: {{ formatDuration(summary.max_response_seconds) || '—' }}
          </p>
        </div>
        <div class="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
          <ClockIcon class="w-5 h-5" />
        </div>
      </div>

      <div class="card p-4 flex items-center justify-between">
        <div>
          <p class="text-xs font-medium uppercase tracking-wider" style="color:var(--text-muted)">Overdue (&gt;24h)</p>
          <div class="flex items-center gap-2 mt-1">
            <p
              class="text-2xl font-bold"
              :class="Number(summary.overdue_pending_24h || 0) > 0 ? 'text-rose-600' : ''"
              :style="Number(summary.overdue_pending_24h || 0) === 0 ? { color: 'var(--text-primary)' } : {}"
            >
              {{ Number(summary.overdue_pending_24h || 0).toLocaleString() }}
            </p>
            <button
              v-if="Number(summary.overdue_pending_24h || 0) > 0"
              @click="filterOverdueQueue"
              class="px-2 py-0.5 rounded-md bg-rose-50 border border-rose-200 text-rose-700 text-[11px] font-semibold hover:bg-rose-100 transition-colors"
            >
              Inspect Queue
            </button>
          </div>
          <p class="text-[11px] mt-0.5" style="color:var(--text-muted)">
            Needs admin fallback intervention
          </p>
        </div>
        <div class="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
          <ExclamationTriangleIcon class="w-5 h-5" />
        </div>
      </div>
    </div>

    <!-- Response Timing Ratios & Per-Vendor SLA Leaderboard -->
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <!-- Timing Ratio Bars + Responder Split -->
      <div class="card p-5 space-y-4">
        <div class="flex items-center justify-between">
          <div>
            <h3 class="text-sm font-bold" style="color:var(--text-primary)">Response Timing Ratio Breakdown</h3>
            <p class="text-xs" style="color:var(--text-muted)">Share of answered questions across SLA buckets</p>
          </div>
          <div class="text-right text-[11px]">
            <span class="font-semibold text-emerald-700">Vendor: {{ Number(summary.vendor_answer_ratio_pct || 0).toFixed(1) }}%</span>
            <span class="mx-1 text-gray-300">|</span>
            <span class="font-semibold text-indigo-700">Admin Fallback: {{ Number(summary.admin_fallback_ratio_pct || 0).toFixed(1) }}%</span>
          </div>
        </div>

        <div class="space-y-3">
          <div v-for="bucket in timingBuckets" :key="bucket.key" class="space-y-1">
            <div class="flex items-center justify-between text-xs">
              <span class="font-medium" style="color:var(--text-primary)">{{ bucket.label }}</span>
              <span class="font-semibold" style="color:var(--text-muted)">
                {{ Number(bucket.count || 0).toLocaleString() }} ({{ Number(bucket.pct || 0).toFixed(1) }}%)
              </span>
            </div>
            <div class="w-full h-2 rounded-full bg-gray-100 overflow-hidden">
              <div
                class="h-full rounded-full transition-all duration-300"
                :class="bucket.barClass"
                :style="{ width: `${Math.min(100, Number(bucket.pct || 0))}%` }"
              ></div>
            </div>
          </div>
        </div>
      </div>

      <!-- Per-Vendor SLA Scorecard (Escalation Priority) -->
      <div class="card p-5 space-y-3">
        <div class="flex items-center justify-between">
          <div>
            <h3 class="text-sm font-bold" style="color:var(--text-primary)">Vendor SLA Monitor</h3>
            <p class="text-xs" style="color:var(--text-muted)">Ranked by overdue &amp; pending questions</p>
          </div>
          <button
            v-if="vendorFilter"
            @click="clearVendorFilter"
            class="text-xs font-semibold text-blue-600 hover:underline"
          >
            Reset Vendor Filter
          </button>
        </div>

        <div v-if="!vendorSla.length" class="py-8 text-center text-xs" style="color:var(--text-muted)">
          No vendor Q&amp;A activity recorded yet.
        </div>

        <div v-else class="overflow-x-auto max-h-52">
          <table class="w-full text-xs">
            <thead>
              <tr class="border-b text-left" style="border-color:var(--border-color); color:var(--text-muted)">
                <th class="pb-2 font-semibold">Vendor</th>
                <th class="pb-2 font-semibold text-right">Pending</th>
                <th class="pb-2 font-semibold text-right">Overdue</th>
                <th class="pb-2 font-semibold text-right">Rate</th>
                <th class="pb-2 font-semibold text-right">Avg SLA</th>
              </tr>
            </thead>
            <tbody class="divide-y" style="border-color:var(--border-color)">
              <tr
                v-for="v in vendorSla"
                :key="v.vendor_uuid"
                @click="selectVendorFromSla(v)"
                class="cursor-pointer hover:bg-gray-50 transition-colors"
                :class="vendorFilter === v.vendor_uuid ? 'bg-blue-50/70' : ''"
              >
                <td class="py-2 pr-2 font-semibold truncate max-w-[160px]" style="color:var(--text-primary)">
                  {{ v.shop_name }}
                </td>
                <td class="py-2 text-right font-medium">{{ v.pending_count }}</td>
                <td class="py-2 text-right font-bold" :class="v.overdue_count > 0 ? 'text-rose-600' : 'text-gray-500'">
                  {{ v.overdue_count }}
                </td>
                <td class="py-2 text-right font-medium text-emerald-700">{{ Number(v.answer_rate_pct || 0).toFixed(0) }}%</td>
                <td class="py-2 text-right" style="color:var(--text-muted)">
                  {{ formatDuration(v.avg_response_seconds) || '—' }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- Main Questions Table -->
    <DataTable
      :items="questions"
      :columns="columns"
      :loading="loading"
      :pagination="pagination"
      empty-icon="💬"
      empty-text="No product questions match the current filters"
      @page="load"
    >
      <template #filters>
        <div class="w-full space-y-3">
          <div class="flex flex-wrap items-center gap-3">
            <div class="relative shrink-0">
              <MagnifyingGlassIcon class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                v-model="search"
                @input="load(1)"
                placeholder="Search question, answer, product, SKU, vendor or customer..."
                class="input pl-9 py-2 w-52 text-sm"
              />
            </div>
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
              class="w-40 shrink-0"
              @change="load(1)"
            />
          </div>

          <div class="flex flex-wrap items-center gap-3">
            <SelectBox
              v-model="statusFilter"
              :options="statusOptions"
              placeholder="All Status"
              size="md"
              @change="load(1)"
            />
            <SelectBox
              v-model="roleFilter"
              :options="roleOptions"
              placeholder="All Responders"
              size="md"
              @change="load(1)"
            />
            <SelectBox
              v-model="sortBy"
              :options="sortOptions"
              size="md"
              @change="load(1)"
            />
            <div class="ml-auto flex shrink-0 items-center gap-2">
              <button
                v-if="hasActiveFilters"
                @click="resetAllFilters"
                class="px-3 py-2 rounded-lg border border-blue-200 bg-blue-50 text-blue-700 text-xs font-semibold hover:bg-blue-100 transition-colors"
              >
                Reset Filters
              </button>
              <button
                @click="exportCsv"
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
                Refresh
              </button>
            </div>
          </div>
        </div>
      </template>

      <template #default="{ item }">
        <!-- Product & Seller -->
        <td class="table-cell align-top">
          <div class="flex items-start gap-2.5 max-w-[230px]">
            <img
              v-if="item.product?.thumbnail_url"
              :src="item.product.thumbnail_url"
              :alt="item.product?.name"
              class="w-10 h-10 rounded-lg object-cover border border-gray-200 shrink-0"
            />
            <div v-else class="w-10 h-10 rounded-lg bg-gray-100 border border-gray-200 flex items-center justify-center shrink-0">
              <ShoppingBagIcon class="w-4 h-4 text-gray-400" />
            </div>
            <div class="min-w-0">
              <p class="text-xs font-semibold truncate" style="color:var(--text-primary)">
                {{ item.product?.name || 'Product' }}
              </p>
              <p class="text-[11px] font-mono text-gray-500 truncate">
                {{ item.product?.sku || '—' }}
              </p>
              <span
                class="inline-block mt-1 px-1.5 py-0.5 rounded-sm text-[10px] font-semibold"
                :class="item.vendor ? 'bg-indigo-50 text-indigo-700' : 'bg-slate-100 text-slate-700'"
              >
                {{ item.vendor?.shop_name || 'Platform Catalog' }}
              </span>
            </div>
          </div>
        </td>

        <!-- Customer Question -->
        <td class="table-cell align-top max-w-md">
          <p class="text-xs font-semibold leading-snug" style="color:var(--text-primary)">
            {{ item.question }}
          </p>
          <div class="flex flex-wrap items-center gap-2 mt-1.5 text-[11px] text-gray-500">
            <span class="font-medium text-gray-700">{{ item.asker_name }}</span>
            <span>•</span>
            <span>{{ formatDateTime(item.created_at) }}</span>
            <span v-if="item.helpful_count > 0" class="text-emerald-700 font-semibold">
              • {{ item.helpful_count }} helpful
            </span>
          </div>
        </td>

        <!-- Answer & SLA Timing -->
        <td class="table-cell align-top max-w-md">
          <div v-if="item.answer" class="space-y-1">
            <p class="text-xs leading-relaxed line-clamp-3" style="color:var(--text-primary)">
              {{ item.answer }}
            </p>
            <div class="flex flex-wrap items-center gap-1.5 text-[10px]">
              <span
                class="px-1.5 py-0.5 rounded-sm font-semibold"
                :class="
                  item.answered_by_role === 'admin'
                    ? 'bg-indigo-100 text-indigo-700'
                    : 'bg-emerald-100 text-emerald-700'
                "
              >
                {{
                  item.answered_by_role === 'admin'
                    ? (item.vendor ? 'Admin Fallback' : 'Platform Support')
                    : 'Vendor Answered'
                }}
              </span>
              <span v-if="item.answered_by_name" class="text-gray-600 font-medium">
                by {{ item.answered_by_name }}
              </span>
              <span v-if="item.response_seconds !== null" class="text-gray-500">
                • SLA: {{ formatDuration(item.response_seconds) }}
              </span>
            </div>
          </div>
          <div v-else class="space-y-1">
            <span
              class="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm text-[11px] font-semibold"
              :class="item.is_overdue_24h ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-800'"
            >
              <ClockIcon class="w-3 h-3" />
              {{ item.is_overdue_24h ? 'Overdue >24h' : 'Awaiting Vendor' }}
            </span>
            <p v-if="item.waiting_seconds !== null" class="text-[11px] text-gray-500">
              Open for {{ formatDuration(item.waiting_seconds) }}
            </p>
          </div>
        </td>

        <!-- Status -->
        <td class="table-cell align-top">
          <div class="space-y-1">
            <StatusBadge
              :value="item.status === 'answered' ? 'approved' : (item.status === 'hidden' ? 'inactive' : item.status)"
              :label="item.status"
              class="!rounded-sm"
            />
            <span
              v-if="!item.is_public"
              class="block text-[10px] font-semibold text-gray-500"
            >
              Hidden from storefront
            </span>
          </div>
        </td>

        <!-- Actions -->
        <td class="table-cell align-top text-right">
          <div class="inline-flex items-center justify-end gap-1.5">
            <Tooltip :text="item.status === 'pending' ? 'Provide Admin Fallback Answer' : 'Edit Answer'">
              <button
                @click="openAnswerModal(item)"
                class="px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors inline-flex items-center gap-1"
                :class="
                  item.status === 'pending'
                    ? 'bg-indigo-600 text-white hover:bg-indigo-700'
                    : 'border border-gray-300 text-gray-700 hover:bg-gray-50'
                "
              >
                <PencilSquareIcon class="w-3.5 h-3.5" />
                {{ item.status === 'pending' ? (item.vendor ? 'Fallback Answer' : 'Answer') : 'Edit' }}
              </button>
            </Tooltip>

            <Tooltip :text="item.is_public ? 'Hide from Storefront' : 'Show on Storefront'">
              <button
                @click="toggleVisibility(item)"
                :disabled="togglingUuid === item.uuid"
                class="p-1.5 rounded-lg border border-gray-300 text-gray-600 hover:bg-gray-50 transition-colors disabled:opacity-50"
              >
                <EyeSlashIcon v-if="item.is_public" class="w-4 h-4" />
                <EyeIcon v-else class="w-4 h-4 text-emerald-600" />
              </button>
            </Tooltip>

            <Tooltip text="Delete Question">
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

    <!-- Admin Fallback / Answer Modal -->
    <Teleport to="body">
      <div v-if="answerModal.show" class="fixed inset-0 z-[100] flex items-center justify-center p-4">
        <div class="absolute inset-0 bg-slate-900/55 backdrop-blur-sm" @click="closeAnswerModal" />

        <div
          class="relative w-full max-w-xl bg-white rounded-2xl border border-slate-200 overflow-hidden"
          style="box-shadow: 0 24px 60px rgba(15, 23, 42, 0.25)"
        >
          <!-- Modal Header -->
          <div class="px-6 py-4 bg-white border-b border-slate-200 flex items-start justify-between gap-4">
            <div class="flex items-center gap-3 min-w-0">
              <img
                v-if="answerModal.item?.product?.thumbnail_url"
                :src="answerModal.item.product.thumbnail_url"
                :alt="answerModal.item?.product?.name"
                class="w-11 h-11 rounded-xl object-cover border border-slate-200 shrink-0"
              />
              <div
                v-else
                class="w-11 h-11 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-600 flex items-center justify-center shrink-0"
              >
                <ChatBubbleLeftRightIcon class="w-5 h-5" />
              </div>
              <div class="min-w-0">
                <h3 class="text-base font-bold text-slate-900 leading-tight">
                  {{ answerModal.item?.status === 'pending' ? 'Admin Support Answer' : 'Update Published Answer' }}
                </h3>
                <p class="text-xs text-slate-500 mt-0.5 truncate">
                  {{ answerModal.item?.product?.name || 'Product' }} •
                  {{ answerModal.item?.vendor?.shop_name ? `Vendor: ${answerModal.item.vendor.shop_name}` : 'Platform Catalog' }}
                </p>
              </div>
            </div>

            <button
              type="button"
              @click="closeAnswerModal"
              class="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors shrink-0"
            >
              <XMarkIcon class="w-5 h-5" />
            </button>
          </div>

          <form @submit.prevent="submitAnswer">
            <div class="p-6 space-y-4 bg-white">
              <div class="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-2">
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <span class="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Customer Question
                  </span>
                  <span
                    v-if="answerModal.item?.status === 'pending' && answerModal.item?.waiting_seconds !== null"
                    class="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm text-[11px] font-semibold"
                    :class="answerModal.item?.is_overdue_24h ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-800'"
                  >
                    <ClockIcon class="w-3 h-3" />
                    Open {{ formatDuration(answerModal.item.waiting_seconds) }}
                  </span>
                </div>
                <p class="text-sm font-semibold text-slate-900 leading-relaxed">
                  {{ answerModal.item?.question }}
                </p>
                <p class="text-xs text-slate-500">
                  Asked by <span class="font-medium text-slate-700">{{ answerModal.item?.asker_name }}</span>
                  • {{ formatDateTime(answerModal.item?.created_at) }}
                </p>
              </div>

              <div
                v-if="answerModal.item?.vendor"
                class="rounded-xl bg-indigo-50 border border-indigo-200 px-3.5 py-2.5 text-xs text-indigo-800"
              >
                This will be labeled as <strong>Official Support</strong> (Admin fallback) on the product page and recorded in vendor SLA fallback metrics.
              </div>

              <div class="space-y-2">
                <div class="flex items-center justify-between">
                  <label class="block text-xs font-bold uppercase tracking-wider text-slate-700">
                    Official Answer
                  </label>
                  <span class="text-[11px] font-medium text-slate-400">
                    {{ answerModal.text.length }} / 2000
                  </span>
                </div>
                <textarea
                  v-model="answerModal.text"
                  rows="5"
                  required
                  minlength="2"
                  maxlength="2000"
                  placeholder="Write a helpful official response for the customer..."
                  class="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-3 text-sm text-slate-900 placeholder:text-slate-400 leading-relaxed focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                ></textarea>
              </div>
            </div>

            <div class="px-6 py-4 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p class="text-xs text-slate-500">
                Customer receives an instant answer notification.
              </p>
              <div class="flex items-center justify-end gap-2.5 shrink-0">
                <button
                  type="button"
                  @click="closeAnswerModal"
                  class="px-4 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  :disabled="answerModal.loading || answerModal.text.trim().length < 2"
                  class="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-sm disabled:opacity-50 transition-colors"
                >
                  {{ answerModal.loading ? 'Publishing...' : 'Publish Official Answer' }}
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </Teleport>

    <!-- Delete Confirmation -->
    <ConfirmModal
      :show="!!deleteTarget"
      title="Delete Product Question"
      :message="`Delete customer question on '${deleteTarget?.product?.name}'? This removes it from the storefront and SLA logs.`"
      :loading="deleting"
      @confirm="doDelete"
      @cancel="deleteTarget = null"
    />
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { useToast } from 'vue-toastification'
import BreadcrumbHeader from '@ecom/ui/components/BreadcrumbHeader.vue'
import DataTable from '@ecom/ui/components/DataTable.vue'
import SelectBox from '@ecom/ui/components/SelectBox.vue'
import StatusBadge from '@ecom/ui/components/StatusBadge.vue'
import ConfirmModal from '@ecom/ui/components/ConfirmModal.vue'
import Tooltip from '@ecom/ui/components/Tooltip.vue'
import { useCsvExport } from '@ecom/ui/composables/useCsvExport'
import { questionApi } from '@/api'
import { Download } from 'lucide-vue-next'
import {
  ChatBubbleLeftRightIcon,
  CheckCircleIcon,
  ClockIcon,
  ExclamationTriangleIcon,
  ShoppingBagIcon,
  ArrowPathIcon,
  MagnifyingGlassIcon,
  PencilSquareIcon,
  EyeIcon,
  EyeSlashIcon,
  TrashIcon,
  XMarkIcon,
} from '@heroicons/vue/24/outline'

const route = useRoute()
const toast = useToast()
const { exportToCsv } = useCsvExport()

const questions = ref([])
const vendors = ref([])
const vendorSla = ref([])
const pagination = ref(null)
const loading = ref(true)

const search = ref('')
const ownerFilter = ref('all')
const vendorFilter = ref('')
const statusFilter = ref('all')
const roleFilter = ref('')
const sortBy = ref('pending_first')

const togglingUuid = ref(null)
const deleteTarget = ref(null)
const deleting = ref(false)

const answerModal = reactive({
  show: false,
  loading: false,
  item: null,
  text: '',
})

const summary = ref({
  total_questions: 0,
  answered_count: 0,
  pending_count: 0,
  hidden_count: 0,
  answer_rate_pct: 0,
  vendor_answered_count: 0,
  admin_fallback_count: 0,
  vendor_answer_ratio_pct: 0,
  admin_fallback_ratio_pct: 0,
  overdue_pending_24h: 0,
  avg_response_seconds: null,
  min_response_seconds: null,
  max_response_seconds: null,
  timing_ratios: {
    under_1h: { count: 0, pct: 0 },
    between_1h_6h: { count: 0, pct: 0 },
    between_6h_24h: { count: 0, pct: 0 },
    over_24h: { count: 0, pct: 0 },
    within_24h_pct: 0,
  },
})

const breadcrumbItems = computed(() => [
  { label: 'Catalog', to: '/products', icon: ShoppingBagIcon },
  { label: 'Product Q&A Monitor', icon: ChatBubbleLeftRightIcon },
])

const timingBuckets = computed(() => {
  const tr = summary.value.timing_ratios || {}
  return [
    {
      key: 'under_1h',
      label: 'Under 1 Hour (Fast SLA)',
      count: tr.under_1h?.count || 0,
      pct: tr.under_1h?.pct || 0,
      barClass: 'bg-emerald-500',
    },
    {
      key: 'between_1h_6h',
      label: '1 to 6 Hours',
      count: tr.between_1h_6h?.count || 0,
      pct: tr.between_1h_6h?.pct || 0,
      barClass: 'bg-sky-500',
    },
    {
      key: 'between_6h_24h',
      label: '6 to 24 Hours',
      count: tr.between_6h_24h?.count || 0,
      pct: tr.between_6h_24h?.pct || 0,
      barClass: 'bg-amber-500',
    },
    {
      key: 'over_24h',
      label: 'Over 24 Hours (Breached SLA)',
      count: tr.over_24h?.count || 0,
      pct: tr.over_24h?.pct || 0,
      barClass: 'bg-rose-500',
    },
  ]
})

const ownerOptions = [
  { value: 'all', label: 'All Owners' },
  { value: 'vendor', label: 'Vendor Products' },
  { value: 'platform', label: 'Platform Catalog' },
]

const vendorSelectOptions = computed(() => [
  { value: '', label: 'All Vendors' },
  ...vendors.value.map(v => ({ value: v.uuid, label: v.shop_name })),
])

const statusOptions = [
  { value: 'all', label: 'All Status' },
  { value: 'pending', label: 'Pending Reply' },
  { value: 'overdue_24h', label: 'Overdue (>24h)' },
  { value: 'answered', label: 'Answered' },
  { value: 'hidden', label: 'Hidden' },
]

const roleOptions = [
  { value: '', label: 'All Responders' },
  { value: 'vendor', label: 'Vendor Answered' },
  { value: 'admin', label: 'Admin Fallback / Support' },
]

const sortOptions = [
  { value: 'pending_first', label: 'Pending First' },
  { value: 'latest', label: 'Newest First' },
  { value: 'oldest', label: 'Oldest First' },
  { value: 'slowest_sla', label: 'Slowest Response SLA' },
  { value: 'fastest_sla', label: 'Fastest Response SLA' },
]

const columns = [
  { key: 'product', label: 'Product & Seller', class: 'w-60' },
  { key: 'question', label: 'Customer Question' },
  { key: 'answer', label: 'Answer & Response Timing' },
  { key: 'status', label: 'Status', class: 'w-32' },
  { key: 'actions', label: 'Actions', class: 'w-52 text-right' },
]

function formatDuration(seconds) {
  if (seconds === null || seconds === undefined || Number(seconds) < 0) return null
  const val = Number(seconds)
  if (val < 60) return `${val}s`
  if (val < 3600) return `${Math.max(1, Math.round(val / 60))}m`
  if (val < 86400) return `${(val / 3600).toFixed(1).replace(/\.0$/, '')}h`
  return `${(val / 86400).toFixed(1).replace(/\.0$/, '')}d`
}

function formatDateTime(iso) {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

const load = async (page = 1) => {
  loading.value = true
  try {
    const { data } = await questionApi.list({
      search: search.value || undefined,
      owner_type: ownerFilter.value,
      vendor_uuid: vendorFilter.value || undefined,
      status: statusFilter.value,
      answered_by_role: roleFilter.value || undefined,
      sort: sortBy.value,
      page,
      per_page: 20,
    })

    questions.value = data.data || []
    if (data.summary) summary.value = data.summary
    if (data.vendor_sla) vendorSla.value = data.vendor_sla
    if (data.vendors) vendors.value = data.vendors
    pagination.value = data.meta || null
  } catch (err) {
    toast.error(err?.response?.data?.message || 'Failed to load Q&A monitor')
  } finally {
    loading.value = false
  }
}

const onOwnerChange = () => {
  if (ownerFilter.value === 'platform') {
    vendorFilter.value = ''
  }
  load(1)
}

const filterOverdueQueue = () => {
  statusFilter.value = 'overdue_24h'
  load(1)
}

const selectVendorFromSla = (vendorRow) => {
  ownerFilter.value = 'vendor'
  vendorFilter.value = vendorRow.vendor_uuid

  const noMatchForCurrentStatus =
    (statusFilter.value === 'pending' && Number(vendorRow.pending_count || 0) === 0) ||
    (statusFilter.value === 'overdue_24h' && Number(vendorRow.overdue_count || 0) === 0) ||
    (statusFilter.value === 'answered' && Number(vendorRow.answered_count || 0) === 0) ||
    statusFilter.value === 'hidden'

  if (noMatchForCurrentStatus) {
    statusFilter.value = 'all'
  }

  load(1)
}

const hasActiveFilters = computed(() =>
  Boolean(
    search.value.trim() ||
    ownerFilter.value !== 'all' ||
    vendorFilter.value ||
    statusFilter.value !== 'all' ||
    roleFilter.value
  )
)

const resetAllFilters = () => {
  search.value = ''
  ownerFilter.value = 'all'
  vendorFilter.value = ''
  statusFilter.value = 'all'
  roleFilter.value = ''
  load(1)
}

const clearVendorFilter = () => {
  vendorFilter.value = ''
  load(1)
}

const openAnswerModal = (item) => {
  answerModal.item = item
  answerModal.text = item.answer || ''
  answerModal.show = true
}

const closeAnswerModal = () => {
  if (answerModal.loading) return
  answerModal.show = false
  answerModal.item = null
  answerModal.text = ''
}

const submitAnswer = async () => {
  if (!answerModal.item || answerModal.text.trim().length < 2) return
  answerModal.loading = true
  try {
    await questionApi.answer(answerModal.item.uuid, {
      answer: answerModal.text.trim(),
    })
    toast.success('Official answer published successfully')
    answerModal.show = false
    answerModal.item = null
    answerModal.text = ''
    await load(pagination.value?.current_page || 1)
  } catch (err) {
    toast.error(err?.response?.data?.message || 'Failed to publish answer')
  } finally {
    answerModal.loading = false
  }
}

const toggleVisibility = async (item) => {
  togglingUuid.value = item.uuid
  try {
    await questionApi.toggleVisibility(item.uuid, !item.is_public)
    toast.success(!item.is_public ? 'Question restored to storefront' : 'Question hidden from storefront')
    await load(pagination.value?.current_page || 1)
  } catch (err) {
    toast.error(err?.response?.data?.message || 'Failed to update visibility')
  } finally {
    togglingUuid.value = null
  }
}

const doDelete = async () => {
  if (!deleteTarget.value) return
  deleting.value = true
  try {
    await questionApi.destroy(deleteTarget.value.uuid)
    toast.success('Question deleted')
    deleteTarget.value = null
    await load(pagination.value?.current_page || 1)
  } catch (err) {
    toast.error(err?.response?.data?.message || 'Failed to delete question')
  } finally {
    deleting.value = false
  }
}

const exportCsv = () => {
  if (!questions.value.length) return toast.warning('Nothing to export')
  const exportRows = questions.value.map(item => ({
    Product: item.product?.name || '',
    SKU: item.product?.sku || '',
    Seller: item.vendor?.shop_name || 'Platform Catalog',
    Customer: item.asker_name || '',
    Question: item.question || '',
    Answer: item.answer || '',
    Status: item.status || '',
    ResponderRole: item.answered_by_role || 'pending',
    ResponseTime: formatDuration(item.response_seconds) || 'pending',
    AskedAt: item.created_at || '',
  }))
  exportToCsv('admin_product_qa_monitor.csv', exportRows)
}

onMounted(() => {
  if (typeof route.query.status === 'string' && ['all', 'pending', 'overdue_24h', 'answered', 'hidden'].includes(route.query.status)) {
    statusFilter.value = route.query.status
  }
  if (typeof route.query.vendor_uuid === 'string' && route.query.vendor_uuid.trim()) {
    vendorFilter.value = route.query.vendor_uuid.trim()
  }
  if (typeof route.query.search === 'string' && route.query.search.trim()) {
    search.value = route.query.search.trim()
  }
  load(1)
})
</script>
