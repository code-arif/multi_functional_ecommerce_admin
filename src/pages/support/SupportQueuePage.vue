<template>
  <div class="animate-in">
    <PageHeader title="Support Queue" subtitle="Assignment, priority and first-response SLA for customer tickets" />

    <div class="card p-4 mb-6 flex flex-wrap items-end gap-3">
      <div>
        <label class="label mb-1">Priority</label>
        <SelectBox v-model="filters.priority" :options="priorityOptions" size="sm" placeholder="Any priority" />
      </div>
      <div>
        <label class="label mb-1">Status</label>
        <SelectBox v-model="filters.status" :options="statusOptions" size="sm" placeholder="Any status" />
      </div>
      <label class="flex items-center gap-2 text-sm" style="color: var(--text-secondary)">
        <input type="checkbox" v-model="filters.breached" class="rounded" /> SLA breached only
      </label>
      <label class="flex items-center gap-2 text-sm" style="color: var(--text-secondary)">
        <input type="checkbox" v-model="filters.unassigned" class="rounded" /> Unassigned only
      </label>
      <button class="btn-primary text-sm py-1.5 px-4" @click="load">Apply</button>
      <button class="btn-secondary text-sm py-1.5 px-4 ml-auto" @click="showCanned = !showCanned">
        {{ showCanned ? 'Hide' : 'Manage' }} canned replies
      </button>
    </div>

    <div v-if="showCanned" class="card p-5 mb-6">
      <h3 class="text-sm font-bold mb-3" style="color: var(--text-primary)">Canned replies</h3>
      <div class="flex flex-wrap gap-2 mb-4">
        <input v-model="cannedForm.title" class="input text-sm flex-1 min-w-[160px]" placeholder="Title (e.g. Refund started)" />
        <input v-model="cannedForm.body" class="input text-sm flex-[2] min-w-[240px]" placeholder="Reply body" />
        <button class="btn-primary text-sm py-1.5 px-4" @click="saveCanned">
          {{ cannedForm.id ? 'Update' : 'Add' }}
        </button>
      </div>
      <div class="divide-y" style="border-color: var(--border-light)">
        <div v-for="canned in canned" :key="canned.id" class="py-2 flex items-center gap-3">
          <div class="min-w-0 flex-1">
            <p class="text-sm font-semibold" style="color: var(--text-primary)">{{ canned.title }}</p>
            <p class="text-xs truncate" style="color: var(--text-muted)">{{ canned.body }}</p>
          </div>
          <button class="text-xs font-semibold text-indigo-600" @click="editCanned(canned)">Edit</button>
          <button class="text-xs font-semibold text-red-600" @click="removeCanned(canned)">Delete</button>
        </div>
        <p v-if="!canned.length" class="py-4 text-xs" style="color: var(--text-muted)">No canned replies yet.</p>
      </div>
    </div>

    <div class="card overflow-hidden">
      <table class="w-full text-sm">
        <thead>
          <tr class="text-left text-[11px] uppercase tracking-wide" style="color: var(--text-muted)">
            <th class="px-5 py-3">Ticket</th>
            <th class="px-5 py-3">Priority</th>
            <th class="px-5 py-3">Assigned to</th>
            <th class="px-5 py-3">First response</th>
            <th class="px-5 py-3">Status</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="ticket in tickets" :key="ticket.uuid" class="border-t align-middle" style="border-color: var(--border-light)">
            <td class="px-5 py-3">
              <p class="font-semibold" style="color: var(--text-primary)">{{ ticket.ticket_number }}</p>
              <p class="text-xs truncate max-w-[320px]" style="color: var(--text-muted)">{{ ticket.subject }}</p>
            </td>
            <td class="px-5 py-3">
              <select class="input text-xs py-1" :value="ticket.priority" @change="changePriority(ticket, $event.target.value)">
                <option v-for="p in ['low', 'medium', 'normal', 'high', 'urgent']" :key="p" :value="p">{{ p }}</option>
              </select>
            </td>
            <td class="px-5 py-3">
              <select class="input text-xs py-1" :value="ticket.assigned_to?.id || ''" @change="assign(ticket, $event.target.value)">
                <option value="">Unassigned</option>
                <option v-for="agent in agents" :key="agent.id" :value="agent.id">{{ agent.name }}</option>
              </select>
            </td>
            <td class="px-5 py-3 text-xs">
              <span v-if="ticket.first_responded_at" class="text-emerald-600">answered</span>
              <span v-else-if="ticket.sla_breached_at" class="text-red-600 font-semibold">breached</span>
              <span v-else-if="ticket.first_response_due_at" style="color: var(--text-secondary)">
                due {{ formatTime(ticket.first_response_due_at) }}
              </span>
              <span v-else style="color: var(--text-muted)">—</span>
            </td>
            <td class="px-5 py-3">
              <select class="input text-xs py-1" :value="ticket.status" @change="changeStatus(ticket, $event.target.value)">
                <option v-for="s in ['open', 'in_progress', 'resolved', 'closed']" :key="s" :value="s">{{ s.replace('_', ' ') }}</option>
              </select>
            </td>
          </tr>
          <tr v-if="!tickets.length">
            <td colspan="5" class="px-5 py-12 text-center text-xs" style="color: var(--text-muted)">No tickets match these filters.</td>
          </tr>
        </tbody>
      </table>
    </div>

    <Pagination v-if="pagination" :pagination="pagination" @page="load" class="mt-4" />
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'
import PageHeader from '@ecom/ui/components/PageHeader.vue'
import SelectBox from '@ecom/ui/components/SelectBox.vue'
import Pagination from '@ecom/ui/components/Pagination.vue'
import { adminStaffApi, supportOpsApi } from '@/api'
import { useToast } from 'vue-toastification'

