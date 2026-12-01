<template>
    <div class="payment-settings-stack">
        <!-- Overview & Actions Card -->
        <div class="settings-panel">
            <div class="settings-panel__head">
                <div class="settings-panel__title-wrap">
                    <div class="settings-panel__icon">
                        <CreditCard style="width:20px;height:20px" />
                    </div>
                    <div>
                        <h2 class="settings-panel__title">Payment Gateways &amp; Checkout Methods</h2>
                        <p class="settings-panel__desc">
                            Control active payment methods shown at storefront checkout, configure COD policies, fees, order limits, and future gateway credentials.
                        </p>
                    </div>
                </div>
                <div class="settings-panel__head-actions">
                    <button
                        v-if="trashedGateways.length > 0"
                        type="button"
                        class="btn-secondary-sm"
                        @click="showTrashed = !showTrashed"
                    >
                        <Archive style="width:15px;height:15px" />
                        <span>{{ showTrashed ? 'Hide Archived' : `Archived (${trashedGateways.length})` }}</span>
                    </button>
                    <button type="button" class="btn-primary-sm" @click="openCustomModal = !openCustomModal">
                        <Plus style="width:16px;height:16px" />
                        <span>Add Payment Method</span>
                    </button>
                </div>
            </div>

            <!-- Quick Status KPIs -->
            <div class="gateway-kpis">
                <div class="kpi-pill">
                    <span class="kpi-pill__label">Active Methods</span>
                    <strong class="kpi-pill__value">{{ activeCount }} / {{ gateways.length }}</strong>
                </div>
                <div class="kpi-pill">
                    <span class="kpi-pill__label">Cash on Delivery</span>
                    <strong class="kpi-pill__value" :class="codGateway?.is_active ? 'text-success' : 'text-muted'">
                        {{ codGateway?.is_active ? 'Enabled' : 'Disabled' }}
                    </strong>
                </div>
                <div class="kpi-pill">
                    <span class="kpi-pill__label">Default Checkout Method</span>
                    <strong class="kpi-pill__value">{{ defaultGateway?.name || 'Cash on Delivery (COD)' }}</strong>
                </div>
            </div>

            <!-- Add Custom Payment Method Drawer -->
            <transition name="gateway-slide">
                <form v-if="openCustomModal" class="custom-gateway-box" @submit.prevent="createCustomGateway">
                    <div class="custom-gateway-box__head">
                        <h3>Create Custom Payment Method</h3>
                        <button type="button" class="icon-btn" @click="openCustomModal = false">
                            <X style="width:16px;height:16px" />
                        </button>
                    </div>

                    <div class="gateway-fields">
                        <div class="field">
                            <label class="label">Method Name *</label>
                            <input v-model="customForm.name" class="input" placeholder="e.g., Corporate Check / Bkash Manual" required />
                        </div>
                        <div class="field">
                            <label class="label">Unique Code *</label>
                            <input v-model="customForm.code" class="input" placeholder="e.g., corporate_bank" required />
                        </div>
                        <div class="field">
                            <label class="label">Category</label>
                            <SelectBox v-model="customForm.category" :options="categoryOptions" full-width />
                        </div>
                        <div class="field">
                            <label class="label">Surcharge Fee Type</label>
                            <SelectBox v-model="customForm.fee_type" :options="feeTypeOptions" full-width />
                        </div>
                        <div class="field" v-if="customForm.fee_type !== 'none'">
                            <label class="label">Fee Amount</label>
                            <input v-model.number="customForm.fee_amount" type="number" step="0.01" min="0" class="input" />
                        </div>
                        <div class="field col-span-2">
                            <label class="label">Checkout Description</label>
                            <input v-model="customForm.description" class="input" placeholder="Short summary shown to buyers during checkout" />
                        </div>
                        <div class="field col-span-2">
                            <label class="label">Customer Instructions</label>
                            <textarea v-model="customForm.instructions" class="input textarea" rows="2" placeholder="Payment instructions displayed after selecting this method"></textarea>
                        </div>
                    </div>

                    <div class="custom-gateway-box__actions">
                        <button type="button" class="btn-secondary-sm" @click="openCustomModal = false">Cancel</button>
                        <button type="submit" class="btn-primary-sm" :disabled="creatingCustom">
                            {{ creatingCustom ? 'Creating...' : 'Create Method' }}
                        </button>
                    </div>
                </form>
            </transition>

            <!-- Loading State -->
            <div v-if="loading" class="loading-box">
                Loading payment gateway registry...
            </div>

            <!-- Gateway List -->
            <div v-else class="gateways-list">
                <div
                    v-for="(gw, idx) in gateways"
                    :key="gw.uuid"
                    class="gateway-block"
                    :class="{
                        'gateway-block--enabled': gw.is_active,
                        'gateway-block--dragging': draggedGatewayUuid === gw.uuid,
                        'gateway-block--drop-target': dropTargetUuid === gw.uuid,
                    }"
                    @dragover="onGatewayDragOver($event, gw)"
                    @drop.prevent="dropGateway($event, gw.uuid)"
                >
                    <!-- Header -->
                    <div class="gateway-header">
                        <div class="gateway-info" @click="toggleExpand(gw.uuid)">
                            <component :is="resolveIcon(gw.icon, gw.category)" class="gateway-icon" :class="{ 'gateway-icon--enabled': gw.is_active }" />
                            <div>
                                <div class="gateway-title-row">
                                    <p class="gateway-name">{{ gw.name }}</p>
                                    <span class="code-badge">{{ gw.code }}</span>
                                    <span v-if="gw.is_default" class="default-badge">Default</span>
                                    <span v-if="gw.requires_online_action" class="mode-badge" :class="gw.mode === 'live' ? 'mode-badge--live' : 'mode-badge--sandbox'">
                                        {{ gw.mode === 'live' ? 'Live' : 'Sandbox' }}
                                    </span>
                                    <span v-else class="mode-badge mode-badge--offline">Offline / COD</span>
                                </div>
                                <p class="gateway-desc">{{ gw.description || 'Configure payment method details and availability rules.' }}</p>
                            </div>
                        </div>

                        <div class="gateway-header-actions">
                            <button
                                type="button"
                                class="icon-btn gateway-drag-handle"
                                draggable="true"
                                :disabled="reordering"
                                :aria-label="`Reorder ${gw.name}`"
                                title="Drag to reorder (Alt + Arrow keys)"
                                @dragstart.stop="startGatewayDrag($event, gw)"
                                @dragend="clearGatewayDrag"
                                @keydown.alt.up.prevent="reorderGateways(idx, idx - 1)"
                                @keydown.alt.down.prevent="reorderGateways(idx, idx + 1)"
                            >
                                <GripVertical style="width:16px;height:16px" />
                            </button>

                            <button
                                type="button"
                                class="icon-btn gateway-expand-btn"
                                :aria-expanded="Boolean(expanded[gw.uuid])"
                                :aria-controls="`gateway-config-${gw.uuid}`"
                                :aria-label="`${expanded[gw.uuid] ? 'Collapse' : 'Expand'} ${gw.name} settings`"
                                :title="`${expanded[gw.uuid] ? 'Collapse' : 'Expand'} settings`"
                                @click="toggleExpand(gw.uuid)"
                            >
                                <ChevronDown
                                    class="gateway-expand-icon"
                                    :class="{ 'gateway-expand-icon--open': expanded[gw.uuid] }"
                                    style="width:16px;height:16px"
                                />
                            </button>

                            <button
                                v-if="!gw.is_default"
                                type="button"
                                class="icon-btn gateway-delete-btn"
                                :aria-label="`Move ${gw.name} to trash`"
                                title="Move to Trash (Soft Delete)"
                                @click.stop="requestSoftDelete(gw)"
                            >
                                <Trash2 style="width:15px;height:15px" />
                            </button>

                            <label class="toggle" title="Enable or disable at checkout">
                                <input
                                    type="checkbox"
                                    :checked="gw.is_active"
                                    :disabled="toggling[gw.uuid]"
                                    @change="handleToggle(gw)"
                                />
                                <span class="toggle__slider"></span>
                            </label>
                        </div>
                    </div>

                    <!-- Configuration Body -->
                    <transition name="gateway-slide">
                        <form v-if="expanded[gw.uuid]" :id="`gateway-config-${gw.uuid}`" class="gateway-body" @submit.prevent="saveGateway(gw)">
                            <div class="gateway-fields" :class="{ 'gateway-fields--stripe': gw.code === 'stripe' }">
                                <div class="field" :class="{ 'col-span-2': gw.code === 'stripe' }">
                                    <label class="label">Display Name</label>
                                    <input v-model="drafts[gw.uuid].name" class="input" required />
                                </div>

                                <div class="field" :class="{ 'col-span-2': gw.code === 'stripe' }" v-if="gw.requires_online_action">
                                    <label class="label">Environment Mode</label>
                                    <SelectBox v-model="drafts[gw.uuid].mode" :options="modeOptions" full-width />
                                </div>

                                <div class="field" v-else>
                                    <label class="label">Supported Currencies</label>
                                    <input v-model="drafts[gw.uuid].currenciesText" class="input" placeholder="BDT, USD" />
                                </div>

                                <div class="field" :class="gw.code === 'stripe' ? 'col-span-4' : 'col-span-2'">
                                    <label class="label">Customer Description</label>
                                    <input v-model="drafts[gw.uuid].description" class="input" placeholder="Shown under method title during checkout" />
                                </div>

                                <div class="field" :class="gw.code === 'stripe' ? 'col-span-4' : 'col-span-2'">
                                    <label class="label">Checkout Instructions</label>
                                    <textarea v-model="drafts[gw.uuid].instructions" class="input textarea" rows="2" placeholder="Helpful instructions for buyers using this payment method"></textarea>
                                </div>

                                <div class="field">
                                    <label class="label">Fee / Surcharge Type</label>
                                    <SelectBox v-model="drafts[gw.uuid].fee_type" :options="feeTypeOptions" full-width />
                                </div>

                                <div class="field">
                                    <label class="label">Fee Amount {{ drafts[gw.uuid].fee_type === 'percentage' ? '(%)' : '(Flat)' }}</label>
                                    <input
                                        v-model.number="drafts[gw.uuid].fee_amount"
                                        type="number"
                                        step="0.01"
                                        min="0"
                                        class="input"
                                        :disabled="drafts[gw.uuid].fee_type === 'none'"
                                    />
                                </div>

                                <div class="field">
                                    <label class="label">Minimum Order Amount</label>
                                    <input v-model="drafts[gw.uuid].min_order_amount" type="number" step="0.01" min="0" class="input" placeholder="No minimum" />
                                </div>

                                <div class="field">
                                    <label class="label">Maximum Order Amount</label>
                                    <input v-model="drafts[gw.uuid].max_order_amount" type="number" step="0.01" min="0" class="input" placeholder="No maximum (e.g. 50000 for COD)" />
                                </div>

                                <!-- Operational Settings (COD rules / Manual account fields) -->
                                <template v-for="settingField in (gw.schema?.settings || [])" :key="settingField.key">
                                    <div
                                        v-if="settingField.type === 'boolean'"
                                        class="field"
                                        :class="{ 'col-span-2': gw.code !== 'cod' }"
                                    >
                                        <div class="toggle-row">
                                            <div class="toggle-info">
                                                <span class="toggle-info__title">{{ settingField.label }}</span>
                                            </div>
                                            <label class="toggle">
                                                <input type="checkbox" v-model="drafts[gw.uuid].settings[settingField.key]" />
                                                <span class="toggle__slider"></span>
                                            </label>
                                        </div>
                                    </div>
                                    <div v-else-if="settingField.type === 'select'" class="field">
                                        <label class="label">{{ settingField.label }}</label>
                                        <SelectBox
                                            v-model="drafts[gw.uuid].settings[settingField.key]"
                                            :options="settingField.options || []"
                                            full-width
                                        />
                                    </div>
                                    <div v-else class="field">
                                        <label class="label">{{ settingField.label }}</label>
                                        <input v-model="drafts[gw.uuid].settings[settingField.key]" class="input" />
                                    </div>
                                </template>

                                <!-- Gateway API Credentials (Online Providers) -->
                                <template v-if="(gw.schema?.credentials || []).length > 0">
                                    <div class="field section-divider" :class="gw.code === 'stripe' ? 'col-span-4' : 'col-span-2'">
                                        <span>API Credentials (Encrypted at Rest)</span>
                                    </div>

                                    <div
                                        v-for="cred in gw.schema.credentials"
                                        :key="cred.key"
                                        class="field"
                                        :class="{ 'col-span-2': gw.code === 'stripe' }"
                                    >
                                        <label class="label">{{ cred.label }}</label>
                                        <div v-if="cred.secret" class="input-group">
                                            <Lock class="input-group__prefix" style="width:15px;height:15px" />
                                            <input
                                                v-model="drafts[gw.uuid].credentials[cred.key]"
                                                :type="visibleSecrets[gw.uuid + ':' + cred.key] ? 'text' : 'password'"
                                                class="input"
                                                :placeholder="cred.placeholder"
                                                style="padding-right:40px"
                                            />
                                            <button type="button" class="input-group__suffix-btn" @click="toggleSecret(gw.uuid + ':' + cred.key)">
                                                <Eye v-if="!visibleSecrets[gw.uuid + ':' + cred.key]" style="width:16px;height:16px" />
                                                <EyeOff v-else style="width:16px;height:16px" />
                                            </button>
                                        </div>
                                        <input
                                            v-else
                                            v-model="drafts[gw.uuid].credentials[cred.key]"
                                            class="input"
                                            :placeholder="cred.placeholder"
                                        />
                                    </div>
                                </template>

                                <!-- Webhook Helper for Online Providers -->
                                <div v-if="gw.webhook_url" class="field" :class="gw.code === 'stripe' ? 'col-span-4' : 'col-span-2'">
                                    <label class="label">Webhook / Callback Endpoint URL</label>
                                    <div class="webhook-box">
                                        <code>{{ gw.webhook_url }}</code>
                                        <button type="button" class="btn-outline-xs" @click="copyText(gw.webhook_url)">Copy</button>
                                    </div>
                                </div>

                                <div class="field" :class="gw.code === 'stripe' ? 'col-span-4' : { 'col-span-2': gw.code !== 'cod' }">
                                    <div class="toggle-row">
                                        <div class="toggle-info">
                                            <span class="toggle-info__title">Set as Default Payment Method</span>
                                            <span class="toggle-info__desc">Pre-selected option when customers open checkout</span>
                                        </div>
                                        <label class="toggle">
                                            <input type="checkbox" v-model="drafts[gw.uuid].is_default" />
                                            <span class="toggle__slider"></span>
                                        </label>
                                    </div>
                                </div>
                            </div>

                            <div class="gateway-body__footer">
                                <button
                                    v-if="!gw.is_default"
                                    type="button"
                                    class="btn-danger-xs"
                                    @click="requestSoftDelete(gw)"
                                >
                                    <Trash2 style="width:14px;height:14px" />
                                    <span>Move to Trash</span>
                                </button>
                                <div v-else class="future-note">
                                    Default checkout method — set another method as default before archiving.
                                </div>

                                <div class="gateway-body__actions">
                                    <button type="button" class="btn-secondary-sm" @click="expanded[gw.uuid] = false">Cancel</button>
                                    <button type="submit" class="btn-primary-sm" :disabled="savingMap[gw.uuid]">
                                        <Save style="width:14px;height:14px" />
                                        <span>{{ savingMap[gw.uuid] ? 'Saving...' : 'Save Configuration' }}</span>
                                    </button>
                                </div>
                            </div>
                        </form>
                    </transition>
                </div>
            </div>

            <!-- Archived / Soft-Deleted Methods -->
            <transition name="gateway-slide">
                <div v-if="showTrashed && trashedGateways.length > 0" class="trashed-panel">
                    <div class="trashed-panel__head">
                        <div class="trashed-panel__title-wrap">
                            <Archive style="width:16px;height:16px" />
                            <h3>Archived Payment Methods (Soft Deleted)</h3>
                        </div>
                        <span class="trashed-panel__hint">Restored gateways remain disabled until you explicitly enable them.</span>
                    </div>

                    <div class="trashed-list">
                        <div v-for="tGw in trashedGateways" :key="tGw.uuid" class="trashed-row">
                            <div>
                                <div class="gateway-title-row">
                                    <p class="gateway-name">{{ tGw.name }}</p>
                                    <span class="code-badge">{{ tGw.code }}</span>
                                </div>
                                <p class="gateway-desc">{{ tGw.description || 'Archived payment method' }}</p>
                            </div>
                            <button
                                type="button"
                                class="btn-outline-xs"
                                :disabled="restoringMap[tGw.uuid]"
                                @click="restoreGateway(tGw)"
                            >
                                <RotateCcw style="width:13px;height:13px" />
                                <span>{{ restoringMap[tGw.uuid] ? 'Restoring...' : 'Restore' }}</span>
                            </button>
                        </div>
                    </div>
                </div>
            </transition>
        </div>

        <!-- Warning Confirm Box for Soft Delete -->
        <ConfirmModal
            :show="deleteConfirm.show"
            type="danger"
            :title="`Move '${deleteConfirm.gateway?.name || 'Payment Method'}' to Trash?`"
            :message="deleteWarningMessage"
            confirm-text="Yes, Move to Trash"
            :loading="deleteConfirm.loading"
            @confirm="confirmSoftDelete"
            @cancel="closeDeleteConfirm"
        />
    </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useToast } from 'vue-toastification'
