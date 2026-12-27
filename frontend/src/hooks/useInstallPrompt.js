import { useSyncExternalStore } from 'react'

// Chrome, Edge and Android fire "beforeinstallprompt" when the app can be installed.
// We keep the event so our own "Install app" button can show the prompt later.
// Listening at module load means we don't miss it if it fires before React renders.
let deferredPrompt = null
let installed = false
const listeners = new Set()
const notify = () => listeners.forEach((listener) => listener())

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault()
    deferredPrompt = event
    notify()
  })
  window.addEventListener('appinstalled', () => {
    deferredPrompt = null
    installed = true
    notify()
  })
}

function subscribe(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

let snapshot = { canPrompt: false, installed: false }
function getSnapshot() {
  const canPrompt = Boolean(deferredPrompt)
  if (snapshot.canPrompt !== canPrompt || snapshot.installed !== installed) {
    snapshot = { canPrompt, installed }
  }
  return snapshot
}

export function isStandalone() {
  return (
    window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true
  )
}

export function isIOS() {
  const ua = window.navigator.userAgent
  // iPadOS reports itself as a Mac, so also check for a touch screen
  return /iphone|ipad|ipod/i.test(ua) || (/macintosh/i.test(ua) && navigator.maxTouchPoints > 1)
}

export function useInstallPrompt() {
  const state = useSyncExternalStore(subscribe, getSnapshot, getSnapshot)

  async function promptInstall() {
    if (!deferredPrompt) return 'unavailable'
    deferredPrompt.prompt()
    const { outcome } = await deferredPrompt.userChoice
    deferredPrompt = null
    notify()
    return outcome // 'accepted' | 'dismissed'
  }

  return {
    canPrompt: state.canPrompt,
    installed: state.installed || isStandalone(),
    ios: isIOS(),
    promptInstall,
  }
}
