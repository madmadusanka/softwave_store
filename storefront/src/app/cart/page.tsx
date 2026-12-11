"use client"

import { useState } from "react"
import Link from "next/link"
import { useCart } from "../../lib/cart-context"
import {
  WhatsAppOrderRecord,
  createWhatsAppOrder,
  formatLkr,
} from "../../lib/api"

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
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState("")
  const [createdOrder, setCreatedOrder] = useState<WhatsAppOrderRecord | null>(
    null
  )

  const handleContinueOnWhatsApp = async () => {
    if (!items.length) return
    setSubmitting(true)
    setError("")
    try {
      const payload = {
        customer_name: customerName.trim() || undefined,
        customer_phone: customerPhone.trim() || undefined,
        items: items.map((i) => ({
          product_id: i.product_id,
          product_title: i.product_title,
          handle: i.handle,
          variant_id: i.variant_id,
          variant_title: i.variant_title,
          quantity: i.quantity,
          min_quantity: i.min_quantity,
          unit_price_lkr: i.unit_price_lkr,
          line_total_lkr: i.is_custom_quote ? 0 : i.unit_price_lkr * i.quantity,
          is_custom_quote: i.is_custom_quote,
          responsible_brand: i.responsible_brand,
          options: i.options,
          personalisation_text: i.personalisation_text,
          artwork_status: i.artwork_status,
          artwork_notes: i.artwork_notes,
        })),
      }

      const { order } = await createWhatsAppOrder(payload)
      setCreatedOrder(order)
      clearCart()
    } catch (err: any) {
      setError(
        err?.message ||
          "Could not save cart to Medusa backend. Make sure the server is running on port 9000."
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="container" style={{ padding: "32px 20px 64px" }}>
      <h1 style={{ margin: "0 0 8px", fontSize: 30 }}>Review Your Order</h1>
      <p className="muted" style={{ marginTop: 0 }}>
        Edit selections or add more items before continuing to WhatsApp checkout.
      </p>

      {createdOrder && (
        <div className="wa-panel" style={{ marginTop: 20 }}>
          <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
            <div>
              <span className="badge badge-wa">Cart Saved</span>
              <h2 style={{ margin: "8px 0 4px" }}>
                Order Reference: <span style={{ fontFamily: "monospace" }}>{createdOrder.reference}</span>
              </h2>
              <p className="muted" style={{ margin: 0 }}>
                Send the prefilled message on WhatsApp. Our bot already has your exact products,
                quantities, and options — it will only ask for missing checkout details.
              </p>
            </div>
          </div>

          <pre
            style={{
              background: "#07150d",
              border: "1px solid #1d5c36",
              borderRadius: 10,
              padding: 14,
              fontSize: 13,
              whiteSpace: "pre-wrap",
              margin: "16px 0",
            }}
          >
            {createdOrder.prefilled_message}
          </pre>

          <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
            <a
              href={createdOrder.whatsapp_link}
              target="_blank"
              rel="noreferrer"
              className="btn btn-wa"
            >
              Open WhatsApp (wa.me) &rarr;
            </a>
            <Link
              href={`/whatsapp-bot?ref=${encodeURIComponent(createdOrder.reference)}`}
              className="btn btn-primary"
            >
              Test in WhatsApp Bot Simulator &rarr;
            </Link>
          </div>
        </div>
      )}

      {!createdOrder && items.length === 0 && (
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
          style={{
            display: "grid",
            gridTemplateColumns: "1.4fr 1fr",
            gap: 24,
            marginTop: 24,
            alignItems: "start",
          }}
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

            {error && (
              <div className="notice" style={{ borderColor: "var(--danger)", marginBottom: 12 }}>
                {error}
              </div>
            )}

            <button
              type="button"
              onClick={handleContinueOnWhatsApp}
              disabled={submitting}
              className="btn btn-wa btn-block"
              style={{ padding: "13px 18px", fontSize: 15 }}
            >
              {submitting ? "Saving Order..." : "Continue on WhatsApp"}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
