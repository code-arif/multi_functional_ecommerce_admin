<script setup>
import { ref, reactive } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { useToast } from 'vue-toastification'
import { Eye, EyeOff, AlertCircle } from 'lucide-vue-next'

const auth = useAuthStore()
const toast = useToast()
const loginMethod = ref('password') // 'password' or 'magic'
const magicState = ref('email') // 'email' or 'otp'
const form = reactive({ email: '', password: '', otp: '' })
const errors = ref({})
const errorMessage = ref('')
const loading = ref(false)
const showPass = ref(false)

async function handleLogin() {
  loading.value = true
  errors.value = {}
  errorMessage.value = ''
  try {
    if (loginMethod.value === 'password') {
      await auth.login(form)
    } else {
      if (magicState.value === 'email') {
        magicState.value = 'otp'
      } else {
        // Verify OTP
        alert('Verifying OTP: ' + form.otp)
      }
    }
  } catch (e) {
    const resData = e.response?.data
    errors.value = resData?.errors || {}

    const firstFieldError = Object.values(errors.value).flat()[0]
    const msg =
      firstFieldError ||
      resData?.message ||
      (e.response?.status === 401 ? 'Invalid email or password.' : 'Unable to sign in. Please try again.')

    errorMessage.value = msg
    toast.error(msg)
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="min-h-screen bg-[var(--app-bg)] flex items-center justify-center p-4">
    <div class="w-full max-w-[400px]">
      <!-- Unified Card -->
      <div class="bg-[var(--surface)] p-6 sm:p-8 rounded-lg shadow-[var(--shadow-card)] border border-[var(--border)]">

        <!-- Tab Buttons -->
        <div class="flex gap-1 mb-8 bg-[var(--border-light)] p-1 rounded-lg">
          <button
            type="button"
            @click="loginMethod = 'password'; errorMessage = ''; errors = {}"
            :class="{ 'bg-[var(--surface)] shadow-sm': loginMethod === 'password' }"
            class="flex-1 py-2 text-sm font-medium rounded-md transition-all text-[var(--text-primary)]"
          >
            Password
          </button>
          <button
            type="button"
            @click="loginMethod = 'magic'; errorMessage = ''; errors = {}"
            :class="{ 'bg-[var(--surface)] shadow-sm': loginMethod === 'magic' }"
            class="flex-1 py-2 text-sm font-medium rounded-md transition-all text-[var(--text-primary)]"
          >
            Magic Link
          </button>
        </div>

        <!-- Consolidated Header -->
        <div class="mb-8 text-center flex flex-col items-center">
          <div class="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-[var(--color-primary)] text-white text-lg font-bold mb-4">
            E
          </div>
          <h1 class="text-2xl font-semibold text-[var(--text-primary)]">
            {{ loginMethod === 'password' ? 'Sign in' : 'Magic Login' }}
          </h1>
        </div>

        <div
          v-if="errorMessage"
          class="mb-5 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
          role="alert"
        >
          <AlertCircle class="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
          <span>{{ errorMessage }}</span>
        </div>

        <form @submit.prevent="handleLogin" class="space-y-5">
          <transition name="fade-slide" mode="out-in">
            <div :key="loginMethod" class="w-full">
              <!-- Password Form -->
              <template v-if="loginMethod === 'password'">
                <div class="space-y-5 w-full">
                  <div>
                    <label class="block text-sm font-medium text-[var(--text-secondary)] mb-1.5">Email address</label>
                    <input
                      v-model="form.email"
                      type="email"
                      required
                      class="input-field"
                      :class="{ 'border-red-400 focus:border-red-500 focus:ring-red-500': errors.email }"
                      placeholder="admin@ecoshop.com"
                    />
                    <p v-if="errors.email?.[0]" class="mt-1 text-xs text-red-600">{{ errors.email[0] }}</p>
                  </div>
                  <div>
                    <label class="block text-sm font-medium text-[var(--text-secondary)] mb-1.5">Password</label>
                    <div class="relative">
                      <input
                        v-model="form.password"
                        :type="showPass ? 'text' : 'password'"
                        required
                        class="input-field pr-10"
                        :class="{ 'border-red-400 focus:border-red-500 focus:ring-red-500': errors.password }"
                        placeholder="••••••••"
                      />
                      <button
                        type="button"
                        class="absolute right-3 top-2.5 text-[var(--text-muted)] hover:text-[var(--color-primary)]"
                        @click="showPass = !showPass"
                      >
                        <Eye v-if="!showPass" class="w-4 h-4" />
                        <EyeOff v-else class="w-4 h-4" />
                      </button>
                    </div>
                    <p v-if="errors.password?.[0]" class="mt-1 text-xs text-red-600">{{ errors.password[0] }}</p>
                  </div>
                </div>
              </template>

              <!-- Magic Link Form -->
              <template v-else>
                <div class="space-y-5 w-full">
                  <div v-if="magicState === 'email'">
                    <label class="block text-sm font-medium text-[var(--text-secondary)] mb-1.5">Email address</label>
                    <input v-model="form.email" type="email" required class="input-field" placeholder="admin@ecoshop.com" />
                  </div>
                  <div v-else>
                    <label class="block text-sm font-medium text-[var(--text-secondary)] mb-1.5 text-center">Enter 6-digit OTP</label>
                    <div class="flex gap-2 justify-center">
                      <input
                        v-for="i in 6"
                        :key="i"
                        type="text"
                        maxlength="1"
                        class="w-10 h-12 text-center text-xl font-bold bg-[var(--surface)] border border-[var(--border)] rounded focus:outline-none focus:border-[var(--color-primary)] focus:ring-1 focus:ring-[var(--color-primary)]"
                      />
                    </div>
                  </div>
                </div>
              </template>
            </div>
          </transition>

          <!-- Submit -->
          <button
            type="submit"
            :disabled="loading"
            class="w-full flex items-center justify-center px-4 py-2.5 bg-[var(--color-primary)] text-white rounded font-semibold text-sm hover:opacity-90 transition-opacity disabled:opacity-70 mt-2"
          >
            {{ loading ? 'Processing...' : (loginMethod === 'password' ? 'Sign In' : (magicState === 'email' ? 'Send OTP' : 'Verify OTP')) }}
          </button>
        </form>
      </div>
    </div>
  </div>
</template>

<style scoped>
.input-field {
    @apply w-full px-3 py-2.5 bg-[var(--surface)] border border-[var(--border)] rounded text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--color-primary)] focus:ring-1 focus:ring-[var(--color-primary)] transition-all duration-300 ease-in-out;
    box-sizing: border-box;
}

.fade-slide-enter-active,
.fade-slide-leave-active {
    transition: all 0.3s ease-out;
}

.fade-slide-enter-from {
    opacity: 0;
    transform: translateX(10px);
}

.fade-slide-leave-to {
    opacity: 0;
    transform: translateX(-10px);
}
</style>
