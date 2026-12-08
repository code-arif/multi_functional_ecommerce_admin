<template>
  <div class="animate-in">
    <PageHeader title="Search Insights" subtitle="What customers search for, and what they cannot find" />

    <div class="flex flex-wrap items-center gap-2 mb-6">
      <button
        v-for="option in periods"
        :key="option.value"
        @click="setPeriod(option.value)"
        class="text-xs font-semibold px-3 py-1.5 rounded-lg transition"
        :class="period === option.value ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'"
      >
        {{ option.label }}
      </button>

      <button
        @click="reindex"
        :disabled="reindexing"
        class="btn-secondary text-sm py-1.5 px-4 ml-auto"
      >
        {{ reindexing ? 'Reindexing…' : 'Reindex products' }}
      </button>
    </div>

    <div v-if="loading" class="card p-10 text-center text-sm" style="color: var(--text-muted)">Loading search analytics…</div>

    <template v-else>
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
        <div v-for="kpi in kpis" :key="kpi.label" class="card p-4">
          <p class="text-[10px] font-semibold uppercase tracking-wide" style="color: var(--text-muted)">{{ kpi.label }}</p>
          <p class="text-xl font-bold mt-1" :style="{ color: kpi.tone || 'var(--text-primary)' }">{{ kpi.value }}</p>
          <p class="text-[11px] mt-1" style="color: var(--text-muted)">{{ kpi.note }}</p>
        </div>
      </div>

      <div class="grid lg:grid-cols-2 gap-6">
        <div class="card overflow-hidden">
          <div class="px-5 py-4 border-b" style="border-color: var(--border-light)">
            <h3 class="text-sm font-bold" style="color: var(--text-primary)">Zero-result searches</h3>
            <p class="text-xs mt-0.5" style="color: var(--text-muted)">
              Queries that found nothing in the last {{ status.zero_result_days || 30 }} days — the shortest path to new stock or a synonym.
            </p>
          </div>
          <div v-if="!zeroResults.length" class="px-5 py-8 text-center text-sm" style="color: var(--text-muted)">
            No zero-result searches in this period.
          </div>
          <table v-else class="w-full text-sm">
            <thead>
              <tr class="text-left text-[11px] uppercase tracking-wide" style="color: var(--text-muted)">
                <th class="px-5 py-2">Query</th>
                <th class="px-5 py-2 text-right">Searches</th>
                <th class="px-5 py-2 text-right">Last seen</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="row in zeroResults" :key="row.normalized_query" class="border-t" style="border-color: var(--border-light)">
                <td class="px-5 py-2.5 font-medium" style="color: var(--text-primary)">{{ row.normalized_query }}</td>
                <td class="px-5 py-2.5 text-right">{{ row.count }}</td>
                <td class="px-5 py-2.5 text-right" style="color: var(--text-muted)">{{ formatDate(row.last_searched) }}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="card overflow-hidden">
          <div class="px-5 py-4 border-b" style="border-color: var(--border-light)">
            <h3 class="text-sm font-bold" style="color: var(--text-primary)">Top queries</h3>
            <p class="text-xs mt-0.5" style="color: var(--text-muted)">Demand signal for merchandising and pinning.</p>
          </div>
          <div v-if="!popular.length" class="px-5 py-8 text-center text-sm" style="color: var(--text-muted)">
            No searches logged yet.
          </div>
          <div v-else class="divide-y" style="border-color: var(--border-light)">
            <div v-for="row in popular" :key="row.query" class="flex items-center justify-between px-5 py-2.5 text-sm">
              <span style="color: var(--text-primary)">{{ row.query }}</span>
              <span class="text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-100" style="color: var(--text-secondary)">
                {{ row.count }}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div class="card p-5 mt-6">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 class="text-sm font-bold" style="color: var(--text-primary)">Search engine</h3>
            <p class="text-xs mt-0.5" style="color: var(--text-muted)">
              Driver <code>{{ status.driver }}</code> · index <code>{{ status.index_name }}</code>
              <span v-if="status.driver === 'database'"> · queries run on SQL, no cluster contacted</span>
            </p>
          </div>
          <span
            class="text-xs font-semibold px-2.5 py-1 rounded-full"
            :class="status.available ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'"
          >
            {{ status.available ? 'Engine connected' : 'SQL fallback active' }}
          </span>
        </div>
        <p v-if="reindexMessage" class="text-xs mt-3" style="color: var(--text-secondary)">{{ reindexMessage }}</p>
      </div>
    </template>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import PageHeader from '@ecom/ui/components/PageHeader.vue'
import { searchApi } from '@/api'

const periods = [
  { label: '24 hours', value: '24h' },
  { label: '7 days', value: '7_days' },
  { label: '30 days', value: '30_days' },
]

const period = ref('7_days')
const loading = ref(true)
const reindexing = ref(false)
const reindexMessage = ref('')

const analytics = ref({
  total_searches: 0,
  unique_queries: 0,
  zero_results: 0,
  avg_duration_ms: 0,
})
const zeroResults = ref([])
const popular = ref([])
const status = ref({
  driver: 'database',
  available: false,
  index_name: 'products',
  zero_result_days: 30,
})

const kpis = computed(() => [
  { label: 'Searches', value: analytics.value.total_searches, note: 'in the selected period' },
  { label: 'Unique queries', value: analytics.value.unique_queries, note: 'distinct terms' },
  {
    label: 'Zero-result',
    value: analytics.value.zero_results,
    note: 'searches that found nothing',
    tone: analytics.value.zero_results ? '#DC2626' : null,
  },
  { label: 'Avg duration', value: `${Number(analytics.value.avg_duration_ms || 0).toFixed(1)} ms`, note: 'server-side search time' },
])

function formatDate(value) {
  if (!value) return '—'
  return new Date(value).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

async function load() {
  loading.value = true
  try {
    const [analyticsRes, zeroRes, popularRes, statusRes] = await Promise.all([
      searchApi.analytics({ period: period.value }),
      searchApi.zeroResults({ limit: 20 }),
      searchApi.popular({ limit: 10 }),
      searchApi.status(),
    ])

    analytics.value = { ...analytics.value, ...(analyticsRes.data?.data || {}) }
    zeroResults.value = zeroRes.data?.data || []
    popular.value = popularRes.data?.data || []
    status.value = { ...status.value, ...(statusRes.data?.data || {}), zero_result_days: 30 }
  } finally {
    loading.value = false
  }
}

function setPeriod(value) {
  if (period.value === value) return
  period.value = value
  load()
}

async function reindex() {
  reindexing.value = true
  reindexMessage.value = ''
  try {
    const { data } = await searchApi.reindex()
    reindexMessage.value = data?.message || 'Reindex finished.'
  } catch (error) {
    reindexMessage.value = error?.response?.data?.message || 'Reindex failed. Check the logs.'
  } finally {
    reindexing.value = false
  }
}

onMounted(load)
</script>