import {
    Archive,
    Banknote,
    ChevronDown,
    CreditCard,
    Eye,
    EyeOff,
    GripVertical,
    Landmark,
    Lock,
    Plus,
    RotateCcw,
    Save,
    ShieldCheck,
    Trash2,
    Wallet,
    X,
    Zap,
} from 'lucide-vue-next'
import SelectBox from '@ecom/ui/components/SelectBox.vue'
import ConfirmModal from '@ecom/ui/components/ConfirmModal.vue'
import { paymentGatewayApi } from '@/api'

const toast = useToast()

const loading = ref(true)
const reordering = ref(false)
const openCustomModal = ref(false)
const creatingCustom = ref(false)
const showTrashed = ref(false)
const gateways = ref([])
const trashedGateways = ref([])
const draggedGatewayUuid = ref(null)
const dropTargetUuid = ref(null)

const expanded = reactive({})
const toggling = reactive({})
const savingMap = reactive({})
const restoringMap = reactive({})
const drafts = reactive({})
const visibleSecrets = reactive({})

const deleteConfirm = reactive({
    show: false,
    loading: false,
    gateway: null,
})

const customForm = reactive({
    name: '',
    code: '',
    category: 'manual',
    fee_type: 'none',
    fee_amount: 0,
    description: '',
    instructions: '',
})

