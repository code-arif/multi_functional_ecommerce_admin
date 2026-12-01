<template>
    <SettingsCard :icon="Globe" title="Localization" description="Language, locale and regional preferences"
        :saving="saving" @save="save">
        <div class="field-group localization-settings">
            <div class="field">
                <label class="label">Default Language</label>
                <SelectBox v-model="form.default_language" :options="languageOptions" full-width />
            </div>
            <div class="field">
                <label class="label">Admin Panel Language</label>
                <SelectBox v-model="form.admin_language" :options="adminLanguageOptions" full-width />
            </div>
            <div class="field">
                <label class="label">Weight Unit</label>
                <SelectBox v-model="form.weight_unit" :options="weightUnitOptions" full-width />
            </div>
            <div class="field">
                <label class="label">Dimension Unit</label>
                <SelectBox v-model="form.dimension_unit" :options="dimensionUnitOptions" full-width />
            </div>
            <div class="field col-span-2">
                <div class="toggle-row">
                    <div class="toggle-info">
                        <span class="toggle-info__title">RTL Mode</span>
                        <span class="toggle-info__desc">Enable right-to-left layout for Arabic / Urdu</span>
                    </div>
                    <label class="toggle">
                        <input type="checkbox" v-model="form.rtl_mode" true-value="1" false-value="0" />
                        <span class="toggle__slider"></span>
                    </label>
                </div>
            </div>
        </div>
    </SettingsCard>
</template>

<script setup>
import { Globe } from 'lucide-vue-next'
import SettingsCard from "@ecom/ui/components/SettingsCard.vue";
import SelectBox from "@ecom/ui/components/SelectBox.vue";
import { useSettings } from "@ecom/ui/composables/useSettings.js";

const keys = ['default_language', 'admin_language', 'weight_unit', 'dimension_unit', 'rtl_mode']
const { form, saving, save } = useSettings(keys, 'Localization')

const languageOptions = [
    { value: 'en', label: 'English' },
    { value: 'bn', label: 'বাংলা (Bangla)' },
    { value: 'ar', label: 'Arabic' },
]

const adminLanguageOptions = [
    { value: 'en', label: 'English' },
    { value: 'bn', label: 'বাংলা (Bangla)' },
]

const weightUnitOptions = [
    { value: 'kg', label: 'Kilogram (kg)' },
    { value: 'g', label: 'Gram (g)' },
    { value: 'lb', label: 'Pound (lb)' },
    { value: 'oz', label: 'Ounce (oz)' },
]

const dimensionUnitOptions = [
    { value: 'cm', label: 'Centimeter (cm)' },
    { value: 'mm', label: 'Millimeter (mm)' },
    { value: 'in', label: 'Inch (in)' },
    { value: 'ft', label: 'Feet (ft)' },
]
</script>

<style scoped>
.localization-settings .toggle-row {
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

.localization-settings .toggle-row:hover {
    border-color: color-mix(in srgb, var(--color-primary) 30%, var(--border));
}

.localization-settings .toggle-info {
    display: flex;
    flex-direction: column;
    gap: 3px;
    min-width: 0;
}

.localization-settings .toggle-info__title {
    color: var(--text-primary);
    font-size: 0.82rem;
    font-weight: 600;
}

.localization-settings .toggle-info__desc {
    color: var(--text-secondary);
    font-size: 0.74rem;
}

.localization-settings .toggle {
    position: relative;
    display: inline-flex;
    width: 42px;
    height: 24px;
    flex: 0 0 auto;
    cursor: pointer;
}

.localization-settings .toggle input {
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

.localization-settings .toggle__slider {
    position: absolute;
    inset: 0;
    border-radius: 999px;
    background: var(--border);
    transition: background-color 0.18s ease;
}

.localization-settings .toggle__slider::before {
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

.localization-settings .toggle input:checked + .toggle__slider {
    background: var(--color-primary);
}

.localization-settings .toggle input:checked + .toggle__slider::before {
    transform: translateX(18px);
}

.localization-settings .toggle input:focus-visible + .toggle__slider {
    outline: 2px solid var(--color-primary);
    outline-offset: 3px;
}
</style>