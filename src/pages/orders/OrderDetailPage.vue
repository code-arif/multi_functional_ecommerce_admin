<template>
    <div>
        <BreadcrumbHeader :items="breadcrumbItems" />

        <div v-if="loading" class="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div v-for="i in 4" :key="i" class="skeleton h-40 rounded-xl" />
        </div>

        <div v-else-if="order" class="space-y-6">
            <!-- Status Bar -->
            <div class="card p-5 flex flex-wrap items-center gap-4">
                <div class="flex items-center gap-3 flex-1">
                    <StatusBadge :value="order.status" class="text-sm px-3 py-1.5" />
                    <span style="color:var(--text-muted)">→</span>
                    <div class="flex items-center gap-2">
                        <SelectBox v-model="newStatus" :options="statusSelectOptions" size="sm" class="w-36" />
                        <input v-model="statusComment" class="input-sm w-48" placeholder="Optional note..." />
                        <button @click="updateStatus" :disabled="updatingStatus || newStatus === order.status"
                            class="btn-primary text-xs py-1.5 px-3">
                            {{ updatingStatus ? 'Updating...' : 'Update' }}
                        </button>
                        <button
                            v-if="['pending', 'confirmed', 'processing', 'ready_to_ship'].includes(order.status)"
                            @click="openDispatchModal = true"
                            class="btn-secondary text-xs py-1.5 px-3"
                        >
                            Dispatch Courier
                        </button>
                    </div>
                </div>
                <div class="flex items-center gap-3 ml-auto">
                    <div class="text-right">
                        <p class="text-xs" style="color:var(--text-muted)">Payment</p>
                        <StatusBadge :value="order.payment_status" />
                    </div>
                    <div class="text-right">
                        <p class="text-xs" style="color:var(--text-muted)">Total</p>
                        <p class="font-black text-lg" style="color:var(--color-primary)">৳{{ Number(order.total_amount).toLocaleString() }}
                        </p>
                    </div>
                </div>
            </div>

            <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <!-- Order Items (left 2/3) -->
                <div class="lg:col-span-2 space-y-5">
                    <div class="card overflow-hidden">
                        <div class="p-4 border-b" style="border-color:var(--border)">
                            <h3 class="font-bold text-sm" style="color:var(--text-primary)">Items Ordered</h3>
                        </div>
                        <table class="w-full">
                            <tbody>
                                <tr v-for="item in order.items" :key="item.id" class="table-row">
                                    <td class="table-cell">
                                        <div class="flex items-center gap-3">
                                            <img v-if="item.product_image" :src="`/storage/${item.product_image}`"
                                                class="w-12 h-12 rounded-lg object-cover shrink-0" style="background-color:var(--border-light)" />
                                            <div v-else
                                                class="w-12 h-12 rounded-lg flex items-center justify-center shrink-0" style="background-color:var(--border-light)">
                                                <Package class="w-5 h-5" style="color:var(--text-muted)" />
                                            </div>
                                            <div>
                                                <p class="font-semibold text-sm" style="color:var(--text-primary)">{{ item.product_name }}
                                                </p>
                                                <p v-if="item.product_sku" class="text-xs" style="color:var(--text-muted)">SKU: {{
                                                    item.product_sku }}</p>
                                                <p v-if="item.variant_attributes" class="text-xs" style="color:var(--text-secondary)">
                                                    {{Object.entries(item.variant_attributes || {}).map(([k, v]) =>
                                                        `${k}:
                                                    ${v}`).join(', ')}}
                                                </p>
                                            </div>
                                        </div>
                                    </td>
                                    <td class="table-cell text-center text-sm" style="color:var(--text-secondary)">× {{ item.quantity }}</td>
                                    <td class="table-cell text-right font-semibold" style="color:var(--text-primary)">৳{{
                                        Number(item.subtotal).toLocaleString() }}</td>
                                </tr>
                            </tbody>
                        </table>
                        <!-- Totals -->
                        <div class="p-4 border-t space-y-2" style="border-color:var(--border);color:var(--text-secondary)">
                            <div class="flex justify-between text-sm"><span>Subtotal</span><span style="color:var(--text-primary)">৳{{
                                Number(order.subtotal).toLocaleString() }}</span></div>
                            <div v-if="order.discount_amount > 0" class="flex justify-between text-sm" style="color:var(--success)">
                                <span>Discount{{ order.coupon_code ? ` (${order.coupon_code})` : '' }}</span><span>−৳{{
                                    Number(order.discount_amount).toLocaleString() }}</span>
                            </div>
                            <div class="flex justify-between text-sm"><span>Shipping</span><span>{{
                                order.shipping_charge > 0 ? `৳${Number(order.shipping_charge).toLocaleString()}` :
                                    'FREE' }}</span></div>
                            <div class="flex justify-between font-black pt-2 border-t" style="border-color:var(--border);color:var(--text-primary)">
                                <span>Total</span><span style="color:var(--color-primary)">৳{{
                                    Number(order.total_amount).toLocaleString() }}</span>
                            </div>
                        </div>
                    </div>

                    <!-- Tracking -->
                    <div class="card p-5">
                        <h3 class="font-bold text-sm mb-4" style="color:var(--text-primary)">Shipping & Tracking</h3>
                        <div class="grid grid-cols-2 gap-3">
                            <div>
                                <label class="label">Tracking Number</label>
                                <input v-model="trackingNumber" class="input" placeholder="e.g. BD123456789" />
                            </div>
                            <div>
                                <label class="label">Shipping Carrier</label>
                                <input v-model="shippingCarrier" class="input" placeholder="e.g. Sundarban Courier" />
                            </div>
                        </div>
                        <div class="mt-3"><label class="label">Admin Note</label>
                            <textarea v-model="adminNote" rows="2" class="input" placeholder="Internal note..." />
                        </div>
                        <button @click="saveTracking" :disabled="savingTracking" class="btn-primary mt-3 text-sm">
                            {{ savingTracking ? 'Saving...' : 'Save Tracking Info' }}
                        </button>

                        <!-- Linked Courier Shipments & Tracking Timeline -->
                        <div v-if="order.shipments && order.shipments.length" class="mt-5 pt-4 border-t space-y-3" style="border-color:var(--border)">
                            <p class="text-xs font-bold uppercase tracking-wider" style="color:var(--text-muted)">
                                Linked Shipments ({{ order.shipments.length }})
                            </p>
                            <div v-for="shipment in order.shipments" :key="shipment.uuid"
                                class="p-3.5 rounded-lg border space-y-2 text-xs"
                                style="border-color:var(--border); background-color:var(--border-light)">
                                <div class="flex flex-wrap items-center justify-between gap-2">
                                    <div>
                                        <span class="font-mono font-bold" style="color:var(--text-primary)">{{ shipment.tracking_number }}</span>
                                        <span class="ml-2" style="color:var(--text-muted)">
                                            {{ shipment.courier?.display_name || shipment.courier?.name || 'Courier' }}
                                            <template v-if="shipment.warehouse"> • Hub: {{ shipment.warehouse.name }}</template>
                                        </span>
                                    </div>
                                    <div class="flex items-center gap-2">
                                        <StatusBadge :value="shipment.status" />
                                        <a v-if="shipment.tracking_url" :href="shipment.tracking_url" target="_blank" rel="noopener"
                                            class="font-semibold underline" style="color:var(--color-primary)">
                                            Track Link
                                        </a>
                                    </div>
                                </div>
                                <div v-if="shipment.tracking_histories && shipment.tracking_histories.length" class="space-y-1.5 pt-2 border-t"
                                    style="border-color:var(--border)">
                                    <div v-for="(th, idx) in shipment.tracking_histories" :key="idx" class="flex items-start gap-2">
                                        <span class="w-2 h-2 rounded-full mt-1 shrink-0"
                                            :style="{ backgroundColor: idx === 0 ? 'var(--color-primary)' : 'var(--text-muted)' }"></span>
                                        <div>
                                            <span class="font-semibold capitalize" style="color:var(--text-primary)">{{ String(th.status || '').replace(/_/g, ' ') }}</span>
                                            <span v-if="th.location" style="color:var(--text-muted)"> ({{ th.location }})</span>
                                            <p v-if="th.description" style="color:var(--text-secondary)">{{ th.description }}</p>
                                            <p class="text-[11px]" style="color:var(--text-muted)">{{ formatDate(th.tracked_at) }}</p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- Fulfillment Packages & SLA -->
                    <div v-if="(order.packages && order.packages.length > 0) || order.warehouse || order.sla" class="card p-5 space-y-3">
                        <div class="flex flex-wrap items-center justify-between gap-2">
                            <h3 class="font-bold text-sm" style="color:var(--text-primary)">Warehouse Fulfillment &amp; SLA</h3>
                            <span v-if="order.sla?.is_sla_breached"
                                class="text-[11px] font-bold px-2 py-0.5 rounded-full"
                                style="background-color: color-mix(in srgb, var(--danger) 15%, transparent); color: var(--danger)">
                                SLA Breached
                            </span>
                        </div>
                        <div class="text-xs space-y-1" style="color:var(--text-secondary)">
                            <p v-if="order.warehouse">Assigned Warehouse: <strong>{{ order.warehouse.name }}</strong> ({{ order.warehouse.code }})</p>
                            <p v-if="order.sla?.ship_deadline_at">Ship Deadline: <strong>{{ formatDate(order.sla.ship_deadline_at) }}</strong></p>
                        </div>
                        <div v-if="order.packages && order.packages.length" class="grid grid-cols-1 md:grid-cols-2 gap-2.5 pt-1">
                            <div v-for="pkg in order.packages" :key="pkg.uuid" class="p-3 rounded-lg border text-xs"
                                style="border-color: var(--border); background-color: var(--border-light)">
                                <div class="flex items-center justify-between mb-1">
                                    <span class="font-mono font-bold">{{ pkg.package_number }}</span>
                                    <StatusBadge :value="pkg.status" />
                                </div>
                                <p>{{ pkg.warehouse?.name || 'Main Warehouse' }} • {{ pkg.tracking_number || 'No AWB' }}</p>
                            </div>
                        </div>
                    </div>

                    <!-- Status History -->
                    <div class="card p-5">
                        <h3 class="font-bold text-sm mb-4" style="color:var(--text-primary)">Status History</h3>
                        <div class="space-y-3">
                            <div v-for="h in order.status_histories || []" :key="h.uuid || h.created_at"
                                class="flex items-start gap-3">
                                <div class="w-2 h-2 rounded-full mt-1.5 shrink-0" style="background-color:var(--color-primary)" />
                                <div>
                                    <p class="text-sm font-semibold" style="color:var(--text-primary)">
                                        <span v-if="h.old_status">{{ h.old_status }} → </span>{{ h.new_status }}
                                    </p>
                                    <p v-if="h.notes" class="text-xs" style="color:var(--text-secondary)">{{ h.notes }}</p>
                                    <p class="text-[11px]" style="color:var(--text-muted)">{{ formatDate(h.created_at) }}</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Right sidebar: customer + shipping -->
                <div class="space-y-5">
                    <div class="card p-5">
                        <h3 class="font-bold text-sm mb-3" style="color:var(--text-primary)">Customer</h3>

                        <div class="text-sm space-y-2" style="color:var(--text-secondary)">
                            <p class="font-semibold" style="color:var(--text-primary)">{{ order.shipping_address?.name || order.user?.name }}</p>

                            <p v-if="order.shipping_address?.email || order.user?.email" class="flex items-center gap-2">
                                <Mail class="w-4 h-4" style="color:var(--text-muted)" />
                                {{ order.shipping_address?.email || order.user?.email }}
                            </p>

                            <p class="flex items-center gap-2">
                                <Phone class="w-4 h-4" style="color:var(--text-muted)" />
                                {{ order.shipping_address?.phone || order.user?.phone }}
                            </p>

                            <div v-if="order.user" class="pt-2 border-t mt-2" style="border-color:var(--border)">
                                <p class="text-xs mb-2" style="color:var(--text-muted)">Account</p>

                                <router-link :to="`/users/${order.user.uuid || order.user.id}`"
                                    class="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg border transition-all duration-200"
                                    style="border-color: var(--color-primary-light); color: var(--color-primary); background-color: var(--color-primary-pale)">
                                    View Customer
                                    <ArrowRight class="w-4 h-4" />
                                </router-link>
                            </div>
                        </div>
                    </div>
                    <div class="card p-5">
                        <h3 class="font-bold text-sm mb-3" style="color:var(--text-primary)">Shipping Address</h3>
                        <address class="not-italic text-sm space-y-1" style="color:var(--text-secondary)">
                            <p>{{ order.shipping_address?.address_line1 }}</p>
                            <p v-if="order.shipping_address?.address_line2">{{ order.shipping_address.address_line2 }}
                            </p>
                            <p>{{ order.shipping_address?.city }}<span v-if="order.shipping_address?.state">, {{
                                order.shipping_address.state }}</span></p>
                            <p>{{ order.shipping_address?.country }}</p>
                        </address>
                    </div>
                    <div class="card p-5">
                        <h3 class="font-bold text-sm mb-3" style="color:var(--text-primary)">Payment</h3>
                        <div class="text-sm space-y-1.5">
                            <div class="flex justify-between"><span style="color:var(--text-muted)">Method</span><span
                                    class="font-semibold uppercase" style="color:var(--text-primary)">{{ order.payment_method }}</span></div>
                            <div class="flex justify-between"><span style="color:var(--text-muted)">Status</span>
                                <StatusBadge :value="order.payment_status" />
                            </div>
                            <div v-if="order.payment?.transaction_id" class="flex justify-between"><span
                                    style="color:var(--text-muted)">TXN ID</span><span class="text-xs font-mono" style="color:var(--text-primary)">{{
                                        order.payment.transaction_id }}</span></div>
                        </div>
                    </div>
                </div>
            </div>
        </div>

        <!-- Admin Dispatch Courier Modal -->
        <div v-if="openDispatchModal" class="fixed inset-0 z-[100] flex items-center justify-center p-4"
            style="background-color: rgba(0,0,0,0.5)" @click.self="openDispatchModal = false">
            <form @submit.prevent="submitDispatch" class="w-full max-w-lg rounded-xl border p-6 space-y-4"
                style="background-color: var(--surface); border-color: var(--border)">
                <div>
                    <h3 class="font-bold text-base" style="color:var(--text-primary)">Dispatch Courier &amp; Create Shipment</h3>
                    <p class="text-xs mt-0.5" style="color:var(--text-muted)">
                        Packs order #{{ order?.order_number }}, creates courier shipment &amp; sets status Ready to Ship.
                    </p>
                </div>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                        <label class="label">Courier Partner *</label>
                        <SelectBox v-model="dispatchForm.courier_uuid" :options="courierOptions" placeholder="Select courier..." searchable full-width />
                    </div>
                    <div>
                        <label class="label">Dispatch Warehouse</label>
                        <SelectBox v-model="dispatchForm.warehouse_uuid" :options="warehouseOptions" placeholder="Order warehouse..." searchable full-width />
                    </div>
                </div>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                        <label class="label">Tracking / AWB #</label>
                        <input v-model="dispatchForm.tracking_number" class="input" placeholder="Auto-generated if empty" />
                    </div>
                    <div>
                        <label class="label">Weight (kg)</label>
                        <input v-model.number="dispatchForm.weight" type="number" step="0.01" min="0" class="input" placeholder="0.50" />
                    </div>
                </div>
                <label class="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer" style="color:var(--text-primary)">
                    <input type="checkbox" v-model="dispatchForm.schedule_pickup" class="w-4 h-4 rounded" style="accent-color: var(--color-primary)" />
                    <span>Schedule courier pickup automatically</span>
                </label>
                <div v-if="dispatchForm.schedule_pickup" class="grid grid-cols-3 gap-2.5 p-3 rounded-lg border"
                    style="border-color:var(--border); background-color:var(--border-light)">
                    <div>
                        <label class="label">Pickup Date</label>
                        <input v-model="dispatchForm.pickup_date" type="date" class="input" required />
                    </div>
                    <div>
                        <label class="label">From</label>
                        <input v-model="dispatchForm.pickup_time_from" type="time" class="input" required />
                    </div>
                    <div>
                        <label class="label">To</label>
                        <input v-model="dispatchForm.pickup_time_to" type="time" class="input" required />
                    </div>
                </div>
                <div class="flex justify-end gap-2 pt-2">
                    <button type="button" @click="openDispatchModal = false" class="btn-secondary text-xs py-2 px-4">Cancel</button>
                    <button type="submit" :disabled="dispatching" class="btn-primary text-xs py-2 px-4">
                        {{ dispatching ? 'Dispatching...' : 'Confirm Dispatch' }}
                    </button>
                </div>
            </form>
        </div>
    </div>
