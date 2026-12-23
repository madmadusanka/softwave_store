"use client"

import { useEffect } from "react"
import type { BudgetLevel, ExpertiseLevel, QualityLevel } from "../lib/api"
import { useUserMode } from "../lib/user-mode-context"
import {
  BUDGET_LABELS,
  EXPERTISE_LABELS,
  QUALITY_LABELS,
  USER_MODE_PRESETS,
} from "../lib/user-mode-rules"

const BUDGET_OPTIONS: BudgetLevel[] = ["economy", "balanced", "flexible"]
const EXPERTISE_OPTIONS: ExpertiseLevel[] = ["beginner", "intermediate", "pro"]
const QUALITY_OPTIONS: QualityLevel[] = ["standard", "premium", "luxury"]

export default function UserModeModal() {
  const {
    mode,
    modalOpen,
    closeModal,
    skipOnboarding,
    setBudget,
    setExpertise,
    setQuality,
    setEnabled,
    applyPreset,
    resetMode,
  } = useUserMode()

  useEffect(() => {
    if (!modalOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeModal()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [modalOpen, closeModal])

  if (!modalOpen) return null

  return (
    <div
      className="mode-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="user-mode-modal-title"
      onClick={closeModal}
    >
      <div className="mode-modal" onClick={(e) => e.stopPropagation()}>
        <div className="mode-modal-header">
          <div>
            <span className="eyebrow">USER LEVEL MODE</span>
            <h2 id="user-mode-modal-title" style={{ margin: "4px 0 2px", fontSize: 22 }}>
              Tailor your print configurator
            </h2>
            <p className="muted" style={{ margin: 0 }}>
              Choose your budget, technical expertise, and quality target to enable the most relevant product options.
            </p>
          </div>
          <button
            type="button"
            className="mode-close-btn"
            onClick={closeModal}
            aria-label="Close User Level Mode settings"
          >
            &times;
          </button>
        </div>

        <div className="mode-toggle-row">
          <div>
            <strong style={{ fontSize: 14 }}>Enable User Level Mode</strong>
            <div className="muted">
              {mode.enabled
                ? "Product pages highlight and enable options matching your criteria."
                : "Disabled — every product property and option is shown unlocked."}
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-label="Enable User Level Mode"
            aria-checked={mode.enabled}
            className="mode-switch"
            onClick={() => setEnabled(!mode.enabled)}
          >
            <span>{mode.enabled ? "On" : "Off"}</span>
            <span className="mode-switch-track" aria-hidden="true">
              <span className="mode-switch-thumb" />
            </span>
          </button>
        </div>

        <div className={`mode-modal-body ${!mode.enabled ? "mode-dimmed" : ""}`}>
          {/* Quick Presets */}
          <div className="mode-section">
            <span className="option-label">Quick Presets</span>
            <div className="mode-preset-grid">
              {USER_MODE_PRESETS.map((preset) => {
                const active = mode.enabled && mode.preset === preset.id
                return (
                  <button
                    key={preset.id}
                    type="button"
                    className={`mode-preset-card ${active ? "active" : ""}`}
                    onClick={() => applyPreset(preset.id)}
                  >
                    <strong>{preset.label}</strong>
                    <span>{preset.tagline}</span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Budget */}
          <div className="mode-section">
            <div className="mode-criterion-head">
              <span className="option-label" style={{ marginBottom: 0 }}>
                1. Budget
              </span>
              <span className="muted">{BUDGET_LABELS[mode.budget].hint}</span>
            </div>
            <div className="mode-segment-row">
              {BUDGET_OPTIONS.map((b) => (
                <button
                  key={b}
                  type="button"
                  className={`mode-segment-btn ${
                    mode.enabled && mode.budget === b ? "active" : ""
                  }`}
                  onClick={() => setBudget(b)}
                >
                  {BUDGET_LABELS[b].label}
                </button>
              ))}
            </div>
          </div>

          {/* Technical Expertise */}
          <div className="mode-section">
            <div className="mode-criterion-head">
              <span className="option-label" style={{ marginBottom: 0 }}>
                2. Technical Expertise
              </span>
              <span className="muted">{EXPERTISE_LABELS[mode.expertise].hint}</span>
            </div>
            <div className="mode-segment-row">
              {EXPERTISE_OPTIONS.map((ex) => (
                <button
                  key={ex}
                  type="button"
                  className={`mode-segment-btn ${
                    mode.enabled && mode.expertise === ex ? "active" : ""
                  }`}
                  onClick={() => setExpertise(ex)}
                >
                  {EXPERTISE_LABELS[ex].label}
                </button>
              ))}
            </div>
          </div>

          {/* Quality */}
          <div className="mode-section">
            <div className="mode-criterion-head">
              <span className="option-label" style={{ marginBottom: 0 }}>
                3. Quality
              </span>
              <span className="muted">{QUALITY_LABELS[mode.quality].hint}</span>
            </div>
            <div className="mode-segment-row">
              {QUALITY_OPTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  className={`mode-segment-btn ${
                    mode.enabled && mode.quality === q ? "active" : ""
                  }`}
                  onClick={() => setQuality(q)}
                >
                  {QUALITY_LABELS[q].label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mode-modal-footer">
          <button type="button" className="btn btn-sm" onClick={resetMode}>
            Reset to Default
          </button>
          <div style={{ display: "flex", gap: 8 }}>
            <button type="button" className="btn btn-sm" onClick={skipOnboarding}>
              Skip
            </button>
            <button type="button" className="btn btn-primary btn-sm" onClick={closeModal}>
              Apply &amp; Continue
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
