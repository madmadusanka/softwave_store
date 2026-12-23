"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  ActivePromotion,
  fetchActivePromotions,
  formatLkr,
} from "../../lib/api"
import { useCart } from "../../lib/cart-context"

function formatOfferHeadline(promo: ActivePromotion): string {
  if (promo.value === null) return "Special Offer"
  if (promo.application_method_type === "percentage") {
    return `${promo.value}% OFF`
  }
  if (promo.application_method_type === "fixed") {
    return `${formatLkr(promo.value)} OFF`
  }
  return "Special Offer"
}

function formatOfferTarget(promo: ActivePromotion): string {
  if (promo.target_type === "shipping_methods") {
    return "Applies to delivery charges"
  }
  if (promo.type === "buyget") {
    return "Buy X Get Y offer on eligible items"
  }
  return "Applies to eligible standard LKR print items"
}

function formatExpiry(endsAt: string | null): string | null {
  if (!endsAt) return null
  const d = new Date(endsAt)
  if (Number.isNaN(d.getTime())) return null
  return d.toLocaleDateString("en-LK", {
    year: "numeric",
    month: "short",
    day: "numeric",
  })
}

export default function PromotionsPage() {
  const router = useRouter()
  const {
    items,
    promoCode,
    applyPromoCode,
    standardSubtotalLkr,
    promoLoading,
  } = useCart()

  const [promotions, setPromotions] = useState<ActivePromotion[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [copiedCode, setCopiedCode] = useState("")
  const [statusMessage, setStatusMessage] = useState<{
    code: string
    type: "success" | "error"
    text: string
  } | null>(null)

  useEffect(() => {
    fetchActivePromotions()
      .then((res) => setPromotions(res.promotions || []))
      .catch((err) =>
        setError(err?.message || "Could not load active promotions right now.")
      )
      .finally(() => setLoading(false))
  }, [])

  const handleCopy = (code: string) => {
    if (!code) return
    navigator.clipboard?.writeText(code).catch(() => {})
    setCopiedCode(code)
    setTimeout(() => setCopiedCode(""), 2000)
  }

  const handleApplyToCart = async (code: string) => {
    setStatusMessage(null)
    if (standardSubtotalLkr <= 0) {
      setStatusMessage({
        code,
        type: "error",
        text: "Add a standard LKR product to your cart first, then apply this code.",
      })
      return
    }
    const ok = await applyPromoCode(code)
    if (ok) {
      setStatusMessage({
        code,
        type: "success",
        text: `Applied ${code} to your cart!`,
      })
      router.push("/cart")
    } else {
      setStatusMessage({
        code,
        type: "error",
        text: `Code ${code} does not match the current items in your cart.`,
      })
    }
  }

  return (
    <div className="container" style={{ padding: "32px 20px 64px" }}>
      <div className="promo-page-header">
        <div>
          <span className="eyebrow">SOFTWAVE DEALS &amp; DISCOUNTS</span>
          <h1 style={{ margin: "6px 0 8px", fontSize: 32 }}>
            Active Promotions
          </h1>
          <p className="muted" style={{ margin: 0, maxWidth: 620 }}>
            Save on standard LKR print orders. Copy a promo code to use at
            checkout, or enjoy automatic offers applied directly in your cart.
          </p>
        </div>
        <Link href="/" className="btn">
          Browse Catalog
        </Link>
      </div>

      {loading && (
        <div className="panel muted" style={{ marginTop: 24 }}>
          Loading active promotions...
        </div>
      )}

      {error && (
        <div className="notice" style={{ marginTop: 24 }}>
          <strong>Could not load promotions.</strong>
          <div className="muted" style={{ marginTop: 4 }}>
            {error}
          </div>
        </div>
      )}

      {!loading && !error && promotions.length === 0 && (
        <div
          className="panel"
          style={{ marginTop: 24, textAlign: "center", padding: 48 }}
        >
          <h2 style={{ margin: "0 0 8px", fontSize: 20 }}>
            No active promotions right now
          </h2>
          <p className="muted" style={{ margin: "0 0 20px" }}>
            Check back soon for seasonal offers, or explore our print catalog.
          </p>
          <Link href="/" className="btn btn-primary">
            Explore Print Products
          </Link>
        </div>
      )}

      {!loading && !error && promotions.length > 0 && (
        <div className="promo-grid" style={{ marginTop: 24 }}>
          {promotions.map((promo) => {
            const expiry = formatExpiry(promo.ends_at)
            const isApplied =
              !promo.is_automatic &&
              promoCode.toLowerCase() === promo.code.toLowerCase() &&
              items.length > 0
            const cardMsg =
              statusMessage?.code === promo.code ? statusMessage : null

            return (
              <div key={promo.id} className="panel promo-card">
                <div className="promo-card-top">
                  <span className="promo-offer-value">
                    {formatOfferHeadline(promo)}
                  </span>
                  <span
                    className={`badge ${
                      promo.is_automatic ? "badge-wa" : "badge-store"
                    }`}
                  >
                    {promo.is_automatic ? "Automatic" : "Promo Code"}
                  </span>
                </div>

                {promo.campaign_name && (
                  <strong style={{ fontSize: 16 }}>
                    {promo.campaign_name}
                  </strong>
                )}

                <p className="muted" style={{ margin: 0 }}>
                  {formatOfferTarget(promo)}
                </p>

                {expiry && (
                  <div className="muted" style={{ fontSize: 12 }}>
                    Valid until <strong>{expiry}</strong>
                  </div>
                )}

                <div className="promo-card-footer">
                  {promo.is_automatic ? (
                    <div className="promo-auto-note">
                      <span>Applied automatically in your cart</span>
                      <Link href="/" className="btn btn-primary btn-sm">
                        Shop Now
                      </Link>
                    </div>
                  ) : (
                    <>
                      <div className="promo-code-row">
                        <code className="promo-code-display">{promo.code}</code>
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => handleCopy(promo.code)}
                        >
                          {copiedCode === promo.code ? "Copied!" : "Copy Code"}
                        </button>
                      </div>

                      <button
                        type="button"
                        className="btn btn-primary btn-sm btn-block"
                        disabled={promoLoading || isApplied}
                        onClick={() => handleApplyToCart(promo.code)}
                      >
                        {isApplied ? "Applied in Cart" : "Apply to Cart"}
                      </button>

                      {cardMsg && (
                        <div
                          style={{
                            fontSize: 12,
                            color:
                              cardMsg.type === "error" ? "#dc2626" : "#15803d",
                          }}
                        >
                          {cardMsg.text}
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