const modeOptions = [
    { value: 'sandbox', label: 'Sandbox / Test Mode' },
    { value: 'live', label: 'Live Production Mode' },
]

const feeTypeOptions = [
    { value: 'none', label: 'No Extra Fee' },
    { value: 'fixed', label: 'Fixed Amount' },
    { value: 'percentage', label: 'Percentage (%)' },
]

const categoryOptions = [
    { value: 'manual', label: 'Manual / Offline Payment' },
    { value: 'cod', label: 'Cash on Delivery Variant' },
]

const activeCount = computed(() => gateways.value.filter(g => g.is_active).length)
const codGateway = computed(() => gateways.value.find(g => g.code === 'cod'))
const defaultGateway = computed(() => gateways.value.find(g => g.is_default))

function isSystemGateway(code) {
    return ['cod', 'stripe', 'sslcommerz', 'bkash', 'nagad', 'bank_transfer'].includes(code)
}

function toggleSecret(key) {
    visibleSecrets[key] = !visibleSecrets[key]
}

function resolveIcon(iconName, category) {
    if (iconName === 'banknote' || category === 'cod') return Banknote
    if (iconName === 'shield-check') return ShieldCheck
    if (iconName === 'wallet') return Wallet
    if (iconName === 'zap') return Zap
    if (iconName === 'landmark' || category === 'manual') return Landmark
    return CreditCard
}

