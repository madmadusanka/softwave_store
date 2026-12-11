import { defineRouteConfig } from "@medusajs/admin-sdk"
import { useEffect, useState } from "react"

type OrderItem = {
  product_title: string
  quantity: number
  unit_price_lkr: number
  line_total_lkr: number
  is_custom_quote: boolean
  options?: Record<string, string>
  personalisation_text?: string
  artwork_status: string
}

type ChatMessage = {
  id: string
  sender: "customer" | "bot" | "staff"
  text: string
  timestamp: string
  sender_name?: string
}

type WhatsAppOrder = {
  id: string
  reference: string
  items: OrderItem[]
  standard_total_lkr: number
  delivery_fee_lkr: number
  has_custom_items: boolean
  responsible_brand: string
  status: string
  bot_step: string
  customer_name: string | null
  customer_phone: string | null
  artwork_link: string | null
  required_date: string | null
  delivery_method: string | null
  delivery_address: string | null
  payment_method: string | null
  assigned_staff: string | null
  staff_takeover: boolean
  staff_notes: string | null
  messages: ChatMessage[]
  created_at: string
}

const STATUS_OPTIONS = [
  "pending_whatsapp",
  "awaiting_details",
  "quote_requested",
  "awaiting_payment",
  "order_confirmed",
  "staff_takeover",
  "cancelled",
]

const STATUS_LABELS: Record<string, string> = {
  pending_whatsapp: "Pending WhatsApp",
  awaiting_details: "Awaiting Details",
  quote_requested: "Quote requested",
  awaiting_payment: "Awaiting Payment",
  order_confirmed: "Order confirmed",
  staff_takeover: "Staff Takeover",
  cancelled: "Cancelled",
}

