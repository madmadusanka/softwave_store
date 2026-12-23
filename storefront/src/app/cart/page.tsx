"use client"

import { useState } from "react"
import Link from "next/link"
import { useCart } from "../../lib/cart-context"
import { formatLkr } from "../../lib/api"

const WHATSAPP_NUMBER = "94777389522"

type TrackingMode = "milestones" | "detailed" | "ready_only"

const TRACKING_MODE_OPTIONS: Array<{
  id: TrackingMode
  label: string
  whatsappText: string
  hint: string
}> = [
  {
    id: "milestones",
    label: "Key Milestones",
    whatsappText: "Key Milestones (Artwork, Printing & Ready)",
    hint: "Updates when artwork is approved, printing starts, and job is ready.",
  },
  {
    id: "detailed",
    label: "Detailed Updates",
    whatsappText: "Detailed Step-by-Step Progress Updates",
    hint: "Updates at every stage including finishing and quality check.",
  },
  {
    id: "ready_only",
    label: "Ready Only",
    whatsappText: "Notify When Ready for Pickup / Dispatched",
    hint: "Single update when your order is ready.",
  },
]

export default function CartPage() {
  const {
    items,
    removeItem,
    standardSubtotalLkr,
    hasCustomItems,
    promoCode,
    appliedPromotions,
    discountTotalLkr,
    finalSubtotalLkr,
    promoLoading,
    promoError,
    applyPromoCode,
    removePromoCode,
  } = useCart()

  const [customerName, setCustomerName] = useState("")
  const [customerPhone, setCustomerPhone] = useState("")
  const [promoInput, setPromoInput] = useState("")
  const [trackJobProgress, setTrackJobProgress] = useState(false)
  const [trackingMode, setTrackingMode] = useState<TrackingMode>("milestones")

  const handleApplyPromo = async (e: React.FormEvent) => {
    e.preventDefault()
    const ok = await applyPromoCode(promoInput)
    if (ok) {
      setPromoInput("")
    }
  }

  const handleContinueOnWhatsApp = () => {
    if (!items.length) return
    const origin =
      typeof window !== "undefined" ? window.location.origin : ""
    const lines = items.map((item, index) => {
      const options = Object.entries(item.options || {}).filter(([, value]) => value)
      const artworkFileLine = item.artwork_files?.length
        ? `   Artwork files: ${item.artwork_files
            .map((f) => `${f.name} (${origin}${f.url})`)
            .join(", ")}`
        : ""
      const referenceFileLine = item.reference_files?.length
        ? `   Example / reference files: ${item.reference_files
            .map((f) => `${f.name} (${origin}${f.url})`)
            .join(", ")}`
        : ""
      return [
        `${index + 1}. ${item.product_title}`,
        `   Quantity: ${item.quantity}`,
        ...options.map(([key, value]) => `   ${key}: ${value}`),
        item.is_custom_quote
          ? "   Price: Please quote"
          : `   Estimated: ${formatLkr(item.unit_price_lkr * item.quantity)}`,
        item.personalisation_text ? `   Personalisation: ${item.personalisation_text}` : "",
        `   Artwork: ${item.artwork_status === "has_artwork" ? "Ready artwork" : "Design support needed"}`,
        item.artwork_notes
          ? `   ${
              item.artwork_status === "has_artwork"
                ? "Artwork notes"
                : "Design description"
            }: ${item.artwork_notes}`
          : "",
        artworkFileLine,
        referenceFileLine,
      ].filter(Boolean).join("\n")
    })
    const promoLines = appliedPromotions.map((p) => {
      const label = p.is_automatic ? `${p.code} (Auto)` : p.code
      return `Promotion applied (${label}): -${formatLkr(p.discount_amount_lkr)}`
    })
    const selectedTracking = TRACKING_MODE_OPTIONS.find(
      (opt) => opt.id === trackingMode
    )
    const message = [
      "Hi Softwave, I'd like to order:",
      "",
      ...lines,
      "",
      `Standard subtotal: ${formatLkr(standardSubtotalLkr)}${hasCustomItems ? " (custom items need a quote)" : ""}`,
      ...promoLines,
      discountTotalLkr > 0
        ? `Estimated total after discount: ${formatLkr(finalSubtotalLkr)}`
        : "",
      customerName.trim() ? `Name: ${customerName.trim()}` : "",
      customerPhone.trim() ? `Contact number: ${customerPhone.trim()}` : "",
      trackJobProgress && selectedTracking
        ? `Job Progress Tracking: Requested — ${selectedTracking.whatsappText}`
        : "",
      "Please confirm the final price and delivery options.",
    ].filter(Boolean).join("\n")
    window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`, "_blank", "noopener,noreferrer")
  }

  return (
    <div className="container" style={{ padding: "32px 20px 64px" }}>
      <h1 style={{ margin: "0 0 8px", fontSize: 30 }}>Review Your Order</h1>
      <p className="muted" style={{ marginTop: 0 }}>
        Edit selections or add more items before continuing to WhatsApp checkout.
      </p>

      {items.length === 0 && (
        <div className="panel" style={{ marginTop: 24, textAlign: "center", padding: 40 }}>
          <p className="muted" style={{ marginBottom: 16 }}>
            Your cart is currently empty.
          </p>
          <Link href="/" className="btn btn-primary">
            Browse Softwave Catalog
          </Link>
        </div>
      )}

      {items.length > 0 && (
        <div
          className="cart-layout"
          style={{ marginTop: 24 }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {items.map((item) => (
              <div
                key={item.lineId}
                className="panel"
                style={{ display: "flex", gap: 16, alignItems: "flex-start" }}
              >
                {item.image && (
                  <img
                    src={item.image}
                    alt={item.product_title}
                    style={{
                      width: 88,
                      height: 88,
                      borderRadius: 10,
                      objectFit: "cover",
                      flexShrink: 0,
                    }}
                  />
                )}
                <div style={{ flex: 1 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
                    <strong>{item.product_title}</strong>
                    <strong style={{ color: item.is_custom_quote ? "#fbbf24" : "var(--brand-2)" }}>
                      {item.is_custom_quote
                        ? "Quote required"
                        : formatLkr(item.unit_price_lkr * item.quantity)}
                    </strong>
                  </div>

                  <div className="muted" style={{ marginTop: 4 }}>
                    Quantity: <strong>{item.quantity}</strong> • Team: {item.responsible_brand}
                    {!item.is_custom_quote && ` • ${formatLkr(item.unit_price_lkr)} / unit`}
                  </div>

                  {Object.keys(item.options || {}).length > 0 && (
                    <div className="muted" style={{ marginTop: 6 }}>
                      {Object.entries(item.options)
                        .filter(([, v]) => Boolean(v))
                        .map(([k, v]) => `${k}: ${v}`)
                        .join(" • ")}
                    </div>
                  )}

                  {item.personalisation_text && (
                    <div className="muted" style={{ marginTop: 4 }}>
                      Personalisation: &ldquo;{item.personalisation_text}&rdquo;
                    </div>
                  )}

                  <div className="muted" style={{ marginTop: 4 }}>
                    Artwork:{" "}
                    {item.artwork_status === "has_artwork"
                      ? "Customer has print-ready artwork"
                      : "Needs Softwave design support"}
                    {item.artwork_notes ? ` (${item.artwork_notes})` : ""}
                  </div>

                  {item.artwork_files && item.artwork_files.length > 0 && (
                    <div className="muted" style={{ marginTop: 4 }}>
                      Uploaded artwork:{" "}
                      {item.artwork_files.map((f, idx) => (
                        <span key={`${f.url}-${idx}`}>
                          {idx > 0 ? ", " : ""}
                          <a
                            href={f.url}
                            target="_blank"
                            rel="noreferrer"
                            style={{ color: "var(--brand)", textDecoration: "underline" }}
                          >
                            {f.name}
                          </a>
                        </span>
                      ))}
                    </div>
                  )}

                  {item.reference_files && item.reference_files.length > 0 && (
                    <div className="muted" style={{ marginTop: 4 }}>
                      Example artworks:{" "}
                      {item.reference_files.map((f, idx) => (
                        <span key={`${f.url}-${idx}`}>
                          {idx > 0 ? ", " : ""}
                          <a
                            href={f.url}
                            target="_blank"
                            rel="noreferrer"
                            style={{ color: "var(--brand)", textDecoration: "underline" }}
                          >
                            {f.name}
                          </a>
                        </span>
                      ))}
                    </div>
                  )}

                  <div style={{ display: "flex", gap: 10, marginTop: 12 }}>
                    <Link
                      href={`/products/${item.handle}?edit=${encodeURIComponent(item.lineId)}`}
                      className="btn btn-sm"
                    >
                      Edit Selections
                    </Link>
                    <button
                      type="button"
                      onClick={() => removeItem(item.lineId)}
                      className="btn btn-sm"
                      style={{ color: "var(--danger)" }}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="panel">
            <h2 style={{ margin: "0 0 14px", fontSize: 18 }}>Order Summary</h2>

            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
              <span className="muted">Standard Priced Items</span>
              <strong>{formatLkr(standardSubtotalLkr)}</strong>
            </div>

            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
              <span className="muted">Custom / Quote Items</span>
              <strong style={{ color: hasCustomItems ? "#fbbf24" : "var(--muted)" }}>
                {hasCustomItems ? "Quote required" : "None"}
              </strong>
            </div>

            <div className="promo-box">
              <form onSubmit={handleApplyPromo} className="promo-form">
                <input
                  type="text"
                  className="input"
                  placeholder="Enter promo code (e.g. WELCOME10)"
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                  disabled={promoLoading || standardSubtotalLkr <= 0}
                />
                <button
                  type="submit"
                  className="btn btn-primary btn-sm"
                  disabled={promoLoading || !promoInput.trim() || standardSubtotalLkr <= 0}
                >
                  {promoLoading ? "..." : "Apply"}
                </button>
              </form>

              {promoError && (
                <div className="promo-error">{promoError}</div>
              )}

              {appliedPromotions.length > 0 && (
                <div className="promo-applied-list">
                  {appliedPromotions.map((promo) => (
                    <div key={promo.id} className="promo-applied-pill">
                      <span>
                        <strong>{promo.code}</strong>
                        {promo.is_automatic ? " (Auto)" : ""} &middot; -
                        {formatLkr(promo.discount_amount_lkr)}
                      </span>
                      {!promo.is_automatic &&
                        promoCode.toLowerCase() === promo.code.toLowerCase() && (
                          <button
                            type="button"
                            onClick={removePromoCode}
                            className="promo-remove-btn"
                            aria-label={`Remove ${promo.code}`}
                          >
                            &times;
                          </button>
                        )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {discountTotalLkr > 0 && (
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  marginBottom: 8,
                  color: "#15803d",
                }}
              >
                <span>Promotion Discount</span>
                <strong>-{formatLkr(discountTotalLkr)}</strong>
              </div>
            )}

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                paddingTop: 10,
                marginTop: 6,
                borderTop: "1px solid var(--line)",
                fontSize: 16,
              }}
            >
              <strong>Estimated Total</strong>
              <strong style={{ color: "var(--brand)" }}>
                {formatLkr(finalSubtotalLkr)}
              </strong>
            </div>

            <div
              className="notice"
              style={{ margin: "14px 0", fontSize: 12, lineHeight: 1.5 }}
            >
              <strong>What is included in this total:</strong>
              <br />
              {hasCustomItems
                ? "Displayed LKR total covers standard priced items only. Custom-quoted items, design support fees (if any), and delivery charges (LKR 450 delivery or Free pickup) will be confirmed on WhatsApp."
                : "Displayed LKR total covers all configured standard print items. Delivery charges (LKR 450 delivery or Free showroom pickup) will be added on WhatsApp before payment."}
            </div>

            <div className="form-field">
              <label>Your Name (Optional)</label>
              <input
                type="text"
                className="input"
                placeholder="e.g. Kasun Silva"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
              />
            </div>

            <div className="form-field">
              <label>WhatsApp Phone Number (Optional)</label>
              <input
                type="text"
                className="input"
                placeholder="e.g. 94771234567"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
              />
            </div>

            <div className="track-mode-box">
              <label className="track-mode-toggle">
                <input
                  type="checkbox"
                  checked={trackJobProgress}
                  onChange={(e) => setTrackJobProgress(e.target.checked)}
                />
                <span>
                  <strong>Request Job Progress Tracking</strong>
                  <small className="muted" style={{ display: "block" }}>
                    Ask Softwave to send you job progress updates on WhatsApp.
                  </small>
                </span>
              </label>

              {trackJobProgress && (
                <div className="track-mode-options">
                  <div className="chip-row">
                    {TRACKING_MODE_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        className={`chip ${trackingMode === opt.id ? "active" : ""}`}
                        onClick={() => setTrackingMode(opt.id)}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                  <div className="muted" style={{ fontSize: 12, marginTop: 6 }}>
                    {
                      TRACKING_MODE_OPTIONS.find((opt) => opt.id === trackingMode)
                        ?.hint
                    }
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={handleContinueOnWhatsApp}
              disabled={!items.length}
              className="btn btn-wa btn-block"
              style={{ padding: "13px 18px", fontSize: 15 }}
            >
              Continue on WhatsApp
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
