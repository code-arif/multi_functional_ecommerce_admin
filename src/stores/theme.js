import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useThemeStore = defineStore('theme', () => {
  const STORAGE_KEY = 'admin_color_theme'

  const savedTheme = localStorage.getItem(STORAGE_KEY)
  const initialTheme = !savedTheme || savedTheme === 'default'
    ? 'coffee'
    : savedTheme === 'tint'
      ? 'fresh'
      : savedTheme
  const colorTheme = ref(initialTheme)
  if (initialTheme !== savedTheme) localStorage.setItem(STORAGE_KEY, initialTheme)

  // ── Transition state ──
  let transitionTimer = null
  let isFirstApply = true

  function applyTheme() {
    const root = document.documentElement

    // Skip transition on initial page load to prevent color flash
    if (!isFirstApply) {
      root.classList.add('theme-transitioning')
    }
    isFirstApply = false

    // Apply the theme value
    root.setAttribute('data-theme', colorTheme.value)

    // Disable transitions after animation completes
    clearTimeout(transitionTimer)
    transitionTimer = setTimeout(() => {
      root.classList.remove('theme-transitioning')
    }, 400)
  }

  function setColorTheme(theme) {
    colorTheme.value = theme
    localStorage.setItem(STORAGE_KEY, theme)
    applyTheme()
  }

  // Available themes with labels and colors
  const themes = [
    { id: 'coffee',    label: 'Coffee',    color: '#6F4E37', light: '#F3ECE6' },
    { id: 'fresh',     label: 'Fresh',     color: '#F97345', light: '#FFF0E8' },
    { id: 'dark-aqua', label: 'Dark Aqua', color: '#0D9488', light: '#CCFBF1' },
    { id: 'royal',     label: 'Royal',     color: '#7C3AED', light: '#EDE9FE' },
    { id: 'crimson',   label: 'Crimson',   color: '#DC2626', light: '#FEE2E2' },
    { id: 'amber',     label: 'Amber',     color: '#D97706', light: '#FEF3C7' },
    { id: 'rose',      label: 'Rose',      color: '#E11D48', light: '#FFE4E6' },
    { id: 'indigo',    label: 'Indigo',    color: '#6366F1', light: '#E0E7FF' },
  ]

  // Initial apply
  applyTheme()

  return {
    colorTheme,
    themes,
    setColorTheme,
  }
})