const WhatsAppOrdersPage = () => {
  const [orders, setOrders] = useState<WhatsAppOrder[]>([])
  const [selected, setSelected] = useState<WhatsAppOrder | null>(null)
  const [filterStatus, setFilterStatus] = useState("all")
  const [search, setSearch] = useState("")
  const [staffName, setStaffName] = useState("Softwave Team")
  const [replyText, setReplyText] = useState("")
  const [notesText, setNotesText] = useState("")
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const loadOrders = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (filterStatus !== "all") params.set("status", filterStatus)
      if (search.trim()) params.set("q", search.trim())
      const res = await fetch(`/admin/whatsapp-orders?${params.toString()}`, {
        credentials: "include",
      })
      const data = await res.json()
      const list = data.whatsapp_orders || []
      setOrders(list)
      if (selected) {
        const refreshed = list.find((o: WhatsAppOrder) => o.id === selected.id)
        if (refreshed) {
          setSelected(refreshed)
          setNotesText(refreshed.staff_notes || "")
        }
      } else if (list.length > 0) {
        setSelected(list[0])
        setNotesText(list[0].staff_notes || "")
      }
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadOrders()
  }, [filterStatus])

  const updateOrder = async (payload: Record<string, unknown>) => {
    if (!selected) return
    setSaving(true)
    try {
      const res = await fetch(`/admin/whatsapp-orders/${selected.id}`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
      const data = await res.json()
      if (data.whatsapp_order) {
        setSelected(data.whatsapp_order)
        setOrders((prev) =>
          prev.map((o) => (o.id === data.whatsapp_order.id ? data.whatsapp_order : o))
        )
      }
    } finally {
      setSaving(false)
    }
  }

  const handleTakeover = () =>
    updateOrder({
      staff_takeover: true,
      assigned_staff: staffName,
      status: "staff_takeover",
    })

  const handleSendReply = async () => {
    if (!replyText.trim()) return
    await updateOrder({
      staff_takeover: true,
      assigned_staff: staffName,
      staff_reply: replyText.trim(),
    })
    setReplyText("")
  }

  return (
    <div className="p-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-ui-fg-base">
            WhatsApp Orders &amp; Quotes
          </h1>
          <p className="text-sm text-ui-fg-subtle">
            View customer selections, WhatsApp references, responsible brands, and take over conversations.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && loadOrders()}
            placeholder="Search SW-2026-..., customer, brand"
            className="rounded-md border border-ui-border-base bg-ui-bg-field px-3 py-1.5 text-sm"
          />
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="rounded-md border border-ui-border-base bg-ui-bg-field px-3 py-1.5 text-sm"
          >
            <option value="all">All Statuses</option>
            {STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABELS[s] || s}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={loadOrders}
            className="rounded-md border border-ui-border-base bg-ui-bg-base px-3 py-1.5 text-sm font-medium"
          >
            Refresh
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <div className="overflow-hidden rounded-lg border border-ui-border-base bg-ui-bg-base">
            {loading ? (
              <div className="p-6 text-sm text-ui-fg-subtle">Loading orders...</div>
            ) : orders.length === 0 ? (
              <div className="p-6 text-sm text-ui-fg-subtle">
                No WhatsApp orders yet.
              </div>
            ) : (
              <div className="divide-y divide-ui-border-base">
                {orders.map((o) => (
                  <button
                    key={o.id}
                    type="button"
                    onClick={() => {
                      setSelected(o)
                      setNotesText(o.staff_notes || "")
                    }}
                    className={`w-full p-4 text-left transition hover:bg-ui-bg-subtle ${
                      selected?.id === o.id ? "bg-ui-bg-subtle" : ""
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-sm font-semibold text-ui-fg-base">
                        {o.reference}
                      </span>
                      <span className="rounded bg-ui-bg-field px-2 py-0.5 text-xs font-medium">
                        {STATUS_LABELS[o.status] || o.status}
                      </span>
                    </div>
                    <div className="mt-1 text-xs text-ui-fg-subtle">
                      {o.responsible_brand} • {o.customer_name || "Guest"} (
                      {o.customer_phone || "No phone yet"})
                    </div>
                    <div className="mt-1 text-xs font-medium text-ui-fg-base">
                      LKR {Number(o.standard_total_lkr + o.delivery_fee_lkr).toLocaleString()}
                      {o.has_custom_items ? " + Quote required" : ""}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-7">
          {selected ? (
            <div className="space-y-4 rounded-lg border border-ui-border-base bg-ui-bg-base p-6">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-ui-border-base pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="font-mono text-lg font-bold">
                      {selected.reference}
                    </h2>
                    {selected.staff_takeover && (
                      <span className="rounded bg-amber-500/20 px-2 py-0.5 text-xs font-medium text-amber-600">
                        Staff Takeover Active
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-ui-fg-subtle">
                    Brand: <strong>{selected.responsible_brand}</strong> • Customer:{" "}
                    {selected.customer_name || "Pending"} ({selected.customer_phone || "Pending"})
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <select
                    value={selected.status}
                    onChange={(e) => updateOrder({ status: e.target.value })}
                    disabled={saving}
                    className="rounded-md border border-ui-border-base bg-ui-bg-field px-2.5 py-1.5 text-xs font-medium"
                  >
                    {STATUS_OPTIONS.map((s) => (
                      <option key={s} value={s}>
                        {STATUS_LABELS[s] || s}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={handleTakeover}
                    disabled={saving || selected.staff_takeover}
                    className="rounded-md bg-ui-button-inverted px-3 py-1.5 text-xs font-medium text-ui-fg-on-inverted disabled:opacity-50"
                  >
                    {selected.staff_takeover ? "Taken Over" : "Take Over Conversation"}
                  </button>
                </div>
              </div>

              <div>
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-ui-fg-subtle">
                  Customer Selections
                </h3>
                <div className="space-y-2">
                  {(selected.items || []).map((item, idx) => (
                    <div
                      key={idx}
                      className="rounded-md border border-ui-border-base bg-ui-bg-subtle p-3 text-sm"
                    >
                      <div className="flex justify-between font-medium">
                        <span>
                          {item.product_title} × {item.quantity}
                        </span>
                        <span>
                          {item.is_custom_quote
                            ? "Quote required"
                            : `LKR ${Number(item.line_total_lkr).toLocaleString()}`}
                        </span>
                      </div>
                      {item.options && (
                        <div className="mt-1 text-xs text-ui-fg-subtle">
                          {Object.entries(item.options)
                            .filter(([, v]) => Boolean(v))
                            .map(([k, v]) => `${k}: ${v}`)
                            .join(" • ")}
                        </div>
                      )}
                      {item.personalisation_text && (
                        <div className="mt-1 text-xs">
                          Personalisation: &ldquo;{item.personalisation_text}&rdquo;
                        </div>
                      )}
                      <div className="mt-1 text-xs text-ui-fg-subtle">
                        Artwork:{" "}
                        {item.artwork_status === "has_artwork"
                          ? "Customer has artwork"
                          : "Needs design support"}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 rounded-md border border-ui-border-base p-3 text-xs">
                <div>
                  <span className="text-ui-fg-subtle">Artwork / Link:</span>{" "}
                  <strong>{selected.artwork_link || "Pending"}</strong>
                </div>
                <div>
                  <span className="text-ui-fg-subtle">Required Date:</span>{" "}
                  <strong>{selected.required_date || "Pending"}</strong>
                </div>
                <div>
                  <span className="text-ui-fg-subtle">Fulfillment:</span>{" "}
                  <strong>{selected.delivery_method || "Pending"}</strong>
                </div>
                <div>
                  <span className="text-ui-fg-subtle">Payment:</span>{" "}
                  <strong>{selected.payment_method || "Pending"}</strong>
                </div>
                {selected.delivery_address && (
                  <div className="col-span-2">
                    <span className="text-ui-fg-subtle">Address:</span>{" "}
                    <strong>{selected.delivery_address}</strong>
                  </div>
                )}
              </div>

              <div>
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-ui-fg-subtle">
                  WhatsApp Conversation &amp; Staff Takeover
                </h3>
                <div className="max-h-64 space-y-2 overflow-y-auto rounded-md border border-ui-border-base bg-ui-bg-subtle p-3">
                  {(selected.messages || []).length === 0 ? (
                    <p className="text-xs text-ui-fg-subtle">
                      Customer has not sent the prefilled WhatsApp message yet.
                    </p>
                  ) : (
                    (selected.messages || []).map((m) => (
                      <div
                        key={m.id}
                        className={`rounded-md p-2 text-xs ${
                          m.sender === "customer"
                            ? "bg-ui-bg-base"
                            : m.sender === "staff"
                            ? "border border-amber-500/40 bg-amber-500/10"
                            : "bg-emerald-500/10"
                        }`}
                      >
                        <div className="mb-0.5 font-semibold">
                          {m.sender_name || m.sender}
                        </div>
                        <div className="whitespace-pre-wrap">{m.text}</div>
                      </div>
                    ))
                  )}
                </div>

                <div className="mt-3 flex gap-2">
                  <input
                    type="text"
                    value={staffName}
                    onChange={(e) => setStaffName(e.target.value)}
                    placeholder="Staff name"
                    className="w-36 rounded-md border border-ui-border-base bg-ui-bg-field px-2.5 py-1.5 text-xs"
                  />
                  <input
                    type="text"
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleSendReply()}
                    placeholder="Reply as staff (auto-enables takeover)..."
                    className="flex-1 rounded-md border border-ui-border-base bg-ui-bg-field px-3 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={handleSendReply}
                    disabled={saving || !replyText.trim()}
                    className="rounded-md bg-ui-button-inverted px-3 py-1.5 text-xs font-medium text-ui-fg-on-inverted disabled:opacity-50"
                  >
                    Send Reply
                  </button>
                </div>
              </div>

              <div className="border-t border-ui-border-base pt-3">
                <label className="mb-1 block text-xs font-medium text-ui-fg-subtle">
                  Internal Staff Notes
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={notesText}
                    onChange={(e) => setNotesText(e.target.value)}
                    placeholder="Quote breakdown, artwork review notes..."
                    className="flex-1 rounded-md border border-ui-border-base bg-ui-bg-field px-3 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => updateOrder({ staff_notes: notesText })}
                    disabled={saving}
                    className="rounded-md border border-ui-border-base px-3 py-1.5 text-xs font-medium"
                  >
                    Save Note
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-lg border border-ui-border-base p-8 text-center text-sm text-ui-fg-subtle">
              Select a WhatsApp order to inspect selections and manage the conversation.
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export const config = defineRouteConfig({
  label: "WhatsApp Orders",
})

export default WhatsAppOrdersPage
