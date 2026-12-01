<template>
    <SettingsCard :icon="Bell" title="Notification Settings" description="Configure email and system notifications"
        :saving="saving" @save="save">
        <div class="notification-settings">
            <p class="section-label">Order Notifications (Admin)</p>
            <div class="toggle-row" v-for="n in adminNotifs" :key="n.key">
                <div class="toggle-info">
                    <span class="toggle-info__title">{{ n.label }}</span>
                    <span class="toggle-info__desc">{{ n.desc }}</span>
                </div>
                <label class="toggle">
                    <input type="checkbox" v-model="form[n.key]" true-value="1" false-value="0" />
                    <span class="toggle__slider"></span>
                </label>
            </div>

            <hr class="divider" />
            <p class="section-label">Customer Notifications</p>
            <div class="toggle-row" v-for="n in customerNotifs" :key="n.key">
                <div class="toggle-info">
                    <span class="toggle-info__title">{{ n.label }}</span>
                    <span class="toggle-info__desc">{{ n.desc }}</span>
                </div>
                <label class="toggle">
                    <input type="checkbox" v-model="form[n.key]" true-value="1" false-value="0" />
                    <span class="toggle__slider"></span>
                </label>
            </div>

            <hr class="divider" />
            <p class="section-label">Admin Notification Email</p>
            <div class="field">
                <label class="label">Notify Admin Email</label>
                <input v-model="form.admin_notification_email" type="email" class="input" placeholder="admin@ecoshop.com" />
                <span class="hint">All admin alerts will be sent to this address</span>
            </div>
        </div>
    </SettingsCard>
</template>

<script setup>
import { Bell } from 'lucide-vue-next'
import SettingsCard from "@ecom/ui/components/SettingsCard.vue";
import { useSettings } from "@ecom/ui/composables/useSettings.js";

const adminNotifs = [
    { key: 'notify_admin_new_order', label: 'New Order', desc: 'Get notified when a new order is placed' },
    { key: 'notify_admin_order_cancel', label: 'Order Cancelled', desc: 'Get notified when an order is cancelled' },
    { key: 'notify_admin_low_stock', label: 'Low Stock Alert', desc: 'Get notified when product stock is low' },
    { key: 'notify_admin_new_review', label: 'New Review', desc: 'Get notified on new product review' },
]

const customerNotifs = [
    { key: 'notify_customer_order_confirm', label: 'Order Confirmation', desc: 'Send confirmation email on order' },
    { key: 'notify_customer_shipped', label: 'Order Shipped', desc: 'Notify customer when order ships' },
    { key: 'notify_customer_delivered', label: 'Order Delivered', desc: 'Notify customer on delivery' },
    { key: 'notify_customer_invoice', label: 'Invoice Email', desc: 'Send invoice PDF with order email' },
]

const keys = [
    ...adminNotifs.map(n => n.key),
    ...customerNotifs.map(n => n.key),
    'admin_notification_email',
]
const { form, saving, save } = useSettings(keys, 'Notifications')
</script>

<style scoped>
.notification-settings .section-label {
    margin: 0 0 12px;
    color: var(--text-secondary);
    font-size: 0.75rem;
    font-weight: 700;
    letter-spacing: 0.05em;
    text-transform: uppercase;
}

.notification-settings .toggle-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    min-height: 60px;
    margin-bottom: 8px;
    padding: 10px 12px;
    border: 1px solid var(--border);
    border-radius: 9px;
    background: var(--surface);
    transition: border-color 0.15s ease, background-color 0.15s ease;
}

.notification-settings .toggle-row:hover {
    border-color: color-mix(in srgb, var(--color-primary) 30%, var(--border));
}

.notification-settings .toggle-info {
    display: flex;
    flex-direction: column;
    gap: 3px;
    min-width: 0;
}

.notification-settings .toggle-info__title {
    color: var(--text-primary);
    font-size: 0.82rem;
    font-weight: 600;
}

.notification-settings .toggle-info__desc {
    color: var(--text-secondary);
    font-size: 0.74rem;
}

.notification-settings .toggle {
    position: relative;
    display: inline-flex;
    width: 42px;
    height: 24px;
    flex: 0 0 auto;
    cursor: pointer;
}

.notification-settings .toggle input {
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

.notification-settings .toggle__slider {
    position: absolute;
    inset: 0;
    border-radius: 999px;
    background: var(--border);
    transition: background-color 0.18s ease;
}

.notification-settings .toggle__slider::before {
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

.notification-settings .toggle input:checked + .toggle__slider {
    background: var(--color-primary);
}

.notification-settings .toggle input:checked + .toggle__slider::before {
    transform: translateX(18px);
}

.notification-settings .toggle input:focus-visible + .toggle__slider {
    outline: 2px solid var(--color-primary);
    outline-offset: 3px;
}

.notification-settings .divider {
    margin: 20px 0;
    border: 0;
    border-top: 1px solid var(--border-light);
}

.notification-settings .field {
    margin-top: 14px;
}
</style>