<template>
  <div class="space-y-5">
    <BreadcrumbHeader :items="breadcrumbItems" />

    <!-- KPI Strip -->
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <div class="card p-4 flex items-center justify-between">
        <div>
          <p class="text-xs font-medium uppercase tracking-wider" style="color:var(--text-muted)">Total Shipments</p>
          <p class="text-2xl font-bold mt-1" style="color:var(--text-primary)">
            {{ Number(summary.total_shipments || 0).toLocaleString() }}
          </p>
          <p class="text-[11px] mt-0.5" style="color:var(--text-muted)">
            {{ Number(summary.pending_count || 0) }} pending • {{ Number(summary.processing_count || 0) }} processing
          </p>
        </div>
        <div
          class="w-10 h-10 rounded-xl flex items-center justify-center"
          style="background-color:var(--color-primary-pale); color:var(--color-primary)"
        >
          <TruckIcon class="w-5 h-5" />
        </div>
      </div>

      <div class="card p-4 flex items-center justify-between">
        <div>
          <p class="text-xs font-medium uppercase tracking-wider" style="color:var(--text-muted)">In Transit</p>
          <p class="text-2xl font-bold mt-1" style="color:var(--text-primary)">
            {{ Number(summary.in_transit_count || 0).toLocaleString() }}
          </p>
          <p class="text-[11px] mt-0.5 font-medium" style="color:var(--color-primary)">
            Active on delivery routes
          </p>
        </div>
        <div
          class="w-10 h-10 rounded-xl flex items-center justify-center"
          style="background-color:var(--color-primary-pale); color:var(--color-primary)"
        >
          <MapPinIcon class="w-5 h-5" />
        </div>
      </div>

      <div class="card p-4 flex items-center justify-between">
        <div>
          <p class="text-xs font-medium uppercase tracking-wider" style="color:var(--text-muted)">Delivered Rate</p>
          <p class="text-2xl font-bold mt-1 text-emerald-600">
            {{ Number(summary.delivery_success_pct || 0).toFixed(1) }}%
          </p>
          <p class="text-[11px] mt-0.5" style="color:var(--text-muted)">
            {{ Number(summary.delivered_count || 0).toLocaleString() }} delivered • ৳{{ Number(summary.total_shipping_revenue || 0).toLocaleString() }} fees
          </p>
        </div>
        <div class="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
          <CheckCircleIcon class="w-5 h-5" />
        </div>
      </div>

      <div class="card p-4 flex items-center justify-between">
        <div>
          <p class="text-xs font-medium uppercase tracking-wider" style="color:var(--text-muted)">Overdue (&gt;48h)</p>
          <div class="flex items-center gap-2 mt-1">
            <p
              class="text-2xl font-bold"
              :class="Number(summary.overdue_48h_count || 0) > 0 ? 'text-rose-600' : ''"
              :style="Number(summary.overdue_48h_count || 0) === 0 ? { color: 'var(--text-primary)' } : {}"
            >
              {{ Number(summary.overdue_48h_count || 0).toLocaleString() }}
            </p>
            <button
              v-if="Number(summary.overdue_48h_count || 0) > 0"
              @click="toggleOverdueOnly"
              class="px-2 py-0.5 rounded-md bg-rose-50 border border-rose-200 text-rose-700 text-[11px] font-semibold hover:bg-rose-100"
            >
              {{ overdueOnly ? 'Show All' : 'Inspect' }}
            </button>
          </div>
          <p class="text-[11px] mt-0.5" style="color:var(--text-muted)">
            {{ Number(summary.exception_count || 0) }} failed/returned
          </p>
        </div>
        <div class="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
          <ExclamationTriangleIcon class="w-5 h-5" />
        </div>
      </div>
    </div>

    <!-- Bulk Action Banner -->
    <div
      v-if="selectedUuids.length > 0"
      class="card px-4 py-3 flex flex-wrap items-center justify-between gap-3"
      style="background-color:var(--color-primary-pale); border-color:color-mix(in srgb, var(--color-primary) 30%, transparent)"
    >
      <span class="text-xs font-semibold" style="color:var(--color-primary-dark, var(--color-primary))">
        {{ selectedUuids.length }} {{ selectedUuids.length === 1 ? 'shipment' : 'shipments' }} selected
      </span>
      <div class="flex items-center gap-2">
        <button
          @click="openBulkModal"
          class="btn-primary text-xs px-3 py-1.5"
        >
          Bulk Update Status
        </button>
        <button
          @click="selectedUuids = []"
          class="px-3 py-1.5 rounded-lg border bg-white text-xs font-medium transition-colors"
          style="border-color:color-mix(in srgb, var(--color-primary) 30%, transparent); color:var(--color-primary)"
        >
          Clear Selection
        </button>
      </div>
    </div>

    <!-- Shipments DataTable -->
    <DataTable
      :items="shipments"
      :columns="columns"
      :loading="loading"
      searchable
      :pagination="pagination"
      search-placeholder="Search tracking #, carrier code, order #, recipient or phone..."
      empty-icon="🚚"
      empty-text="No shipments match the current filters"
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
        <SelectBox
          v-model="courierFilter"
          :options="courierFilterOptions"
          placeholder="All Couriers"
          searchable
          size="md"
          @change="load(1)"
        />
        <SelectBox
          v-model="vendorFilter"
          :options="vendorFilterOptions"
          placeholder="All Vendors"
          searchable
          size="md"
          @change="load(1)"
        />
      </template>

      <template #actions>
        <button
          @click="openCreateModal"
          class="btn-primary text-xs px-3.5 py-2 inline-flex items-center gap-1.5"
        >
          <PlusIcon class="w-4 h-4" />
          New Shipment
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
          @click="refreshAll"
          class="px-3 py-2 rounded-lg border border-gray-300 text-gray-600 text-xs font-medium hover:bg-gray-50 transition-colors inline-flex items-center gap-1.5"
          title="Refresh"
        >
          <ArrowPathIcon class="w-4 h-4" />
          Refresh
        </button>
      </template>

      <template #default="{ item }">
        <!-- Tracking & Order -->
        <td class="table-cell align-top">
          <div class="flex items-start gap-2.5">
            <input
              type="checkbox"
              :value="item.uuid"
              v-model="selectedUuids"
              class="mt-1 w-4 h-4 rounded cursor-pointer"
              style="accent-color:var(--color-primary)"
            />
            <div class="min-w-0">
              <div class="flex items-center gap-1.5">
                <span class="font-mono text-xs font-bold" style="color:var(--text-primary)">
                  {{ item.tracking_number || 'Unassigned' }}
                </span>
                <span
                  v-if="item.is_overdue_48h"
                  class="px-1.5 py-0.5 rounded bg-rose-100 text-rose-700 text-[10px] font-bold"
                >
                  &gt;48h
                </span>
              </div>
              <p v-if="item.order" class="text-[11px] text-gray-600 mt-0.5">
                Order: <span class="font-semibold">{{ item.order.order_number }}</span>
              </p>
              <p v-if="item.vendor" class="text-[11px] font-medium truncate" style="color:var(--color-primary)">
                {{ item.vendor.shop_name }}
              </p>
              <p v-else class="text-[11px] text-slate-500">Platform Catalog</p>
            </div>
          </div>
        </td>

        <!-- Courier & Method -->
        <td class="table-cell align-top">
          <div v-if="item.courier" class="space-y-0.5">
            <p class="text-xs font-semibold" style="color:var(--text-primary)">
              {{ item.courier.display_name || item.courier.name }}
            </p>
            <p class="text-[11px] uppercase text-gray-500">
              {{ item.method }} • ৳{{ Number(item.shipping_cost || 0).toLocaleString() }}
            </p>
            <a
              v-if="item.tracking_url"
              :href="item.tracking_url"
              target="_blank"
              rel="noopener noreferrer"
              class="text-[11px] hover:underline inline-block font-medium"
              style="color:var(--color-primary)"
            >
              Track External ↗
            </a>
          </div>
          <div v-else class="space-y-1">
            <span class="inline-block px-2 py-0.5 rounded bg-amber-50 text-amber-800 text-[11px] font-semibold">
              No Courier
            </span>
            <p class="text-[11px] uppercase text-gray-500">{{ item.method }}</p>
          </div>
        </td>

        <!-- Recipient -->
        <td class="table-cell align-top max-w-[240px]">
          <p class="text-xs font-semibold truncate" style="color:var(--text-primary)">
            {{ item.recipient_name || '—' }}
          </p>
          <p class="text-[11px] text-gray-500">{{ item.recipient_phone || '—' }}</p>
          <p class="text-[11px] text-gray-500 line-clamp-2 mt-0.5">
            {{ item.recipient_address || '—' }}
          </p>
        </td>

        <!-- Status -->
        <td class="table-cell align-top">
          <StatusBadge :value="mapStatusBadge(item.status)" :label="formatStatus(item.status)" />
          <p class="text-[11px] text-gray-500 mt-1">
            {{ formatDateTime(item.delivered_at || item.shipped_at || item.created_at) }}
          </p>
        </td>

        <!-- Actions -->
        <td class="table-cell align-top text-right">
          <div class="inline-flex items-center justify-end gap-1.5">
            <Tooltip text="Tracking Timeline">
              <button
                @click="openDetailModal(item)"
                class="p-1.5 rounded-lg border border-gray-300 text-gray-600 hover:bg-gray-50 transition-colors"
              >
                <EyeIcon class="w-4 h-4" />
              </button>
            </Tooltip>

            <Tooltip text="Print AWB label">
              <button
                @click="printAwb(item)"
                :disabled="printBusy === `${item.uuid}:awb`"
                class="p-1.5 rounded-lg border border-gray-300 text-gray-600 hover:bg-gray-50 transition-colors disabled:opacity-40"
              >
                <PrinterIcon class="w-4 h-4" />
              </button>
            </Tooltip>

            <Tooltip text="Print packing slip">
              <button
                @click="printPackingSlip(item)"
                :disabled="printBusy === `${item.uuid}:slip`"
                class="p-1.5 rounded-lg border border-gray-300 text-gray-600 hover:bg-gray-50 transition-colors disabled:opacity-40"
              >
                <DocumentTextIcon class="w-4 h-4" />
              </button>
            </Tooltip>

            <Tooltip text="Assign Courier">
              <button
                @click="openAssignModal(item)"
                :disabled="isTerminalStatus(item.status)"
                class="px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-colors disabled:opacity-40"
                style="border-color:color-mix(in srgb, var(--color-primary) 30%, transparent); background-color:var(--color-primary-pale); color:var(--color-primary)"
              >
                Courier
              </button>
            </Tooltip>

            <Tooltip text="Update Status">
              <button
                @click="openStatusModal(item)"
                class="btn-primary text-xs px-2.5 py-1.5"
              >
                Status
              </button>
            </Tooltip>
          </div>
        </td>
      </template>
    </DataTable>

    <!-- Create Shipment Modal -->
    <Teleport to="body">
      <div v-if="createModal.show" class="fixed inset-0 z-[100] flex items-center justify-center p-4">
        <div class="absolute inset-0 bg-slate-900/55 backdrop-blur-sm" @click="createModal.show = false" />
        <div
          class="relative w-full max-w-lg bg-white rounded-2xl border border-slate-200 overflow-hidden"
          style="box-shadow: 0 24px 60px rgba(15, 23, 42, 0.25)"
        >
          <div class="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h3 class="text-base font-bold text-slate-900">Create Shipment from Order</h3>
              <p class="text-xs text-slate-500 mt-0.5">Generate a tracking record and initialize timeline</p>
            </div>
            <button @click="createModal.show = false" class="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100">
              <XMarkIcon class="w-5 h-5" />
            </button>
          </div>

          <form @submit.prevent="submitCreate" class="p-6 space-y-4 bg-white">
            <div>
              <label class="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">Order *</label>
              <SelectBox
                v-model="createModal.order_uuid"
                :options="orderOptions"
                placeholder="Select an order..."
                searchable
                full-width
              />
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label class="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">Courier</label>
                <SelectBox
                  v-model="createModal.courier_uuid"
                  :options="courierModalOptions"
                  placeholder="Assign later"
                  searchable
                  full-width
                />
              </div>
              <div>
                <label class="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">Method</label>
                <SelectBox
                  v-model="createModal.method"
                  :options="methodOptions"
                  full-width
                />
              </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label class="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">Tracking # (optional)</label>
                <input
                  v-model="createModal.tracking_number"
                  type="text"
                  placeholder="Auto-generated if empty"
                  class="input input-sm"
                />
              </div>
              <div>
                <label class="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">Weight (kg)</label>
                <input
                  v-model="createModal.weight"
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="0.50"
                  class="input input-sm"
                />
              </div>
            </div>

            <div>
              <label class="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">Internal Notes</label>
              <textarea
                v-model="createModal.notes"
                rows="2"
                placeholder="Fragile parcel / special handling instructions..."
                class="input input-sm"
              ></textarea>
            </div>

            <div class="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                @click="createModal.show = false"
                class="btn-ghost border text-xs"
                style="border-color:var(--border)"
              >
                Cancel
              </button>
              <button
                type="submit"
                :disabled="createModal.loading || !createModal.order_uuid"
                class="btn-primary text-xs px-5 py-2 disabled:opacity-50"
              >
                {{ createModal.loading ? 'Creating...' : 'Create Shipment' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </Teleport>

    <!-- Assign Courier Modal -->
    <Teleport to="body">
      <div v-if="assignModal.show" class="fixed inset-0 z-[100] flex items-center justify-center p-4">
        <div class="absolute inset-0 bg-slate-900/55 backdrop-blur-sm" @click="assignModal.show = false" />
        <div
          class="relative w-full max-w-md bg-white rounded-2xl border border-slate-200 overflow-hidden"
          style="box-shadow: 0 24px 60px rgba(15, 23, 42, 0.25)"
        >
          <div class="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h3 class="text-base font-bold text-slate-900">Assign Courier</h3>
              <p class="text-xs text-slate-500 mt-0.5 font-mono">{{ assignModal.item?.tracking_number || assignModal.item?.uuid }}</p>
            </div>
            <button @click="assignModal.show = false" class="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100">
              <XMarkIcon class="w-5 h-5" />
            </button>
          </div>

          <form @submit.prevent="submitAssign" class="p-6 space-y-4 bg-white">
            <div>
              <label class="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">Courier Partner *</label>
              <SelectBox
                v-model="assignModal.courier_uuid"
                :options="courierModalOptions.filter(o => o.value !== '')"
                placeholder="Select courier..."
                searchable
                full-width
              />
            </div>

            <div>
              <label class="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">Tracking Number</label>
              <input
                v-model="assignModal.tracking_number"
                type="text"
                placeholder="Leave blank to keep or auto-generate"
                class="input input-sm"
              />
            </div>

            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">Carrier Code</label>
                <input
                  v-model="assignModal.carrier_tracking_code"
                  type="text"
                  placeholder="Optional waybill #"
                  class="input input-sm"
                />
              </div>
              <div>
                <label class="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">Shipping Cost (৳)</label>
                <input
                  v-model="assignModal.shipping_cost"
                  type="number"
                  step="0.01"
                  min="0"
                  class="input input-sm"
                />
              </div>
            </div>

            <div class="flex items-center justify-end gap-2 pt-2">
              <button type="button" @click="assignModal.show = false" class="btn-ghost border text-xs" style="border-color:var(--border)">
                Cancel
              </button>
              <button
                type="submit"
                :disabled="assignModal.loading || !assignModal.courier_uuid"
                class="btn-primary text-xs px-5 py-2 disabled:opacity-50"
              >
                {{ assignModal.loading ? 'Saving...' : 'Assign Courier' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </Teleport>

    <!-- Update Status Modal (single or bulk) -->
    <Teleport to="body">
      <div v-if="statusModal.show" class="fixed inset-0 z-[100] flex items-center justify-center p-4">
        <div class="absolute inset-0 bg-slate-900/55 backdrop-blur-sm" @click="statusModal.show = false" />
        <div
          class="relative w-full max-w-md bg-white rounded-2xl border border-slate-200 overflow-hidden"
          style="box-shadow: 0 24px 60px rgba(15, 23, 42, 0.25)"
        >
          <div class="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h3 class="text-base font-bold text-slate-900">
                {{ statusModal.isBulk ? `Bulk Update (${selectedUuids.length} Shipments)` : 'Update Shipment Status' }}
              </h3>
              <p v-if="!statusModal.isBulk" class="text-xs text-slate-500 mt-0.5 font-mono">
                {{ statusModal.item?.tracking_number || statusModal.item?.uuid }}
              </p>
            </div>
            <button @click="statusModal.show = false" class="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100">
              <XMarkIcon class="w-5 h-5" />
            </button>
          </div>

          <form @submit.prevent="submitStatus" class="p-6 space-y-4 bg-white">
            <div>
              <label class="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">New Status *</label>
              <SelectBox
                v-model="statusModal.status"
                :options="statusModalOptions"
                full-width
              />
            </div>

            <div>
              <label class="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">Current Hub / Location</label>
              <input
                v-model="statusModal.location"
                type="text"
                placeholder="e.g. Dhaka Central Sorting Hub"
                class="input input-sm"
              />
            </div>

            <div>
              <label class="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">Tracking Note</label>
              <textarea
                v-model="statusModal.description"
                rows="3"
                placeholder="e.g. Arrived at destination hub, out for delivery today."
                class="input input-sm"
              ></textarea>
            </div>

            <div class="flex items-center justify-end gap-2 pt-2">
              <button type="button" @click="statusModal.show = false" class="btn-ghost border text-xs" style="border-color:var(--border)">
                Cancel
              </button>
              <button
                type="submit"
                :disabled="statusModal.loading || !statusModal.status"
                class="btn-primary text-xs px-5 py-2 disabled:opacity-50"
              >
                {{ statusModal.loading ? 'Updating...' : 'Save Status' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </Teleport>

    <!-- Shipment Detail & Timeline Modal -->
    <Teleport to="body">
      <div v-if="detailModal.show" class="fixed inset-0 z-[100] flex items-center justify-center p-4">
        <div class="absolute inset-0 bg-slate-900/55 backdrop-blur-sm" @click="detailModal.show = false" />
        <div
          class="relative w-full max-w-2xl bg-white rounded-2xl border border-slate-200 overflow-hidden max-h-[88vh] flex flex-col"
          style="box-shadow: 0 24px 60px rgba(15, 23, 42, 0.25)"
        >
          <div class="px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0">
            <div>
              <h3 class="text-base font-bold text-slate-900">Shipment Details &amp; Tracking Timeline</h3>
              <p class="text-xs text-slate-500 mt-0.5 font-mono">
                {{ detailModal.data?.tracking_number || detailModal.data?.uuid }}
              </p>
            </div>
            <button @click="detailModal.show = false" class="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100">
              <XMarkIcon class="w-5 h-5" />
            </button>
          </div>

          <div class="p-6 overflow-y-auto space-y-5 bg-white">
            <div v-if="detailModal.loading" class="py-8 text-center text-xs text-slate-500">
              Loading timeline...
            </div>
            <template v-else-if="detailModal.data">
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div class="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-1">
                  <p class="text-[10px] font-bold uppercase tracking-wider text-slate-500">Recipient</p>
                  <p class="font-bold text-slate-900">{{ detailModal.data.recipient_name || '—' }}</p>
                  <p class="text-slate-600">{{ detailModal.data.recipient_phone || '—' }}</p>
                  <p class="text-slate-600">{{ detailModal.data.recipient_address || '—' }}</p>
                </div>
                <div class="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-1">
                  <p class="text-[10px] font-bold uppercase tracking-wider text-slate-500">Logistics Summary</p>
                  <p class="font-bold text-slate-900">
                    {{ detailModal.data.courier?.display_name || detailModal.data.courier?.name || 'Courier Unassigned' }}
                  </p>
                  <p class="text-slate-600">
                    Method: <span class="uppercase font-medium">{{ detailModal.data.method }}</span> • Cost: ৳{{ Number(detailModal.data.shipping_cost || 0).toLocaleString() }}
                  </p>
                  <p class="text-slate-600">
                    Order: <span class="font-semibold">{{ detailModal.data.order?.order_number || '—' }}</span>
                  </p>
                </div>
              </div>

              <div class="space-y-3">
                <h4 class="text-xs font-bold uppercase tracking-wider text-slate-700">Tracking History</h4>
                <div v-if="!(detailModal.data.tracking_histories || []).length" class="text-xs text-slate-500">
                  No tracking checkpoints recorded yet.
                </div>
                <div v-else class="space-y-3 border-l-2 border-slate-200 pl-4 ml-2">
                  <div
                    v-for="ev in detailModal.data.tracking_histories"
                    :key="ev.uuid"
                    class="relative space-y-0.5"
                  >
                    <span class="absolute -left-[21px] top-1 w-2.5 h-2.5 rounded-full ring-4 ring-white" style="background-color:var(--color-primary)"></span>
                    <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span class="font-bold text-slate-900 uppercase">{{ formatStatus(ev.status) }}</span>
                      <span class="text-[11px] text-slate-500">{{ formatDateTime(ev.tracked_at) }}</span>
                    </div>
                    <p class="text-xs text-slate-700">{{ ev.description }}</p>
                    <p v-if="ev.location" class="text-[11px] text-slate-500">Location: {{ ev.location }}</p>
                  </div>
                </div>
              </div>
            </template>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { useToast } from 'vue-toastification'
import BreadcrumbHeader from '@ecom/ui/components/BreadcrumbHeader.vue'
import DataTable from '@ecom/ui/components/DataTable.vue'
import SelectBox from '@ecom/ui/components/SelectBox.vue'
import StatusBadge from '@ecom/ui/components/StatusBadge.vue'
import Tooltip from '@ecom/ui/components/Tooltip.vue'
import { useCsvExport } from '@ecom/ui/composables/useCsvExport'
import { useDocumentDownload } from '@ecom/ui/composables/useDocumentDownload'
import { shippingApi, orderApi, vendorApi } from '@/api'
import { Download } from 'lucide-vue-next'
import {
  TruckIcon,
  MapPinIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon,
  PlusIcon,
  ArrowPathIcon,
  EyeIcon,
  PrinterIcon,
  DocumentTextIcon,
  XMarkIcon,
} from '@heroicons/vue/24/outline'

const toast = useToast()
const { exportToCsv } = useCsvExport()
const { downloadDocument } = useDocumentDownload()
const printBusy = ref('')

const shipments = ref([])
const couriers = ref([])
const vendors = ref([])
const orders = ref([])
const pagination = ref(null)
const loading = ref(true)

const search = ref('')
const statusFilter = ref('all')
const courierFilter = ref('')
const vendorFilter = ref('')
const overdueOnly = ref(false)
const selectedUuids = ref([])

const summary = ref({
  total_shipments: 0,
  pending_count: 0,
  processing_count: 0,
  in_transit_count: 0,
  delivered_count: 0,
  exception_count: 0,
  overdue_48h_count: 0,
  delivery_success_pct: 0,
  total_shipping_revenue: 0,
})

const createModal = reactive({
  show: false,
  loading: false,
  order_uuid: '',
  courier_uuid: '',
  method: 'standard',
  tracking_number: '',
  weight: '',
  notes: '',
})

const assignModal = reactive({
  show: false,
  loading: false,
  item: null,
  courier_uuid: '',
  tracking_number: '',
  carrier_tracking_code: '',
  shipping_cost: '',
})

const statusModal = reactive({
  show: false,
  loading: false,
  isBulk: false,
  item: null,
  status: 'processing',
  location: '',
  description: '',
})

const detailModal = reactive({
  show: false,
  loading: false,
  data: null,
})

const breadcrumbItems = computed(() => [
  { label: 'Shipping & Logistics', to: '/shipping/shipments', icon: TruckIcon },
  { label: 'Shipments Monitor', icon: TruckIcon },
])

const statusOptions = [
  { value: 'all', label: 'All Statuses' },
  { value: 'pending', label: 'Pending' },
  { value: 'processing', label: 'Processing' },
  { value: 'picked_up', label: 'Picked Up' },
  { value: 'in_transit', label: 'In Transit' },
  { value: 'out_for_delivery', label: 'Out for Delivery' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'failed', label: 'Failed' },
  { value: 'returned', label: 'Returned' },
  { value: 'cancelled', label: 'Cancelled' },
]

const statusModalOptions = statusOptions.filter(o => o.value !== 'all')

const methodOptions = [
  { value: 'standard', label: 'Standard' },
  { value: 'express', label: 'Express' },
  { value: 'same_day', label: 'Same Day' },
  { value: 'overnight', label: 'Overnight' },
  { value: 'freight', label: 'Freight' },
]

const courierFilterOptions = computed(() => [
  { value: '', label: 'All Couriers' },
  ...couriers.value.map(c => ({ value: c.uuid, label: c.display_name || c.name })),
])

const courierModalOptions = computed(() => [
  { value: '', label: 'Assign Later' },
  ...couriers.value.filter(c => c.is_active).map(c => ({ value: c.uuid, label: c.display_name || c.name })),
])

const vendorFilterOptions = computed(() => [
  { value: '', label: 'All Vendors' },
  ...vendors.value.map(v => ({ value: v.uuid, label: v.shop_name })),
])

const orderOptions = computed(() =>
  orders.value.map(o => ({
    value: o.uuid,
    label: `${o.order_number} — ${o.shipping_name || o.customer?.name || 'Customer'} (৳${Number(o.total_amount || 0).toLocaleString()})`,
  }))
)

const columns = [
  { key: 'tracking', label: 'Tracking & Order', class: 'w-60' },
  { key: 'courier', label: 'Courier & Method', class: 'w-48' },
  { key: 'recipient', label: 'Recipient' },
  { key: 'status', label: 'Status', class: 'w-40' },
  { key: 'actions', label: 'Actions', class: 'w-64 text-right' },
]

function mapStatusBadge(status) {
  if (status === 'delivered') return 'approved'
  if (['failed', 'returned', 'cancelled'].includes(status)) return 'rejected'
  if (['in_transit', 'out_for_delivery', 'picked_up', 'processing'].includes(status)) return 'active'
  return 'pending'
}

function formatStatus(status) {
  return String(status || '').replace(/_/g, ' ')
}

function isTerminalStatus(status) {
  return ['delivered', 'returned', 'cancelled'].includes(status)
}

function formatDateTime(iso) {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

async function loadSummary() {
  try {
    const { data } = await shippingApi.summary()
    if (data.data) summary.value = data.data
  } catch {
    // Non-blocking KPI refresh
  }
}

async function loadOptions() {
  try {
    const [cRes, vRes] = await Promise.allSettled([
      shippingApi.couriers({ per_page: 100 }),
      vendorApi.list({ per_page: 100 }),
    ])
    if (cRes.status === 'fulfilled') couriers.value = cRes.value.data?.data || []
    if (vRes.status === 'fulfilled') vendors.value = vRes.value.data?.data || []
  } catch {
    // Ignore optional filter preload failures
  }
}

async function load(page = 1) {
  loading.value = true
  try {
    const { data } = await shippingApi.shipments({
      search: search.value || undefined,
      status: statusFilter.value !== 'all' ? statusFilter.value : undefined,
      courier_uuid: courierFilter.value || undefined,
      vendor_uuid: vendorFilter.value || undefined,
      overdue_48h: overdueOnly.value ? 1 : undefined,
      page,
      per_page: 20,
    })

    shipments.value = data.data || []
    pagination.value = data.pagination || data.meta || null
  } catch (err) {
    toast.error(err?.response?.data?.message || 'Failed to load shipments')
  } finally {
    loading.value = false
  }
}

async function refreshAll() {
  await Promise.all([loadSummary(), load(pagination.value?.current_page || 1)])
}

function toggleOverdueOnly() {
  overdueOnly.value = !overdueOnly.value
  load(1)
}

async function openCreateModal() {
  createModal.order_uuid = ''
  createModal.courier_uuid = ''
  createModal.method = 'standard'
  createModal.tracking_number = ''
  createModal.weight = ''
  createModal.notes = ''
  createModal.show = true

  if (!orders.value.length) {
    try {
      const { data } = await orderApi.list({ per_page: 50 })
      orders.value = data.data || []
    } catch {
      orders.value = []
    }
  }
}

async function submitCreate() {
  if (!createModal.order_uuid) return
  createModal.loading = true
  try {
    await shippingApi.createShipment({
      order_uuid: createModal.order_uuid,
      courier_uuid: createModal.courier_uuid || undefined,
      method: createModal.method,
      tracking_number: createModal.tracking_number || undefined,
      weight: createModal.weight !== '' ? Number(createModal.weight) : undefined,
      notes: createModal.notes || undefined,
    })
    toast.success('Shipment created successfully')
    createModal.show = false
    await refreshAll()
  } catch (err) {
    toast.error(err?.response?.data?.message || 'Failed to create shipment')
  } finally {
    createModal.loading = false
  }
}

function openAssignModal(item) {
  assignModal.item = item
  assignModal.courier_uuid = item.courier_uuid || ''
  assignModal.tracking_number = item.tracking_number || ''
  assignModal.carrier_tracking_code = item.carrier_tracking_code || ''
  assignModal.shipping_cost = item.shipping_cost ?? ''
  assignModal.show = true
}

async function submitAssign() {
  if (!assignModal.item || !assignModal.courier_uuid) return
  assignModal.loading = true
  try {
    await shippingApi.assignCourier(assignModal.item.uuid, {
      courier_uuid: assignModal.courier_uuid,
      tracking_number: assignModal.tracking_number || undefined,
      carrier_tracking_code: assignModal.carrier_tracking_code || undefined,
      shipping_cost: assignModal.shipping_cost !== '' ? Number(assignModal.shipping_cost) : undefined,
    })
    toast.success('Courier assigned successfully')
    assignModal.show = false
    await refreshAll()
  } catch (err) {
    toast.error(err?.response?.data?.message || 'Failed to assign courier')
  } finally {
    assignModal.loading = false
  }
}

function openStatusModal(item) {
  statusModal.isBulk = false
  statusModal.item = item
  statusModal.status = item.status
  statusModal.location = ''
  statusModal.description = ''
  statusModal.show = true
}

function openBulkModal() {
  statusModal.isBulk = true
  statusModal.item = null
  statusModal.status = 'in_transit'
  statusModal.location = ''
  statusModal.description = ''
  statusModal.show = true
}

async function submitStatus() {
  statusModal.loading = true
  try {
    if (statusModal.isBulk) {
      const { data } = await shippingApi.bulkShipmentStatus({
        shipment_uuids: selectedUuids.value,
        status: statusModal.status,
        location: statusModal.location || undefined,
        description: statusModal.description || undefined,
      })
      const report = data.data || {}
      toast.success(`Updated ${report.updated_count || 0} shipments${report.skipped_count ? ` (${report.skipped_count} skipped)` : ''}`)
      selectedUuids.value = []
    } else if (statusModal.item) {
      await shippingApi.updateShipmentStatus(statusModal.item.uuid, {
        status: statusModal.status,
        location: statusModal.location || undefined,
        description: statusModal.description || undefined,
      })
      toast.success('Shipment status updated')
    }
    statusModal.show = false
    await refreshAll()
  } catch (err) {
    toast.error(err?.response?.data?.message || 'Status update failed')
  } finally {
    statusModal.loading = false
  }
}

async function openDetailModal(item) {
  detailModal.data = item
  detailModal.show = true
  detailModal.loading = true
  try {
    const { data } = await shippingApi.showShipment(item.uuid)
    detailModal.data = data.data || item
  } catch {
    // Keep basic row snapshot if timeline fetch fails
  } finally {
    detailModal.loading = false
  }
}

async function printAwb(item) {
  printBusy.value = `${item.uuid}:awb`
  try {
    await downloadDocument(
      () => shippingApi.shipmentAwb(item.uuid),
      `AWB-${item.tracking_number || 'label'}.pdf`
    )
  } finally {
    printBusy.value = ''
  }
}

async function printPackingSlip(item) {
  printBusy.value = `${item.uuid}:slip`
  try {
    await downloadDocument(
      () => shippingApi.shipmentPackingSlip(item.uuid),
      `PACKING-SLIP-${item.tracking_number || 'document'}.pdf`
    )
  } finally {
    printBusy.value = ''
  }
}

function exportCsv() {
  if (!shipments.value.length) return toast.warning('Nothing to export')
  const rows = shipments.value.map(s => ({
    Tracking: s.tracking_number || '',
    Order: s.order?.order_number || '',
    Vendor: s.vendor?.shop_name || 'Platform Catalog',
    Courier: s.courier?.name || 'Unassigned',
    Method: s.method || '',
    Cost: s.shipping_cost || 0,
    Recipient: s.recipient_name || '',
    Phone: s.recipient_phone || '',
    Status: s.status || '',
    CreatedAt: s.created_at || '',
  }))
  exportToCsv('admin_shipments.csv', rows)
}

onMounted(async () => {
  await Promise.all([loadSummary(), loadOptions(), load(1)])
})
</script>