function hydrateDraft(gw) {
    const settingsCopy = { ...(gw.settings || {}) }
    for (const f of gw.schema?.settings || []) {
        if (settingsCopy[f.key] === undefined) {
            settingsCopy[f.key] = f.default ?? ''
        }
    }

    const credsCopy = { ...(gw.credentials || {}) }
    for (const c of gw.schema?.credentials || []) {
        if (credsCopy[c.key] === undefined) {
            credsCopy[c.key] = ''
        }
    }

    drafts[gw.uuid] = {
        name: gw.name || '',
        description: gw.description || '',
        instructions: gw.instructions || '',
        mode: gw.mode || 'sandbox',
        fee_type: gw.fee_type || 'none',
        fee_amount: Number(gw.fee_amount || 0),
        min_order_amount: gw.min_order_amount ?? '',
        max_order_amount: gw.max_order_amount ?? '',
        currenciesText: (gw.supported_currencies || ['BDT']).join(', '),
        is_default: Boolean(gw.is_default),
        settings: settingsCopy,
        credentials: credsCopy,
    }
}

async function fetchGateways() {
    loading.value = true
    try {
        const [{ data }, trashedRes] = await Promise.all([
            paymentGatewayApi.list(),
            paymentGatewayApi.trashed().catch(() => ({ data: { data: [] } })),
        ])
        const list = data?.data || []
        gateways.value = list
        trashedGateways.value = trashedRes?.data?.data || []
        list.forEach(gw => hydrateDraft(gw))
        if (list.length > 0 && Object.keys(expanded).length === 0) {
            const cod = list.find(g => g.code === 'cod') || list[0]
            expanded[cod.uuid] = true
        }
    } catch (e) {
        toast.error(e.response?.data?.message || 'Failed to load payment gateways.')
    } finally {
        loading.value = false
    }
}