</template>
<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { useToast } from 'vue-toastification'
import BreadcrumbHeader from '@ecom/ui/components/BreadcrumbHeader.vue'
import StatusBadge from '@ecom/ui/components/StatusBadge.vue'
import SelectBox from '@ecom/ui/components/SelectBox.vue'
import { orderApi } from '@/api'
import { shippingApi } from '@/api/shipping'
import { adminInventoryApi } from '@/api/inventory'

import {
    ArrowRight,
    Mail,
    Phone,
    Package
} from 'lucide-vue-next'
import { ClipboardDocumentListIcon } from '@heroicons/vue/24/outline'

const route = useRoute(), toast = useToast()
const order = ref(null), loading = ref(true)

const breadcrumbItems = computed(() => [
  { label: 'Orders', to: '/orders', icon: ClipboardDocumentListIcon },
  { label: order.value ? '#ORD-' + String(order.value.order_number) : 'Loading...' }
])

const statusSelectOptions = [
  { value: 'pending', label: 'Pending' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'processing', label: 'Packing / Processing' },
  { value: 'ready_to_ship', label: 'Ready to Ship' },
  { value: 'shipped', label: 'Shipped' },
  { value: 'out_for_delivery', label: 'Out for Delivery' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'failed_delivery', label: 'Failed Delivery' },
  { value: 'returned', label: 'Returned' },
  { value: 'cancelled', label: 'Cancelled' },
]


