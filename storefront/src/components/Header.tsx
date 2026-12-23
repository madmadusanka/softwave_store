"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useCart } from "../lib/cart-context"
import { useUserMode } from "../lib/user-mode-context"
import { formatUserModeSummary } from "../lib/user-mode-rules"

export default function Header() {
  const { totalItemsCount } = useCart()
  const { mode, openModal } = useUserMode()
  const pathname = usePathname()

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