function toggleExpand(uuid) {
    const gw = gateways.value.find(g => g.uuid === uuid)
    if (gw && !expanded[uuid]) {
        hydrateDraft(gw)
    }
    expanded[uuid] = !expanded[uuid]
}

async function handleToggle(gw) {
    toggling[gw.uuid] = true
    try {
        const { data } = await paymentGatewayApi.toggle(gw.uuid)
        const updated = data?.data
        if (updated) {
            const idx = gateways.value.findIndex(g => g.uuid === gw.uuid)
            if (idx !== -1) gateways.value[idx] = updated
            hydrateDraft(updated)
            toast.success(data?.message || 'Status updated.')
        }
    } catch (e) {
        toast.error(e.response?.data?.message || 'Could not toggle gateway.')
        await fetchGateways()
    } finally {
        toggling[gw.uuid] = false
    }
}

async function saveGateway(gw) {
    const d = drafts[gw.uuid]
    savingMap[gw.uuid] = true
    try {
        const currencies = d.currenciesText
            .split(',')
            .map(s => s.trim().toUpperCase())
            .filter(Boolean)

        const payload = {
            name: d.name,
            description: d.description || null,
            instructions: d.instructions || null,
            mode: d.mode,
            fee_type: d.fee_type,
            fee_amount: d.fee_type === 'none' ? 0 : Number(d.fee_amount || 0),
            min_order_amount: d.min_order_amount === '' || d.min_order_amount === null ? null : Number(d.min_order_amount),
            max_order_amount: d.max_order_amount === '' || d.max_order_amount === null ? null : Number(d.max_order_amount),
            supported_currencies: currencies.length ? currencies : ['BDT'],
            is_default: Boolean(d.is_default),
            settings: d.settings,
            credentials: d.credentials,
        }

        const { data } = await paymentGatewayApi.update(gw.uuid, payload)
        toast.success(data?.message || `${gw.name} configuration saved.`)
        await fetchGateways()
    } catch (e) {
        toast.error(e.response?.data?.message || 'Failed to update gateway settings.')
    } finally {
        savingMap[gw.uuid] = false
    }
}

function startGatewayDrag(event, gw) {
    if (reordering.value) {
        event.preventDefault()
        return
    }

    draggedGatewayUuid.value = gw.uuid
    event.dataTransfer.effectAllowed = 'move'
    event.dataTransfer.setData('text/plain', gw.uuid)
}

function onGatewayDragOver(event, gw) {
    if (!draggedGatewayUuid.value || draggedGatewayUuid.value === gw.uuid || reordering.value) {
        dropTargetUuid.value = null
        return
    }

    event.preventDefault()
    event.dataTransfer.dropEffect = 'move'
    dropTargetUuid.value = gw.uuid
}

function clearGatewayDrag() {
    draggedGatewayUuid.value = null
    dropTargetUuid.value = null
}

async function dropGateway(event, targetUuid) {
    const sourceUuid = draggedGatewayUuid.value || event.dataTransfer.getData('text/plain')
    clearGatewayDrag()

    const sourceIndex = gateways.value.findIndex(gw => gw.uuid === sourceUuid)
    const targetIndex = gateways.value.findIndex(gw => gw.uuid === targetUuid)
    await reorderGateways(sourceIndex, targetIndex)
}

async function reorderGateways(sourceIndex, targetIndex) {
    if (
        reordering.value ||
        sourceIndex < 0 ||
        targetIndex < 0 ||
        sourceIndex >= gateways.value.length ||
        targetIndex >= gateways.value.length ||
        sourceIndex === targetIndex
    ) return

    const copy = [...gateways.value]
    const [moved] = copy.splice(sourceIndex, 1)
    copy.splice(targetIndex, 0, moved)
    gateways.value = copy

    reordering.value = true
    try {
        await paymentGatewayApi.reorder(copy.map(g => g.uuid))
        toast.success('Display priority updated.')
    } catch (e) {
        toast.error('Failed to reorder gateways.')
        await fetchGateways()
    } finally {
        reordering.value = false
    }
}

