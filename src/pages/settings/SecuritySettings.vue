<template>
    <SettingsCard :icon="Shield" title="Security Settings" description="Protect your admin and customer accounts"
        :saving="saving" @save="save">
        <div class="security-settings">
            <p class="section-label">Authentication</p>
            <div class="toggle-row" v-for="t in authToggles" :key="t.key">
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
            <p class="section-label">Session & Login</p>
            <div class="field-group">
                <div class="field">
                    <label class="label">Max Login Attempts</label>
                    <input v-model="form.max_login_attempts" type="number" class="input" placeholder="5" min="1" max="20" />
                    <span class="hint">Block after N failed attempts</span>
                </div>
                <div class="field">
                    <label class="label">Lockout Duration (minutes)</label>
                    <input v-model="form.lockout_duration" type="number" class="input" placeholder="15" min="1" />
                </div>
                <div class="field">
                    <label class="label">Admin Session Lifetime (minutes)</label>
                    <input v-model="form.admin_session_lifetime" type="number" class="input" placeholder="120" />
                </div>
                <div class="field">
                    <label class="label">Password Min Length</label>
                    <input v-model="form.password_min_length" type="number" class="input" placeholder="8" min="6" />
                </div>
            </div>

            <hr class="divider" />
            <p class="section-label">CAPTCHA</p>
            <div class="toggle-row">
                <div class="toggle-info">
                    <span class="toggle-info__title">Enable reCAPTCHA</span>
                    <span class="toggle-info__desc">Protect login and registration forms</span>
                </div>
                <label class="toggle">
                    <input type="checkbox" v-model="form.recaptcha_enabled" true-value="1" false-value="0" />
                    <span class="toggle__slider"></span>
                </label>
            </div>
            <div class="field-group" v-if="form.recaptcha_enabled == '1'" style="margin-top:14px">
                <div class="field">
                    <label class="label">reCAPTCHA Site Key</label>
                    <input v-model="form.recaptcha_site_key" class="input" placeholder="6Le..." />
                </div>
                <div class="field">
                    <label class="label">reCAPTCHA Secret Key</label>
                    <input v-model="form.recaptcha_secret_key" class="input" placeholder="6Le..." type="password" />
                </div>
            </div>
        </div>
    </SettingsCard>

    <!-- Per-account: enrolling here is what the API's step-up gate checks. -->
    <TwoFactorCard class="mt-6" :api="twoFactorApi" />
</template>

<script setup>
import { Shield } from 'lucide-vue-next'
import SettingsCard from "@ecom/ui/components/SettingsCard.vue";
import { useSettings } from "@ecom/ui/composables/useSettings.js";
import { TwoFactorCard } from "@ecom/ui";
import { twoFactorApi } from "@/api";

// The old `two_factor_enabled` store toggle was retired: it was never read by any
// code path, and per-account enrolment below is what the API actually enforces.
const authToggles = [
    { key: 'force_https', label: 'Force HTTPS', desc: 'Redirect all traffic to HTTPS' },
    { key: 'ip_whitelist_enabled', label: 'IP Whitelist (Admin)', desc: 'Restrict admin access by IP' },
]

const keys = [
    ...authToggles.map(t => t.key),
    'max_login_attempts', 'lockout_duration',
    'admin_session_lifetime', 'password_min_length',
    'recaptcha_enabled', 'recaptcha_site_key', 'recaptcha_secret_key',
]
const { form, saving, save } = useSettings(keys, 'Security')
</script>

<style scoped>
.security-settings .section-label {
    margin: 0 0 12px;
    color: var(--text-secondary);
    font-size: 0.75rem;
    font-weight: 700;
    letter-spacing: 0.05em;
    text-transform: uppercase;
}

.security-settings .toggle-row {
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

.security-settings .toggle-row:hover {
    border-color: color-mix(in srgb, var(--color-primary) 30%, var(--border));
}

.security-settings .toggle-info {
    display: flex;
    flex-direction: column;
    gap: 3px;
    min-width: 0;
}

.security-settings .toggle-info__title {
    color: var(--text-primary);
    font-size: 0.82rem;
    font-weight: 600;
}

.security-settings .toggle-info__desc {
    color: var(--text-secondary);
    font-size: 0.74rem;
}

.security-settings .toggle {
    position: relative;
    display: inline-flex;
    width: 42px;
    height: 24px;
    flex: 0 0 auto;
    cursor: pointer;
}

.security-settings .toggle input {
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

.security-settings .toggle__slider {
    position: absolute;
    inset: 0;
    border-radius: 999px;
    background: var(--border);
    transition: background-color 0.18s ease;
}

.security-settings .toggle__slider::before {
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

.security-settings .toggle input:checked + .toggle__slider {
    background: var(--color-primary);
}

.security-settings .toggle input:checked + .toggle__slider::before {
    transform: translateX(18px);
}

.security-settings .toggle input:focus-visible + .toggle__slider {
    outline: 2px solid var(--color-primary);
    outline-offset: 3px;
}

.security-settings .divider {
    margin: 20px 0;
    border: 0;
    border-top: 1px solid var(--border-light);
}
</style>