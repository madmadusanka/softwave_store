"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useCart } from "../lib/cart-context"
import { useUserMode } from "../lib/user-mode-context"
import { formatUserModeSummary } from "../lib/user-mode-rules"

export default function Header() {
  const { totalItemsCount } = useCart()
  const { mode, openModal } = useUserMode()
  const pathname = usePathname()
  const [hasActivePass, setHasActivePass] = useState(false)

  useEffect(() => {
    const checkPass = () => {
      try {
        const raw = localStorage.getItem("softwave_visit_pass_v1")
        setHasActivePass(Boolean(raw))
      } catch {
        setHasActivePass(false)
      }
    }
    checkPass()
    window.addEventListener("softwave-visit-pass-updated", checkPass)
    window.addEventListener("storage", checkPass)
    return () => {
      window.removeEventListener("softwave-visit-pass-updated", checkPass)
      window.removeEventListener("storage", checkPass)
    }
  }, [])

  return (
    <header className="site-header">
      <div className="container bar">
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <Link href="/" className="logo">
            Softwave<span>Shop</span>
          </Link>
          <a
            href={process.env.NEXT_PUBLIC_MAIN_SITE_URL || "https://softwave.lk"}
            target="_blank"
            rel="noreferrer"
            className="main-site-pill"
          >
            &larr; Softwave Main Site
          </a>
        </div>

        <nav className="nav-links">
          <Link href="/" className={pathname === "/" ? "active" : ""}>
            Browse
          </Link>
          <Link
            href="/promotions"
            className={pathname === "/promotions" ? "active" : ""}
          >
            Promotions
          </Link>
          <Link
            href="/visit"
            className={`visit-nav-link ${pathname === "/visit" ? "active" : ""}`}
          >
            Visit Store
            {hasActivePass && (
              <span
                className="visit-pass-dot"
                title="Active Showroom & Car Pass saved"
                aria-label="Active pass"
              />
            )}
          </Link>
          <button
            type="button"
            className={`mode-header-pill ${mode.enabled ? "active" : ""}`}
            onClick={openModal}
            title="Configure User Level Mode (Budget, Technical Expertise, Quality)"
          >
            <span className="mode-dot" aria-hidden="true" />
            <span>Mode: {formatUserModeSummary(mode)}</span>
          </button>
          <Link href="/cart" className="cart-btn">
            Cart <span className="count">{totalItemsCount}</span>
          </Link>
        </nav>
      </div>
    </header>
  )
}