async function createCustomGateway() {
    creatingCustom.value = true
    try {
        const { data } = await paymentGatewayApi.store({
            name: customForm.name,
            code: customForm.code,
            driver: customForm.category === 'cod' ? 'cod' : 'manual',
            category: customForm.category,
            requires_online_action: false,
            mode: 'live',
            is_active: true,
            fee_type: customForm.fee_type,
            fee_amount: customForm.fee_type === 'none' ? 0 : Number(customForm.fee_amount || 0),
            description: customForm.description || null,
            instructions: customForm.instructions || null,
        })
        toast.success(data?.message || 'Custom payment method created.')
        openCustomModal.value = false
        Object.assign(customForm, { name: '', code: '', category: 'manual', fee_type: 'none', fee_amount: 0, description: '', instructions: '' })
        await fetchGateways()
    } catch (e) {
        toast.error(e.response?.data?.message || 'Failed to create payment method.')
    } finally {
        creatingCustom.value = false
    }
}

const deleteWarningMessage = computed(() => {
    const gw = deleteConfirm.gateway
    if (!gw) return ''
    if (gw.is_active) {
        return `Warning: "${gw.name}" (${gw.code}) is currently ACTIVE at checkout. Soft-deleting will immediately disable it for customers and move it to Archived Methods. Existing orders will keep their history, and you can restore it anytime.`
    }
    return `Warning: Moving "${gw.name}" (${gw.code}) to Archived Methods will remove it from your active gateway list. Existing order history stays intact, and you can restore it later.`
})

function requestSoftDelete(gw) {
    deleteConfirm.gateway = gw
    deleteConfirm.show = true
}

function closeDeleteConfirm() {
    if (deleteConfirm.loading) return
    deleteConfirm.show = false
    deleteConfirm.gateway = null
}

async function confirmSoftDelete() {
    const gw = deleteConfirm.gateway
    if (!gw) return
    deleteConfirm.loading = true
    try {
        const { data } = await paymentGatewayApi.destroy(gw.uuid)
        toast.success(data?.message || `${gw.name} moved to trash.`)
        deleteConfirm.show = false
        deleteConfirm.gateway = null
        delete expanded[gw.uuid]
        await fetchGateways()
    } catch (e) {
        toast.error(e.response?.data?.message || 'Failed to delete payment method.')
    } finally {
        deleteConfirm.loading = false
    }
}

async function restoreGateway(gw) {
    restoringMap[gw.uuid] = true
    try {
        const { data } = await paymentGatewayApi.restore(gw.uuid)
        toast.success(data?.message || `${gw.name} restored.`)
        await fetchGateways()
        if (trashedGateways.value.length === 0) {
            showTrashed.value = false
        }
    } catch (e) {
        toast.error(e.response?.data?.message || 'Failed to restore payment method.')
    } finally {
        restoringMap[gw.uuid] = false
    }
}

function copyText(text) {
    navigator.clipboard?.writeText(text)
    toast.info('Webhook URL copied.')
}

onMounted(fetchGateways)
</script>

<style scoped>
.payment-settings-stack {
    display: flex;
    flex-direction: column;
    gap: 18px;
}

.settings-panel {
    background: var(--surface, #fff);
    border: 1px solid var(--border);
    border-radius: 14px;
    padding: 22px;
}

.settings-panel__head {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 16px;
    margin-bottom: 18px;
}

.settings-panel__title-wrap {
    display: flex;
    align-items: flex-start;
    gap: 12px;
}

.settings-panel__icon {
    width: 40px;
    height: 40px;
    border-radius: 10px;
    display: flex;
    align-items: center;
    justify-content: center;
    background: var(--color-primary-pale);
    color: var(--color-primary);
    flex-shrink: 0;
}

.settings-panel__title {
    font-size: 1.05rem;
    font-weight: 700;
    color: var(--text-primary);
    margin: 0 0 4px;
}

.settings-panel__desc {
    font-size: 0.82rem;
    color: var(--text-secondary);
    margin: 0;
    line-height: 1.45;
}

.gateway-kpis {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 12px;
    margin-bottom: 18px;
}

.kpi-pill {
    border: 1px solid var(--border);
    background: var(--border-light);
    border-radius: 10px;
    padding: 12px 14px;
    display: flex;
    flex-direction: column;
    gap: 3px;
}

.kpi-pill__label {
    font-size: 0.72rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    color: var(--text-secondary);
}

.kpi-pill__value {
    font-size: 0.92rem;
    font-weight: 700;
    color: var(--text-primary);
}

.text-success {
    color: #059669;
}

.text-muted {
    color: var(--text-secondary);
}

.custom-gateway-box {
    border: 1px solid var(--color-primary-light);
    background: var(--color-primary-pale);
    border-radius: 12px;
    padding: 16px;
    margin-bottom: 18px;
}

.custom-gateway-box__head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 12px;
}

.custom-gateway-box__head h3 {
    font-size: 0.92rem;
    font-weight: 700;
    margin: 0;
    color: var(--text-primary);
}

