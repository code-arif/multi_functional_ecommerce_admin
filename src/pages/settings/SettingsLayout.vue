<template>
    <div class="settings-layout">
        <div class="settings-header">
            <h1 class="settings-title">Settings</h1>
            <p class="settings-subtitle">Manage your store configuration</p>
        </div>

        <main class="settings-content">
            <router-view v-slot="{ Component }">
                <transition name="fade-slide" mode="out-in">
                    <component :is="Component" />
                </transition>
            </router-view>
        </main>
    </div>
</template>

<style scoped>
.settings-layout {
    width: 100%;
    min-height: 100%;
}

.settings-header {
    margin-bottom: 24px;
    padding-bottom: 18px;
    border-bottom: 1px solid var(--border);
}

.settings-title {
    font-size: 1.5rem;
    font-weight: 700;
    color: var(--text-primary);
    letter-spacing: -0.025em;
    margin: 0 0 4px;
}

.settings-subtitle {
    font-size: 0.875rem;
    color: var(--text-muted);
    margin: 0;
}

.settings-content {
    width: 100%;
    min-width: 0;
}

.fade-slide-enter-active,
.fade-slide-leave-active {
    transition: opacity 0.18s ease, transform 0.18s ease;
}

.fade-slide-enter-from {
    opacity: 0;
    transform: translateY(6px);
}

.fade-slide-leave-to {
    opacity: 0;
    transform: translateY(-4px);
}
</style>
