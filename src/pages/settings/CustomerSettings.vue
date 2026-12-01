<template>
    <SettingsCard :icon="Users" title="Customer Settings"
        description="Control customer account and registration behaviour" :saving="saving" @save="save">
        <div class="customer-settings">
            <div class="toggle-row" v-for="t in toggles" :key="t.key">
                <div class="toggle-info">
                    <span class="toggle-info__title">{{ t.label }}</span>
                    <span class="toggle-info__desc">{{ t.desc }}</span>
                </div>
                <label class="toggle">
                    <input type="checkbox" v-model="form[t.key]" true-value="1" false-value="0" />
                    <span class="toggle__slider"></span>
                </label>
            </div>

            <hr class="divider" />
            <p class="section-label">Loyalty & Points</p>
            <div class="field-group">
                <div class="field">
                    <label class="label">Points Per 1 BDT Spent</label>
                    <input v-model="form.loyalty_points_per_taka" type="number" class="input" placeholder="1" step="0.1" />
                </div>
                <div class="field">
                    <label class="label">Min Points to Redeem</label>
                    <input v-model="form.loyalty_min_redeem" type="number" class="input" placeholder="100" />
                </div>
                <div class="field">
                    <label class="label">Points Value (1 pt = ৳)</label>
                    <input v-model="form.loyalty_point_value" type="number" class="input" placeholder="0.10" step="0.01" />
                </div>
            </div>
        </div>
    </SettingsCard>
</template>

<script setup>
import { Users } from 'lucide-vue-next'
import SettingsCard from "@ecom/ui/components/SettingsCard.vue";
import { useSettings } from "@ecom/ui/composables/useSettings.js";

const toggles = [
    { key: 'customer_registration', label: 'Allow Registration', desc: 'Let customers create accounts' },
    { key: 'customer_email_verification', label: 'Email Verification', desc: 'Require email verification on signup' },
    { key: 'guest_checkout', label: 'Guest Checkout', desc: 'Allow orders without account' },
    { key: 'customer_review_enabled', label: 'Product Reviews', desc: 'Allow customers to leave reviews' },
    { key: 'customer_review_verified_only', label: 'Verified Purchase Reviews', desc: 'Only allow reviews from buyers' },
    { key: 'loyalty_enabled', label: 'Loyalty Points', desc: 'Enable earn & redeem points system' },
    { key: 'referral_enabled', label: 'Referral Program', desc: 'Allow customers to refer friends' },
]

const keys = [
    ...toggles.map(t => t.key),
    'loyalty_points_per_taka', 'loyalty_min_redeem', 'loyalty_point_value',
]
const { form, saving, save } = useSettings(keys, 'Customer')
</script>

<style scoped>
.customer-settings .toggle-row {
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

.customer-settings .toggle-row:hover {
    border-color: color-mix(in srgb, var(--color-primary) 30%, var(--border));
}

.customer-settings .toggle-info {
    display: flex;
    flex-direction: column;
    gap: 3px;
    min-width: 0;
}

.customer-settings .toggle-info__title {
    color: var(--text-primary);
    font-size: 0.82rem;
    font-weight: 600;
}

.customer-settings .toggle-info__desc {
    color: var(--text-secondary);
    font-size: 0.74rem;
}

.customer-settings .toggle {
    position: relative;
    display: inline-flex;
    width: 42px;
    height: 24px;
    flex: 0 0 auto;
    cursor: pointer;
}

.customer-settings .toggle input {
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

.customer-settings .toggle__slider {
    position: absolute;
    inset: 0;
    border-radius: 999px;
    background: var(--border);
    transition: background-color 0.18s ease;
}

.customer-settings .toggle__slider::before {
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

.customer-settings .toggle input:checked + .toggle__slider {
    background: var(--color-primary);
}

.customer-settings .toggle input:checked + .toggle__slider::before {
    transform: translateX(18px);
}

.customer-settings .toggle input:focus-visible + .toggle__slider {
    outline: 2px solid var(--color-primary);
    outline-offset: 3px;
}

.customer-settings .divider {
    margin: 20px 0;
    border: 0;
    border-top: 1px solid var(--border-light);
}

.customer-settings .section-label {
    margin: 0 0 12px;
    color: var(--text-secondary);
    font-size: 0.75rem;
    font-weight: 700;
    letter-spacing: 0.05em;
    text-transform: uppercase;
}
</style>