.custom-gateway-box__actions {
    display: flex;
    justify-content: flex-end;
    gap: 10px;
    margin-top: 12px;
}

.loading-box {
    padding: 36px;
    text-align: center;
    color: var(--text-secondary);
    font-size: 0.875rem;
}

.gateways-list {
    display: flex;
    flex-direction: column;
    gap: 12px;
}

.gateway-block {
    border: 1px solid var(--border);
    border-radius: 10px;
    transition: border-color 0.25s ease;
    background: var(--surface, #fff);
}

.gateway-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    padding: 14px 16px;
    background: var(--border-light);
    border-radius: 10px;
}

.gateway-info {
    display: flex;
    align-items: center;
    gap: 12px;
    cursor: pointer;
    flex: 1;
    min-width: 0;
}

.gateway-icon {
    width: 22px;
    height: 22px;
    color: var(--text-secondary);
    flex-shrink: 0;
}

.gateway-title-row {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 6px;
    margin-bottom: 2px;
}

.gateway-name {
    font-size: 0.9rem;
    font-weight: 600;
    color: var(--text-primary);
    margin: 0;
}

.code-badge {
    font-size: 0.7rem;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    padding: 1px 6px;
    border-radius: 5px;
    background: rgba(15, 23, 42, 0.06);
    color: var(--text-secondary);
}

.default-badge {
    font-size: 0.68rem;
    font-weight: 700;
    padding: 2px 7px;
    border-radius: 999px;
    background: var(--color-primary);
    color: #fff;
}

.mode-badge {
    font-size: 0.68rem;
    font-weight: 600;
    padding: 2px 7px;
    border-radius: 999px;
}

.mode-badge--live {
    background: rgba(16, 185, 129, 0.14);
    color: #047857;
}

.mode-badge--sandbox {
    background: rgba(245, 158, 11, 0.14);
    color: #b45309;
}

.mode-badge--offline {
    background: var(--color-primary-pale);
    color: var(--color-primary);
}

.gateway-desc {
    font-size: 0.76rem;
    color: var(--text-secondary);
    margin: 0;
}

.gateway-header-actions {
    display: flex;
    flex-direction: row;
    align-items: center;
    flex-wrap: nowrap;
    gap: 10px;
    flex-shrink: 0;
    white-space: nowrap;
}

.icon-btn.gateway-drag-handle {
    cursor: grab;
    touch-action: none;
}

.icon-btn.gateway-drag-handle:active {
    cursor: grabbing;
}

.gateway-drag-handle:disabled {
    cursor: not-allowed;
}

.gateway-expand-btn {
    color: var(--text-secondary);
}

.gateway-expand-icon {
    transition: transform 0.2s ease, color 0.2s ease;
}

.gateway-expand-icon--open {
    transform: rotate(180deg);
    color: var(--color-primary);
}

.gateway-block--dragging {
    opacity: 0.5;
}

.gateway-block--drop-target {
    border-color: var(--color-primary);
    box-shadow: 0 0 0 2px color-mix(in srgb, var(--color-primary) 20%, transparent);
}

.gateway-body {
    border-top: 1px solid var(--border);
}

.gateway-fields {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 14px;
    padding: 16px;
}

.gateway-fields--stripe {
    grid-template-columns: repeat(4, minmax(0, 1fr));
}

.toggle-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    min-height: 56px;
    padding: 10px 12px;
    border: 1px solid var(--border);
    border-radius: 9px;
    background: var(--surface);
}

.toggle-info {
    display: flex;
    flex-direction: column;
    gap: 3px;
    min-width: 0;
}

.toggle-info__title {
    color: var(--text-primary);
    font-size: 0.82rem;
    font-weight: 600;
}

.toggle-info__desc {
    color: var(--text-secondary);
    font-size: 0.74rem;
}

.toggle {
    position: relative;
    display: inline-flex;
    width: 42px;
    height: 24px;
    flex: 0 0 auto;
    cursor: pointer;
}

.toggle input {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
    clip-path: inset(50%);
}

.toggle__slider {
    position: absolute;
    inset: 0;
    border-radius: 999px;
    background: var(--border);
    transition: background-color 0.18s ease;
}

.toggle__slider::before {
    position: absolute;
    top: 3px;
    left: 3px;
    width: 18px;
    height: 18px;
    border-radius: 50%;
    background: var(--surface);
    box-shadow: 0 1px 3px rgba(15, 23, 42, 0.22);
    content: '';
    transition: transform 0.18s ease;
}

.toggle input:checked + .toggle__slider {
    background: var(--color-primary);
}

.toggle input:checked + .toggle__slider::before {
    transform: translateX(18px);
}

.toggle input:focus-visible + .toggle__slider {
    outline: 2px solid var(--color-primary);
    outline-offset: 3px;
}

.toggle input:disabled + .toggle__slider {
    opacity: 0.55;
    cursor: not-allowed;
}

.col-span-2 {
    grid-column: span 2 / span 2;
}

.col-span-4 {
    grid-column: span 4 / span 4;
}

.textarea {
    resize: vertical;
    min-height: 62px;
    padding-top: 8px;
}

