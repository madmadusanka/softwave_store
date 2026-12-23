"use client"

import { useEffect, useRef, useState } from "react"

const STORAGE_KEY = "softwave_snow_enabled_v1"

function isDecemberSeason(date: Date = new Date()): boolean {
  // Month is 0-indexed: 11 = December (automatically ends on Jan 1)
  return date.getMonth() === 11
}

interface Flake {
  x: number
  y: number
  r: number
  vy: number
  vx: number
  driftPhase: number
  alpha: number
  tint: "white" | "ice"
}

export default function SeasonalSnow() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const [inSeason, setInSeason] = useState(false)
  const [enabled, setEnabled] = useState(true)
  const [reducedMotion, setReducedMotion] = useState(false)

  useEffect(() => {
    if (!isDecemberSeason()) return
    setInSeason(true)

    const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)")
    if (mq?.matches) {
      setReducedMotion(true)
      setEnabled(false)
      return
    }

    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      if (saved === "0") setEnabled(false)
    } catch {
      // ignore storage errors
    }
  }, [])

  useEffect(() => {
    if (!inSeason || !enabled || reducedMotion) return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    let animId = 0
    let width = window.innerWidth
    let height = window.innerHeight
    const dpr = Math.min(window.devicePixelRatio || 1, 2)

    const resize = () => {
      width = window.innerWidth
      height = window.innerHeight
      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    window.addEventListener("resize", resize)

    const count = width < 640 ? 34 : 62
    const flakes: Flake[] = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 1.5 + Math.random() * 3.2,
      vy: 0.45 + Math.random() * 1.05,
      vx: (Math.random() - 0.5) * 0.35,
      driftPhase: Math.random() * Math.PI * 2,
      alpha: 0.38 + Math.random() * 0.45,
      tint: Math.random() > 0.35 ? "white" : "ice",
    }))

    let tick = 0
    const render = () => {
      tick += 0.012
      ctx.clearRect(0, 0, width, height)

      for (const f of flakes) {
        f.y += f.vy
        f.x += f.vx + Math.sin(tick + f.driftPhase) * 0.35

        if (f.y > height + 8) {
          f.y = -8
          f.x = Math.random() * width
        }
        if (f.x > width + 8) f.x = -8
        if (f.x < -8) f.x = width + 8

        ctx.beginPath()
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2)
        ctx.fillStyle =
          f.tint === "white"
            ? `rgba(255, 255, 255, ${f.alpha})`
            : `rgba(186, 230, 253, ${f.alpha})`
        ctx.shadowColor = "rgba(13, 52, 114, 0.16)"
        ctx.shadowBlur = 3
        ctx.fill()
      }

      animId = window.requestAnimationFrame(render)
    }

    animId = window.requestAnimationFrame(render)

    return () => {
      window.cancelAnimationFrame(animId)
      window.removeEventListener("resize", resize)
    }
  }, [inSeason, enabled, reducedMotion])

  const toggleSnow = () => {
    const next = !enabled
    setEnabled(next)
    setReducedMotion(false)
    try {
      localStorage.setItem(STORAGE_KEY, next ? "1" : "0")
    } catch {
      // ignore
    }
  }

  if (!inSeason) return null

  return (
    <>
      {enabled && !reducedMotion && (
        <canvas
          ref={canvasRef}
          className="seasonal-snow-canvas"
          aria-hidden="true"
        />
      )}
      <button
        type="button"
        className={`seasonal-snow-toggle ${enabled ? "active" : ""}`}
        onClick={toggleSnow}
        title="Toggle December seasonal snowfall"
        aria-pressed={enabled}
      >
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M12 2v20M2 12h20M4.93 4.93l14.14 14.14M19.07 4.93L4.93 19.07" />
        </svg>
        <span>{enabled ? "Snow On" : "Snow Off"}</span>
      </button>
    </>
  )
}
