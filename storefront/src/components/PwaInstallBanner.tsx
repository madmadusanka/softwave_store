"use client"

import { useEffect, useState } from "react"

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>
}

const DISMISS_KEY = "softwave_pwa_dismissed_v1"

export default function PwaInstallBanner() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null)
  const [showIosTip, setShowIosTip] = useState(false)
  const [dismissed, setDismissed] = useState(true)
  const [installing, setInstalling] = useState(false)

  useEffect(() => {
    // 1. Register Service Worker for PWA installability & offline fallback
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // Ignore registration errors in unsupported/private contexts
      })
    }

    // 2. Skip banner if already running as installed standalone app
    const isStandalone =
      window.matchMedia?.("(display-mode: standalone)").matches ||
      Boolean((window.navigator as Navigator & { standalone?: boolean }).standalone)
    if (isStandalone) return

    try {
      if (sessionStorage.getItem(DISMISS_KEY) === "1") return
    } catch {
      // ignore storage errors
    }

    setDismissed(false)

    // 3. Detect iOS Safari (no beforeinstallprompt event on iOS)
    const ua = window.navigator.userAgent || ""
    const isIos = /iPad|iPhone|iPod/.test(ua)
    const isSafari = /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS/.test(ua)
    if (isIos && isSafari) {
      setShowIosTip(true)
    }

    // 4. Listen for Chrome/Android/Edge install prompt
    const onBeforeInstallPrompt = (e: Event) => {
      e.preventDefault()
      setDeferredPrompt(e as BeforeInstallPromptEvent)
    }

    const onAppInstalled = () => {
      setDeferredPrompt(null)
      setShowIosTip(false)
      setDismissed(true)
    }

    window.addEventListener("beforeinstallprompt", onBeforeInstallPrompt)
    window.addEventListener("appinstalled", onAppInstalled)

    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstallPrompt)
      window.removeEventListener("appinstalled", onAppInstalled)
    }
  }, [])

  const handleDismiss = () => {
    setDismissed(true)
    try {
      sessionStorage.setItem(DISMISS_KEY, "1")
    } catch {
      // ignore
    }
  }

  const handleInstall = async () => {
    if (!deferredPrompt) return
    setInstalling(true)
    try {
      await deferredPrompt.prompt()
      const choice = await deferredPrompt.userChoice
      if (choice.outcome === "accepted") {
        setDeferredPrompt(null)
        setDismissed(true)
      }
    } finally {
      setInstalling(false)
    }
  }

  if (dismissed || (!deferredPrompt && !showIosTip)) return null

  return (
    <aside
      className="pwa-install-banner"
      role="region"
      aria-label="Install Softwave Shop app"
    >
      <img
        src="/icons/icon-192.png"
        alt=""
        width={42}
        height={42}
        className="pwa-install-icon"
      />
      <div className="pwa-install-copy">
        <strong>Install Softwave Shop</strong>
        {deferredPrompt ? (
          <span className="muted">
            Add to your home screen for fast, app-like print ordering.
          </span>
        ) : (
          <span className="muted">
            Tap <strong>Share</strong> then <strong>Add to Home Screen</strong> to install.
          </span>
        )}
      </div>
      <div className="pwa-install-actions">
        {deferredPrompt && (
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={handleInstall}
            disabled={installing}
          >
            {installing ? "Installing..." : "Install App"}
          </button>
        )}
        <button
          type="button"
          className="btn btn-sm"
          onClick={handleDismiss}
          aria-label="Dismiss install prompt"
        >
          Not now
        </button>
      </div>
    </aside>
  )
}