.section-divider {
    display: flex;
    align-items: center;
    font-size: 0.75rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    color: var(--text-secondary);
    padding-top: 6px;
    border-top: 1px dashed var(--border);
}

.input-group {
    position: relative;
}

.input-group .input {
    padding-left: 36px;
}

.input-group__prefix {
    position: absolute;
    top: 50%;
    left: 12px;
    z-index: 1;
    color: var(--text-muted);
    transform: translateY(-50%);
    pointer-events: none;
}

.input-group__suffix-btn {
    position: absolute;
    top: 50%;
    right: 6px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 30px;
    height: 30px;
    padding: 0;
    border: 0;
    border-radius: 6px;
    background: transparent;
    color: var(--text-muted);
    cursor: pointer;
    transform: translateY(-50%);
}

.input-group__suffix-btn:hover {
    color: var(--color-primary);
}

.webhook-box {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 8px 12px;
    border: 1px solid var(--border);
    border-radius: 8px;
    background: var(--border-light);
    font-size: 0.78rem;
}

.webhook-box code {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.gateway-body__footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 12px 16px 16px;
    border-top: 1px solid var(--border);
}

.future-note {
    font-size: 0.75rem;
    color: var(--text-secondary);
}

.gateway-body__actions {
    display: flex;
    align-items: center;
    gap: 8px;
}

.btn-primary-sm,
.btn-secondary-sm,
.btn-outline-xs,
.btn-danger-xs,
.icon-btn {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    border-radius: 8px;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.15s ease;
}

.btn-primary-sm {
    background: var(--color-primary);
    color: #fff;
    border: 1px solid var(--color-primary);
    padding: 8px 14px;
    font-size: 0.8rem;
}

.btn-primary-sm:disabled {
    opacity: 0.6;
    cursor: not-allowed;
}

.btn-secondary-sm {
    background: transparent;
    color: var(--text-primary);
    border: 1px solid var(--border);
    padding: 8px 14px;
    font-size: 0.8rem;
}

.btn-outline-xs {
    background: var(--surface, #fff);
    color: var(--text-primary);
    border: 1px solid var(--border);
    padding: 5px 10px;
    font-size: 0.75rem;
}

.btn-danger-xs {
    background: transparent;
    color: #dc2626;
    border: 1px solid rgba(220, 38, 38, 0.35);
    padding: 6px 10px;
    font-size: 0.75rem;
}

.icon-btn {
    background: transparent;
    color: var(--text-secondary);
    border: 1px solid transparent;
    padding: 4px;
}

.icon-btn:disabled {
    opacity: 0.35;
    cursor: not-allowed;
}

.gateway-block--enabled {
    border-color: var(--color-primary-light);
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--color-primary-light) 25%, transparent);
}

.gateway-block--enabled .gateway-header {
    background: var(--color-primary-pale);
    border-radius: 10px 10px 0 0;
}

.settings-panel__head-actions {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 10px;
    flex-wrap: nowrap;
}

.settings-panel__head-actions > button {
    flex: 0 0 auto;
    white-space: nowrap;
}

.gateway-delete-btn {
    color: #dc2626 !important;
}

.gateway-delete-btn:hover {
    background: rgba(220, 38, 38, 0.08);
}

.trashed-panel {
    margin-top: 20px;
    border: 1px dashed var(--border);
    border-radius: 12px;
    padding: 16px;
    background: var(--border-light);
}

.trashed-panel__head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin-bottom: 12px;
    flex-wrap: wrap;
}

.trashed-panel__title-wrap {
    display: flex;
    align-items: center;
    gap: 8px;
    color: var(--text-primary);
}

.trashed-panel__title-wrap h3 {
    font-size: 0.88rem;
    font-weight: 700;
    margin: 0;
}

.trashed-panel__hint {
    font-size: 0.74rem;
    color: var(--text-secondary);
}

.trashed-list {
    display: flex;
    flex-direction: column;
    gap: 8px;
}

.trashed-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 10px 14px;
    border-radius: 8px;
    border: 1px solid var(--border);
    background: var(--surface, #fff);
}

.gateway-icon--enabled {
    color: var(--color-primary) !important;
}

.gateway-slide-enter-active {
    transition: opacity 0.2s ease, transform 0.2s ease;
}
.gateway-slide-leave-active {
    transition: opacity 0.15s ease, transform 0.15s ease;
}
.gateway-slide-enter-from {
    opacity: 0;
    transform: translateY(-8px);
}
.gateway-slide-leave-to {
    opacity: 0;
    transform: translateY(-4px);
}

@media (max-width: 768px) {
    .settings-panel__head,
    .gateway-body__footer {
        flex-direction: column;
        align-items: stretch;
    }

    .settings-panel__head-actions {
        gap: 8px;
    }

    .gateway-header {
        flex-direction: row;
        align-items: center;
        gap: 8px;
        padding: 12px;
    }

    .gateway-header-actions {
        gap: 6px;
    }

    .gateway-kpis,
    .gateway-fields,
    .gateway-fields--stripe {
        grid-template-columns: 1fr;
    }

    .col-span-2,
    .col-span-4 {
        grid-column: span 1 / span 1;
    }
}

@media (max-width: 420px) {
    .settings-panel__head-actions > button {
        padding-right: 10px;
        padding-left: 10px;
    }
}
</style>
