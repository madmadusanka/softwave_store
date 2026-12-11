"use client"

import { Suspense, useEffect, useState } from "react"
import { useSearchParams } from "next/navigation"
import {
  WhatsAppOrderRecord,
  fetchWhatsAppOrder,
  formatLkr,
  sendBotMessage,
} from "../../lib/api"

function WhatsAppBotContent() {
  const searchParams = useSearchParams()
  const initialRef = searchParams.get("ref") || ""

  const [refInput, setRefInput] = useState(initialRef)
  const [order, setOrder] = useState<WhatsAppOrderRecord | null>(null)
  const [messageInput, setMessageInput] = useState("")
  const [loading, setLoading] = useState(false)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState("")

  const loadOrder = async (ref: string) => {
    if (!ref.trim()) return
    setLoading(true)
    setError("")
    try {
      const res = await fetchWhatsAppOrder(ref.trim().toUpperCase())
      setOrder(res.order)
      if ((res.order.messages || []).length === 0) {
        setMessageInput(res.order.prefilled_message)
      }
    } catch (err: any) {
      setError(err?.message || "Could not find order")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (initialRef) {
      loadOrder(initialRef)
    }
  }, [initialRef])

  const handleSend = async (textToSend?: string) => {
    const text = (textToSend ?? messageInput).trim()
    if (!text) return
    setSending(true)
    setError("")
    try {
      const res = await sendBotMessage({
        reference: order?.reference || refInput.trim().toUpperCase() || undefined,
        text,
      })
      setOrder(res.order)
      setMessageInput("")
    } catch (err: any) {
      setError(err?.message || "Failed to send message to WhatsApp bot")
    } finally {
      setSending(false)
    }
  }

  const quickReplies =
    order?.bot_step === "ask_artwork"
      ? ["https://drive.google.com/file/d/business-card-artwork.pdf", "design support"]
      : order?.bot_step === "ask_required_date"
      ? ["2026-12-20", "Next Friday"]
      : order?.bot_step === "ask_delivery_method"
      ? ["Delivery", "Pickup"]
      : order?.bot_step === "ask_delivery_address"
      ? ["42 Galle Road, Colombo 03 — 0771234567"]
      : order?.bot_step === "ask_payment_method"
      ? ["1", "2", "3"]
      : []

  return (
    <div className="container" style={{ padding: "32px 20px 64px" }}>
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 12, marginBottom: 20 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 28 }}>WhatsApp Bot Checkout &amp; Tracker</h1>
          <p className="muted" style={{ margin: "4px 0 0" }}>
            Simulates the Softwave WhatsApp bot webhook connected directly to Medusa.
          </p>
        </div>

        <div style={{ display: "flex", gap: 8 }}>
          <input
            type="text"
            className="input"
            style={{ width: 200 }}
            placeholder="Ref: SW-2026-1234"
            value={refInput}
            onChange={(e) => setRefInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && loadOrder(refInput)}
          />
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => loadOrder(refInput)}
            disabled={loading}
          >
            {loading ? "Loading..." : "Load Order"}
          </button>
        </div>
      </div>

      {error && (
        <div className="notice" style={{ borderColor: "var(--danger)", marginBottom: 16 }}>
          {error}
        </div>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "1.3fr 1fr", gap: 24, alignItems: "start" }}>
        <div>
          <div className="chat-box">
            {!order ? (
              <div className="muted" style={{ margin: "auto", textAlign: "center" }}>
                Enter your Order Reference (e.g. <code>SW-2026-1234</code>) or click{" "}
                <strong>Continue on WhatsApp</strong> from your Cart.
              </div>
            ) : (order.messages || []).length === 0 ? (
              <div className="muted" style={{ margin: "auto", textAlign: "center" }}>
                Your prefilled message is ready below. Click <strong>Send</strong> to start
                WhatsApp checkout!
              </div>
            ) : (
              (order.messages || []).map((m) => (
                <div key={m.id} className={`bubble ${m.sender}`}>
                  <div style={{ fontSize: 11, opacity: 0.75, marginBottom: 3 }}>
                    {m.sender_name || m.sender}
                  </div>
                  {m.text}
                </div>
              ))
            )}
          </div>

          {quickReplies.length > 0 && (
            <div className="chip-row" style={{ marginTop: 10 }}>
              {quickReplies.map((qr) => (
                <button
                  key={qr}
                  type="button"
                  className="chip"
                  onClick={() => handleSend(qr)}
                  disabled={sending}
                >
                  Quick reply: {qr}
                </button>
              ))}
            </div>
          )}

          <div style={{ display: "flex", gap: 10, marginTop: 12 }}>
            <textarea
              className="input"
              rows={2}
              placeholder="Type your WhatsApp reply..."
              value={messageInput}
              onChange={(e) => setMessageInput(e.target.value)}
            />
            <button
              type="button"
              onClick={() => handleSend()}
              disabled={sending || !messageInput.trim()}
              className="btn btn-wa"
              style={{ minWidth: 110 }}
            >
              {sending ? "Sending..." : "Send"}
            </button>
          </div>
        </div>

        <div className="panel">
          <h2 style={{ margin: "0 0 12px", fontSize: 18 }}>Order State in Medusa</h2>
          {!order ? (
            <p className="muted">No order loaded.</p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 10, fontSize: 13 }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span className="muted">Reference</span>
                <strong style={{ fontFamily: "monospace" }}>{order.reference}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span className="muted">Status</span>
                <span className="badge badge-wa">{order.status}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span className="muted">Responsible Brand</span>
                <strong>{order.responsible_brand}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span className="muted">Artwork</span>
                <strong>{order.artwork_link || "Pending"}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span className="muted">Required Date</span>
                <strong>{order.required_date || "Pending"}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span className="muted">Delivery / Pickup</span>
                <strong>{order.delivery_method || "Pending"}</strong>
              </div>
              {order.delivery_address && (
                <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
                  <span className="muted">Address</span>
                  <strong style={{ textAlign: "right" }}>{order.delivery_address}</strong>
                </div>
              )}
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span className="muted">Payment Method</span>
                <strong>{order.payment_method || "Pending"}</strong>
              </div>
              <div style={{ borderTop: "1px solid var(--line)", paddingTop: 10, display: "flex", justifyContent: "space-between" }}>
                <span className="muted">Total (incl. delivery)</span>
                <strong style={{ color: "var(--brand-2)", fontSize: 15 }}>
                  {formatLkr(order.standard_total_lkr + order.delivery_fee_lkr)}
                  {order.has_custom_items ? " + Quote" : ""}
                </strong>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default function WhatsAppBotPage() {
  return (
    <Suspense fallback={<div className="container" style={{ padding: 40 }}>Loading bot...</div>}>
      <WhatsAppBotContent />
    </Suspense>
  )
}
