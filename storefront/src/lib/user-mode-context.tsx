"use client"

import React, { createContext, useContext, useEffect, useState } from "react"
import type {
  BudgetLevel,
  ExpertiseLevel,
  QualityLevel,
  UserModeProfile,
} from "./api"
import {
  DEFAULT_USER_MODE,
  USER_MODE_PRESETS,
  detectPreset,
  type PresetDefinition,
} from "./user-mode-rules"

interface UserModeContextValue {
  mode: UserModeProfile
  hydrated: boolean
  welcomeOpen: boolean
  modalOpen: boolean
  openModal: () => void
  closeModal: () => void
  proceedToModeModal: () => void
  skipOnboarding: () => void
  setBudget: (budget: BudgetLevel) => void
  setExpertise: (expertise: ExpertiseLevel) => void
  setQuality: (quality: QualityLevel) => void
  setEnabled: (enabled: boolean) => void
  applyPreset: (presetId: PresetDefinition["id"]) => void
  resetMode: () => void
}

const UserModeContext = createContext<UserModeContextValue | null>(null)
const STORAGE_KEY = "softwave_user_mode_v1"
const ONBOARDING_KEY = "softwave_onboarding_seen_v1"

export function UserModeProvider({ children }: { children: React.ReactNode }) {
  const [mode, setMode] = useState<UserModeProfile>(DEFAULT_USER_MODE)
  const [hydrated, setHydrated] = useState(false)
  const [welcomeOpen, setWelcomeOpen] = useState(false)
  const [modalOpen, setModalOpen] = useState(false)

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<UserModeProfile>
        if (parsed.budget && parsed.expertise && parsed.quality) {
          setMode({
            budget: parsed.budget,
            expertise: parsed.expertise,
            quality: parsed.quality,
            preset: detectPreset(parsed.budget, parsed.expertise, parsed.quality),
            enabled: parsed.enabled !== false,
          })
        }
      }
      const seen = localStorage.getItem(ONBOARDING_KEY)
      if (!seen) {
        setWelcomeOpen(true)
      }
    } catch {
      // ignore storage errors
    }
    setHydrated(true)
  }, [])

  const markOnboardingSeen = () => {
    try {
      localStorage.setItem(ONBOARDING_KEY, "1")
    } catch {
      // ignore storage errors
    }
  }

  const proceedToModeModal = () => {
    markOnboardingSeen()
    setWelcomeOpen(false)
    setModalOpen(true)
  }

  const skipOnboarding = () => {
    markOnboardingSeen()
    setWelcomeOpen(false)
    setModalOpen(false)
  }

  const closeModal = () => {
    markOnboardingSeen()
    setModalOpen(false)
  }

  useEffect(() => {
    if (!hydrated) return
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(mode))
    } catch {
      // ignore storage errors
    }
  }, [mode, hydrated])

  const setBudget = (budget: BudgetLevel) => {
    setMode((prev) => ({
      ...prev,
      budget,
      enabled: true,
      preset: detectPreset(budget, prev.expertise, prev.quality),
    }))
  }

  const setExpertise = (expertise: ExpertiseLevel) => {
    setMode((prev) => ({
      ...prev,
      expertise,
      enabled: true,
      preset: detectPreset(prev.budget, expertise, prev.quality),
    }))
  }

  const setQuality = (quality: QualityLevel) => {
    setMode((prev) => ({
      ...prev,
      quality,
      enabled: true,
      preset: detectPreset(prev.budget, prev.expertise, quality),
    }))
  }

  const setEnabled = (enabled: boolean) => {
    setMode((prev) => ({ ...prev, enabled }))
  }

  const applyPreset = (presetId: PresetDefinition["id"]) => {
    const found = USER_MODE_PRESETS.find((p) => p.id === presetId)
    if (!found) return
    setMode({
      budget: found.budget,
      expertise: found.expertise,
      quality: found.quality,
      preset: found.id,
      enabled: true,
    })
  }

  const resetMode = () => {
    setMode(DEFAULT_USER_MODE)
  }

  return (
    <UserModeContext.Provider
      value={{
        mode,
        hydrated,
        welcomeOpen,
        modalOpen,
        openModal: () => {
          setWelcomeOpen(false)
          setModalOpen(true)
        },
        closeModal,
        proceedToModeModal,
        skipOnboarding,
        setBudget,
        setExpertise,
        setQuality,
        setEnabled,
        applyPreset,
        resetMode,
      }}
    >
      {children}
    </UserModeContext.Provider>
  )
}

export function useUserMode() {
  const ctx = useContext(UserModeContext)
  if (!ctx) throw new Error("useUserMode must be used within UserModeProvider")
  return ctx
}