const toast = useToast()

const priorityOptions = [
  { value: '', label: 'Any priority' },
  { value: 'urgent', label: 'Urgent' },
  { value: 'high', label: 'High' },
  { value: 'medium', label: 'Medium' },
  { value: 'low', label: 'Low' },
]

const statusOptions = [
  { value: '', label: 'Any status' },
  { value: 'open', label: 'Open' },
  { value: 'in_progress', label: 'In progress' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'closed', label: 'Closed' },
]

const filters = reactive({ priority: '', status: '', breached: false, unassigned: false })
const tickets = ref([])
const agents = ref([])
const canned = ref([])
const pagination = ref(null)
const showCanned = ref(false)
const cannedForm = reactive({ id: null, title: '', body: '' })

async function load(page = 1) {
  const { data } = await supportOpsApi.tickets({
    page,
    priority: filters.priority || undefined,
    status: filters.status || undefined,
    breached: filters.breached ? 1 : undefined,
    unassigned: filters.unassigned ? 1 : undefined,
    per_page: 25,
  })
  tickets.value = data.data || []
  pagination.value = data.pagination || null
}

async function loadAgents() {
  try {
    const { data } = await adminStaffApi.list({ per_page: 100 })
    agents.value = (data.data || []).map(admin => ({ id: admin.id, name: admin.name }))
  } catch (e) {
    agents.value = []
  }
}

async function loadCanned() {
  const { data } = await supportOpsApi.canned()
  canned.value = data.data || []
}

async function assign(ticket, userId) {
  await supportOpsApi.assign(ticket.uuid, userId ? Number(userId) : null)
  toast.success('Ticket reassigned.')
  load(pagination.value?.current_page || 1)
}

async function changePriority(ticket, priority) {
  await supportOpsApi.priority(ticket.uuid, priority)
  toast.success('Priority updated, SLA clock moved.')
  load(pagination.value?.current_page || 1)
}

async function changeStatus(ticket, status) {
  await supportOpsApi.status(ticket.uuid, status)
  toast.success('Status updated.')
  load(pagination.value?.current_page || 1)
}

function editCanned(cannedResponse) {
  cannedForm.id = cannedResponse.id
  cannedForm.title = cannedResponse.title
  cannedForm.body = cannedResponse.body
  showCanned.value = true
}

async function saveCanned() {
  if (!cannedForm.title || !cannedForm.body) return
  if (cannedForm.id) {
    await supportOpsApi.updateCanned(cannedForm.id, { title: cannedForm.title, body: cannedForm.body })
  } else {
    await supportOpsApi.createCanned({ title: cannedForm.title, body: cannedForm.body })
  }
  cannedForm.id = null
  cannedForm.title = ''
  cannedForm.body = ''
  await loadCanned()
  toast.success('Canned reply saved.')
}

async function removeCanned(cannedResponse) {
  await supportOpsApi.deleteCanned(cannedResponse.id)
  await loadCanned()
  toast.success('Canned reply deleted.')
}

function formatTime(value) {
  return new Date(value).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
}

onMounted(async () => {
  await Promise.all([load(), loadAgents(), loadCanned()])
})
</script>
