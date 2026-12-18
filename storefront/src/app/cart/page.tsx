"use client"

import { useState } from "react"
import Link from "next/link"
import { useCart } from "../../lib/cart-context"
import { formatLkr } from "../../lib/api"

const WHATSAPP_NUMBER = "94777389522"

export default function CartPage() {
  const {
    items,
    removeItem,
    clearCart,
    standardSubtotalLkr,
    hasCustomItems,
  } = useCart()

  const [customerName, setCustomerName] = useState("")
  const [customerPhone, setCustomerPhone] = useState("")
  const handleContinueOnWhatsApp = () => {
    if (!items.length) return
    const lines = items.map((item, index) => {
      const options = Object.entries(item.options || {}).filter(([, value]) => value)
      return [
        `${index + 1}. ${item.product_title}`,
        `   Quantity: ${item.quantity}`,
        ...options.map(([key, value]) => `   ${key}: ${value}`),
        item.is_custom_quote
          ? "   Price: Please quote"
          : `   Estimated: ${formatLkr(item.unit_price_lkr * item.quantity)}`,
        item.personalisation_text ? `   Personalisation: ${item.personalisation_text}` : "",
        `   Artwork: ${item.artwork_status === "has_artwork" ? "Ready artwork" : "Design support needed"}`,
        item.artwork_notes ? `   Artwork notes: ${item.artwork_notes}` : "",
      ].filter(Boolean).join("\n")
    })
    const message = [
      "Hi Softwave, I'd like to order:",
      "",
      ...lines,
      "",
      `Estimated subtotal: ${formatLkr(standardSubtotalLkr)}${hasCustomItems ? " (custom items need a quote)" : ""}`,
      customerName.trim() ? `Name: ${customerName.trim()}` : "",
      customerPhone.trim() ? `Contact number: ${customerPhone.trim()}` : "",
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
