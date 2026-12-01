<template>
    <SettingsCard :icon="Percent" title="Tax & VAT" description="Configure tax rates for your store" :saving="saving"
        @save="save">
        <div class="field-group tax-fields">
            <div class="field col-span-2">
                <div class="toggle-row">
                    <div class="toggle-info">
                        <span class="toggle-info__title">Enable Tax</span>
                        <span class="toggle-info__desc">Apply tax to orders</span>
                    </div>
                    <label class="toggle">
                        <input type="checkbox" v-model="form.tax_enabled" true-value="1" false-value="0" />
                        <span class="toggle__slider"></span>
                    </label>
                </div>
            </div>

            <div class="field">
                <label class="label">Tax Rate (%)</label>
                <div class="input-group">
                    <Percent class="input-group__prefix" style="width:15px;height:15px" />
                    <input v-model="form.tax_rate" type="number" class="input" placeholder="15" step="0.01" style="padding-right:40px" />
                    <span class="input-group__suffix-btn" style="cursor:default;pointer-events:none;font-size:0.8rem;color:var(--text-muted)">%</span>
                </div>
            </div>
            <div class="field">
                <label class="label">Tax Name / Label</label>
                <input v-model="form.tax_name" class="input" placeholder="VAT" />
            </div>
            <div class="field">
                <label class="label">Tax Calculation</label>
                <SelectBox v-model="form.tax_type" :options="taxTypeOptions" full-width />
            </div>
            <div class="field">
                <label class="label">Tax Based On</label>
                <SelectBox v-model="form.tax_based_on" :options="taxBasedOnOptions" full-width />
            </div>
            <div class="field col-span-2">
                <div class="toggle-row">
                    <div class="toggle-info">
                        <span class="toggle-info__title">Display Tax in Cart</span>
                        <span class="toggle-info__desc">Show tax breakdown to customers</span>
                    </div>
                    <label class="toggle">
                        <input type="checkbox" v-model="form.tax_display_in_cart" true-value="1" false-value="0" />
                        <span class="toggle__slider"></span>
                    </label>
                </div>
            </div>
        </div>
    </SettingsCard>
</template>

<script setup>
import { Percent } from 'lucide-vue-next'
import SettingsCard from "@ecom/ui/components/SettingsCard.vue";
import SelectBox from "@ecom/ui/components/SelectBox.vue";
import { useSettings } from "@ecom/ui/composables/useSettings.js";

const keys = ['tax_enabled', 'tax_rate', 'tax_name', 'tax_type', 'tax_based_on', 'tax_display_in_cart']
const { form, saving, save } = useSettings(keys, 'Tax')

const taxTypeOptions = [
    { value: 'inclusive', label: 'Inclusive (included in price)' },
    { value: 'exclusive', label: 'Exclusive (added on top)' },
]

const taxBasedOnOptions = [
    { value: 'billing_address', label: 'Billing Address' },
    { value: 'shipping_address', label: 'Shipping Address' },
    { value: 'store_address', label: 'Store Address' },
]
</script>

<style scoped>
.tax-fields .input-group {
    position: relative;
}

.tax-fields .input-group .input {
    padding-left: 36px;
}

.tax-fields .input-group__prefix {
    position: absolute;
    top: 50%;
    left: 12px;
    z-index: 1;
    color: var(--text-muted);
    transform: translateY(-50%);
    pointer-events: none;
}

.tax-fields .input-group__suffix-btn {
    position: absolute;
    top: 50%;
    right: 6px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 30px;
    height: 30px;
    transform: translateY(-50%);
}

.tax-fields .toggle-row {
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

.tax-fields .toggle-info {
    display: flex;
    flex-direction: column;
    gap: 3px;
    min-width: 0;
}

.tax-fields .toggle-info__title {
    color: var(--text-primary);
    font-size: 0.82rem;
    font-weight: 600;
}

.tax-fields .toggle-info__desc {
    color: var(--text-secondary);
    font-size: 0.74rem;
}

.tax-fields .toggle {
    position: relative;
    display: inline-flex;
    width: 42px;
    height: 24px;
    flex: 0 0 auto;
    cursor: pointer;
}

.tax-fields .toggle input {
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

.tax-fields .toggle__slider {
    position: absolute;
    inset: 0;
    border-radius: 999px;
    background: var(--border);
    transition: background-color 0.18s ease;
}

.tax-fields .toggle__slider::before {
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

.tax-fields .toggle input:checked + .toggle__slider {
    background: var(--color-primary);
}

.tax-fields .toggle input:checked + .toggle__slider::before {
    transform: translateX(18px);
}

.tax-fields .toggle input:focus-visible + .toggle__slider {
    outline: 2px solid var(--color-primary);
    outline-offset: 3px;
}
</style>