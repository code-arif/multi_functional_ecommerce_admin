<template>
    <SettingsCard :icon="Radio" title="Reverb / WebSocket Settings" description="Configure Laravel Reverb broadcasting"
        :saving="saving" @save="save">
        <div class="field-group reverb-fields">
            <div class="field col-span-2">
                <div class="toggle-row">
                    <div class="toggle-info">
                        <span class="toggle-info__title">Enable Broadcasting</span>
                        <span class="toggle-info__desc">Enable real-time events via Laravel Reverb</span>
                    </div>
                    <label class="toggle">
                        <input type="checkbox" v-model="form.reverb_enabled" true-value="1" false-value="0" />
                        <span class="toggle__slider"></span>
                    </label>
                </div>
            </div>

            <div class="field">
                <label class="label">App ID</label>
                <input v-model="form.reverb_app_id" class="input" placeholder="my-app-id" />
            </div>
            <div class="field">
                <label class="label">App Key</label>
                <input v-model="form.reverb_app_key" class="input" placeholder="my-app-key" />
            </div>
            <div class="field">
                <label class="label">App Secret</label>
                <div class="input-group">
                    <Lock class="input-group__prefix" style="width:15px;height:15px" />
                    <input v-model="form.reverb_app_secret" :type="showSecret ? 'text' : 'password'" class="input"
                        placeholder="••••••••••••" style="padding-right:40px" />
                    <button type="button" class="input-group__suffix-btn" @click="showSecret = !showSecret">
                        <Eye v-if="!showSecret" style="width:16px;height:16px" />
                        <EyeOff v-else style="width:16px;height:16px" />
                    </button>
                </div>
            </div>
            <div class="field">
                <label class="label">Host</label>
                <input v-model="form.reverb_host" class="input" placeholder="0.0.0.0" />
            </div>
            <div class="field">
                <label class="label">Port</label>
                <input v-model="form.reverb_port" type="number" class="input" placeholder="8080" />
            </div>
            <div class="field">
                <label class="label">Scheme</label>
                <SelectBox v-model="form.reverb_scheme" :options="schemeOptions" full-width />
            </div>
            <div class="field">
                <label class="label">Pusher Host (Client)</label>
                <input v-model="form.reverb_pusher_host" class="input" placeholder="yourdomain.com" />
                <span class="hint">Used by the frontend JS client (window.Echo)</span>
            </div>
            <div class="field">
                <label class="label">Pusher Port (Client)</label>
                <input v-model="form.reverb_pusher_port" type="number" class="input" placeholder="8080" />
            </div>
        </div>
    </SettingsCard>
</template>

<script setup>
import { Radio, Lock, Eye, EyeOff } from 'lucide-vue-next'
import { ref } from 'vue'
import SettingsCard from "@ecom/ui/components/SettingsCard.vue";
import SelectBox from "@ecom/ui/components/SelectBox.vue";
import { useSettings } from "@ecom/ui/composables/useSettings.js";

const showSecret = ref(false)

const schemeOptions = [
    { value: 'http', label: 'http' },
    { value: 'https', label: 'https' },
]

const keys = [
    'reverb_enabled', 'reverb_app_id', 'reverb_app_key', 'reverb_app_secret',
    'reverb_host', 'reverb_port', 'reverb_scheme',
    'reverb_pusher_host', 'reverb_pusher_port',
]
const { form, saving, save } = useSettings(keys, 'Reverb')
</script>

<style scoped>
.reverb-fields .input-group {
    position: relative;
}

.reverb-fields .input-group .input {
    padding-left: 36px;
}

.reverb-fields .input-group__prefix {
    position: absolute;
    top: 50%;
    left: 12px;
    z-index: 1;
    color: var(--text-muted);
    transform: translateY(-50%);
    pointer-events: none;
}

.reverb-fields .input-group__suffix-btn {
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

.reverb-fields .input-group__suffix-btn:hover {
    color: var(--color-primary);
}

.reverb-fields .toggle-row {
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

.reverb-fields .toggle-info {
    display: flex;
    flex-direction: column;
    gap: 3px;
    min-width: 0;
}

.reverb-fields .toggle-info__title {
    color: var(--text-primary);
    font-size: 0.82rem;
    font-weight: 600;
}

.reverb-fields .toggle-info__desc {
    color: var(--text-secondary);
    font-size: 0.74rem;
}

.reverb-fields .toggle {
    position: relative;
    display: inline-flex;
    width: 42px;
    height: 24px;
    flex: 0 0 auto;
    cursor: pointer;
}

.reverb-fields .toggle input {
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

.reverb-fields .toggle__slider {
    position: absolute;
    inset: 0;
    border-radius: 999px;
    background: var(--border);
    transition: background-color 0.18s ease;
}

.reverb-fields .toggle__slider::before {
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

.reverb-fields .toggle input:checked + .toggle__slider {
    background: var(--color-primary);
}

.reverb-fields .toggle input:checked + .toggle__slider::before {
    transform: translateX(18px);
}

.reverb-fields .toggle input:focus-visible + .toggle__slider {
    outline: 2px solid var(--color-primary);
    outline-offset: 3px;
}
</style>