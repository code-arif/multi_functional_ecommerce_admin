<template>
    <SettingsCard :icon="FileText" title="Legal Pages" description="Set URLs or content for your policy pages"
        :saving="saving" @save="save">
        <div class="field-group field-group--1 legal-settings">
            <div v-for="page in pages" :key="page.key" class="field">
                <label class="label">{{ page.label }}</label>
                <input v-model="form[page.key]" class="input" :placeholder="page.placeholder" />
                <span class="hint">{{ page.hint }}</span>
            </div>

            <hr class="divider" />
            <p class="section-label">Checkout Agreement</p>
            <div class="toggle-row">
                <div class="toggle-info">
                    <span class="toggle-info__title">Require Terms Acceptance</span>
                    <span class="toggle-info__desc">Force customers to accept terms before checkout</span>
                </div>
                <label class="toggle">
                    <input type="checkbox" v-model="form.require_terms_acceptance" true-value="1" false-value="0" />
                    <span class="toggle__slider"></span>
                </label>
            </div>
        </div>
    </SettingsCard>
</template>

<script setup>
import { FileText } from 'lucide-vue-next'
import SettingsCard from "@ecom/ui/components/SettingsCard.vue";
import { useSettings } from "@ecom/ui/composables/useSettings.js";

const pages = [
    { key: 'privacy_policy_url', label: 'Privacy Policy URL', placeholder: '/privacy-policy', hint: 'Route or full URL to your privacy policy page' },
    { key: 'terms_url', label: 'Terms & Conditions URL', placeholder: '/terms-and-conditions', hint: 'Route or full URL to terms page' },
    { key: 'refund_policy_url', label: 'Refund Policy URL', placeholder: '/refund-policy', hint: 'Route or full URL to refund page' },
    { key: 'shipping_policy_url', label: 'Shipping Policy URL', placeholder: '/shipping-policy', hint: 'Route or full URL' },
    { key: 'cookie_policy_url', label: 'Cookie Policy URL', placeholder: '/cookie-policy', hint: 'Route or full URL' },
]

const keys = [...pages.map(p => p.key), 'require_terms_acceptance']
const { form, saving, save } = useSettings(keys, 'Legal')
</script>

<style scoped>
.legal-settings .divider {
    margin: 20px 0;
    border: 0;
    border-top: 1px solid var(--border-light);
}

.legal-settings .section-label {
    margin: 0 0 12px;
    color: var(--text-secondary);
    font-size: 0.75rem;
    font-weight: 700;
    letter-spacing: 0.05em;
    text-transform: uppercase;
}

.legal-settings .toggle-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    min-height: 60px;
    padding: 10px 12px;
    border: 1px solid var(--border);
    border-radius: 9px;
    background: var(--surface);
    transition: border-color 0.15s ease, background-color 0.15s ease;
}

.legal-settings .toggle-row:hover {
    border-color: color-mix(in srgb, var(--color-primary) 30%, var(--border));
}

.legal-settings .toggle-info {
    display: flex;
    flex-direction: column;
    gap: 3px;
    min-width: 0;
}

.legal-settings .toggle-info__title {
    color: var(--text-primary);
    font-size: 0.82rem;
    font-weight: 600;
}

.legal-settings .toggle-info__desc {
    color: var(--text-secondary);
    font-size: 0.74rem;
}

.legal-settings .toggle {
    position: relative;
    display: inline-flex;
    width: 42px;
    height: 24px;
    flex: 0 0 auto;
    cursor: pointer;
}

.legal-settings .toggle input {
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

.legal-settings .toggle__slider {
    position: absolute;
    inset: 0;
    border-radius: 999px;
    background: var(--border);
    transition: background-color 0.18s ease;
}

.legal-settings .toggle__slider::before {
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

.legal-settings .toggle input:checked + .toggle__slider {
    background: var(--color-primary);
}

.legal-settings .toggle input:checked + .toggle__slider::before {
    transform: translateX(18px);
}

.legal-settings .toggle input:focus-visible + .toggle__slider {
    outline: 2px solid var(--color-primary);
    outline-offset: 3px;
}
</style>