"use client"

import Link from "next/link"
import { useCart } from "../lib/cart-context"

export default function Header() {
  const { totalItemsCount } = useCart()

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
          <Link href="/">Browse</Link>
          <Link href="/whatsapp-bot">WhatsApp Bot</Link>
          <Link href="/cart" className="cart-btn">
            Cart <span className="count">{totalItemsCount}</span>
          </Link>
        </nav>
      </div>
    </header>
  )
}