const newStatus = ref(''), statusComment = ref(''), updatingStatus = ref(false)
const trackingNumber = ref(''), shippingCarrier = ref(''), adminNote = ref(''), savingTracking = ref(false)
const openDispatchModal = ref(false), dispatching = ref(false)
const couriers = ref([]), warehouses = ref([])
const todayDate = new Date().toISOString().split('T')[0]
const dispatchForm = reactive({
    courier_uuid: '',
    warehouse_uuid: '',
    tracking_number: '',
    weight: '',
    schedule_pickup: false,
    pickup_date: todayDate,
    pickup_time_from: '10:00',
    pickup_time_to: '17:00',
})

const courierOptions = computed(() => couriers.value.map(c => ({ value: c.uuid, label: c.display_name || c.name })))
const warehouseOptions = computed(() => [
    { value: '', label: 'Order / Default Warehouse' },
    ...warehouses.value.map(w => ({ value: w.uuid, label: `${w.name} (${w.code})` })),
])

function formatDate(d) { return d ? new Date(d).toLocaleString('en-BD', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '' }

async function loadOrder() {
    loading.value = true
    try {
        const res = await orderApi.show(route.params.id)
        order.value = res.data.data
        newStatus.value = order.value.status
        trackingNumber.value = order.value.tracking_number || ''
        shippingCarrier.value = order.value.shipping_carrier || ''
        adminNote.value = order.value.admin_note || ''
        dispatchForm.tracking_number = order.value.tracking_number || ''
        dispatchForm.warehouse_uuid = order.value.warehouse?.uuid || ''
    } finally { loading.value = false }
}

async function loadDispatchOptions() {
    try {
        const [cRes, wRes] = await Promise.all([
            shippingApi.couriers({ active_only: 1, per_page: 100 }),
            adminInventoryApi.warehouses({ per_page: 100 }),
        ])
        couriers.value = cRes.data?.data || []
        warehouses.value = wRes.data?.data || []
        if (!dispatchForm.courier_uuid && couriers.value[0]?.uuid) {
            dispatchForm.courier_uuid = couriers.value[0].uuid
        }
    } catch {
        // Non-blocking
    }
}

async function submitDispatch() {
    dispatching.value = true
    try {
        const res = await orderApi.dispatch(route.params.id, {
            courier_uuid: dispatchForm.courier_uuid || undefined,
            warehouse_uuid: dispatchForm.warehouse_uuid || undefined,
            tracking_number: dispatchForm.tracking_number || undefined,
            weight: dispatchForm.weight ? Number(dispatchForm.weight) : undefined,
            schedule_pickup: dispatchForm.schedule_pickup,
            pickup_date: dispatchForm.schedule_pickup ? dispatchForm.pickup_date : undefined,
            pickup_time_from: dispatchForm.schedule_pickup ? dispatchForm.pickup_time_from : undefined,
            pickup_time_to: dispatchForm.schedule_pickup ? dispatchForm.pickup_time_to : undefined,
        })
        const payload = res.data?.data
        if (payload?.order) {
            order.value = payload.order
            newStatus.value = order.value.status
        } else {
            await loadOrder()
        }
        openDispatchModal.value = false
        toast.success(res.data?.message || 'Order dispatched to courier.')
    } catch (e) {
        toast.error(e.response?.data?.message || 'Failed to dispatch order.')
    } finally {
        dispatching.value = false
    }
}

async function updateStatus() {
    updatingStatus.value = true
    try {
        await orderApi.updateStatus(route.params.id, { status: newStatus.value, note: statusComment.value, notify_customer: true })
        toast.success('Order status updated.')
        statusComment.value = ''
        loadOrder()
    } finally { updatingStatus.value = false }
}

async function saveTracking() {
    savingTracking.value = true
    try {
        await orderApi.updateStatus(route.params.id, { status: order.value.status, tracking_number: trackingNumber.value, shipping_carrier: shippingCarrier.value, notify_customer: false })
        await orderApi.updateNote(route.params.id, { note: adminNote.value })
        toast.success('Tracking info saved.')
    } finally { savingTracking.value = false }
}

onMounted(() => {
    loadOrder()
    loadDispatchOptions()
})
</script>