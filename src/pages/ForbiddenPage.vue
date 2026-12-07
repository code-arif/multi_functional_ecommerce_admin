<template>
  <div class="flex flex-col items-center justify-center min-h-[70vh] px-6 text-center">
    <div class="w-14 h-14 rounded-2xl flex items-center justify-center mb-5"
      :style="{ backgroundColor: 'color-mix(in srgb, var(--warning) 15%, transparent)', color: 'var(--warning)' }">
      <LockClosedIcon class="w-7 h-7" />
    </div>
    <h1 class="text-2xl font-bold" :style="{ color: 'var(--text-primary)' }">You do not have access to this page</h1>
    <p class="mt-2 max-w-md text-sm" :style="{ color: 'var(--text-secondary)' }">
      Your role does not include the permission this section needs, so it has been
      kept out of the menu. Ask a super admin if you need it.
    </p>
    <router-link to="/"
      class="mt-6 px-4 py-2.5 rounded-xl text-sm font-semibold text-white"
      :style="{ backgroundColor: 'var(--color-primary)' }">
      Back to dashboard
    </router-link>
  </div>
</template>

<script setup>
import { LockClosedIcon } from '@heroicons/vue/24/outline'
</script>
