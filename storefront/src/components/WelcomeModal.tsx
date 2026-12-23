"use client"

import { useEffect } from "react"
import { useUserMode } from "../lib/user-mode-context"

export default function WelcomeModal() {
  const { welcomeOpen, proceedToModeModal, skipOnboarding } = useUserMode()

  useEffect(() => {
    if (!welcomeOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") skipOnboarding()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [welcomeOpen, skipOnboarding])

  if (!welcomeOpen) return null

  return (
    <div
      className="mode-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="welcome-modal-title"
      onClick={skipOnboarding}
    >
      <div
        className="mode-modal welcome-modal"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="welcome-hero">
          <span className="badge badge-store" style={{ marginBottom: 10 }}>
            SOFTWAVE PRINTING &amp; PACKAGING · COLOMBO 05
          </span>
          <h2 id="welcome-modal-title" style={{ margin: "4px 0 8px", fontSize: 26, lineHeight: 1.15 }}>
            Welcome to Softwave Shop
          </h2>
          <p style={{ margin: 0, fontSize: 14, color: "#d3dfef", lineHeight: 1.6 }}>
            Configure business cards, brochures, books, packaging, signage, and personalised gifts in LKR—and complete your order directly with our team on WhatsApp.
          </p>
        </div>

        <div className="welcome-highlights">
          <div className="welcome-highlight-item">
            <strong>Tailored Product Options</strong>
            <span className="muted">
              Set your budget, expertise, and quality next so we show the right print specs for you.
            </span>
          </div>
          <div className="welcome-highlight-item">
            <strong>Print-Ready or Design Support</strong>
            <span className="muted">
              Upload ready artwork or describe your idea with example files for our Colombo design team.
            </span>
          </div>
          <div className="welcome-highlight-item">
            <strong>Direct WhatsApp Confirmation</strong>
            <span className="muted">
              Review your LKR estimate and request WhatsApp job progress updates in one click.
            </span>
          </div>
        </div>

        <div className="mode-modal-footer">
          <button type="button" className="btn btn-sm" onClick={skipOnboarding}>
            Skip
          </button>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={proceedToModeModal}
          >
            Next: Set User Level Mode &rarr;
          </button>
        </div>
      </div>
    </div>
  )
}
