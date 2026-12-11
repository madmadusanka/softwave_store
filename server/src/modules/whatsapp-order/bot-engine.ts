export interface WhatsAppOrderItem {
  product_id: string
  product_title: string
  handle?: string
  variant_id?: string
  variant_title?: string
  quantity: number
  min_quantity?: number
  unit_price_lkr: number
  line_total_lkr: number
  is_custom_quote: boolean
  responsible_brand?: string
  options?: Record<string, string>
  personalisation_text?: string
  artwork_status: "has_artwork" | "needs_design_support"
  artwork_notes?: string
}

export interface ChatMessage {
  id: string
  sender: "customer" | "bot" | "staff"
  text: string
  timestamp: string
  sender_name?: string
}

export type OrderStatus =
  | "pending_whatsapp"
  | "awaiting_details"
  | "quote_requested"
  | "awaiting_payment"
  | "order_confirmed"
  | "staff_takeover"
  | "cancelled"

export type BotStep =
  | "awaiting_reference"
  | "ask_artwork"
  | "ask_required_date"
  | "ask_delivery_method"
  | "ask_delivery_address"
  | "ask_payment_method"
  | "completed"
  | "staff_takeover"

export interface OrderState {
  reference: string
  items: WhatsAppOrderItem[]
  standard_total_lkr: number
  delivery_fee_lkr: number
  has_custom_items: boolean
  responsible_brand: string
  status: OrderStatus
  bot_step: BotStep
  customer_name: string | null
  customer_phone: string | null
  artwork_link: string | null
  required_date: string | null
  delivery_method: string | null
  delivery_address: string | null
  payment_method: string | null
  staff_takeover: boolean
  messages: ChatMessage[]
}

export const STANDARD_DELIVERY_FEE_LKR = 450

export function formatLkr(amount: number): string {
  return `LKR ${new Intl.NumberFormat("en-LK", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount)}`
}

export function extractOrderReference(text: string): string | null {
  const match = text.toUpperCase().match(/\bSW-\d{4}-\d{4}\b/)
  return match ? match[0] : null
}

export function formatOrderSummary(order: OrderState): string {
  const lines = order.items.map((item, idx) => {
    const opts = item.options
      ? Object.entries(item.options)
          .filter(([, v]) => Boolean(v))
          .map(([k, v]) => `${k}: ${v}`)
          .join(", ")
      : ""
    const artworkLabel =
      item.artwork_status === "has_artwork"
        ? "Artwork: Customer will provide"
        : "Artwork: Design support requested"
    const priceLabel = item.is_custom_quote
      ? "Quote required"
      : formatLkr(item.line_total_lkr)

    const parts = [
      `${idx + 1}. *${item.product_title}* × ${item.quantity}`,
      opts ? `   Options: ${opts}` : null,
      item.personalisation_text
        ? `   Personalisation: "${item.personalisation_text}"`
        : null,
      `   ${artworkLabel}`,
      `   Price: ${priceLabel}`,
    ].filter(Boolean)

    return parts.join("\n")
  })

  const totalLine = order.has_custom_items
    ? `Standard items subtotal: ${formatLkr(order.standard_total_lkr)} (+ Custom items: Quote required)`
    : `Standard items subtotal: ${formatLkr(order.standard_total_lkr)}`

  return [
    `Order Reference: *${order.reference}*`,
    `Responsible Team: ${order.responsible_brand}`,
    "",
    ...lines,
    "",
    totalLine,
  ].join("\n")
}

function needsArtworkInput(order: OrderState): boolean {
  if (order.artwork_link) return false
  return order.items.some((i) => i.artwork_status === "has_artwork")
}

function nextMissingPrompt(order: OrderState): {
  step: BotStep
  status: OrderStatus
  reply: string
} {
  if (needsArtworkInput(order)) {
    return {
      step: "ask_artwork",
      status: "awaiting_details",
      reply:
        "Please share your print-ready artwork link or file name (e.g. Google Drive/Dropbox link or PDF/AI filename), or reply \"design support\" if you'd like our team to prepare it.",
    }
  }

  if (!order.required_date) {
    return {
      step: "ask_required_date",
      status: "awaiting_details",
      reply: "When do you need this order ready by? (e.g. 2026-12-20 or \"Next Friday\")",
    }
  }

  if (!order.delivery_method) {
    return {
      step: "ask_delivery_method",
      status: "awaiting_details",
      reply:
        "Would you prefer *Delivery* (LKR 450.00) or *Pickup* from Softwave (107D, Havelock Road, Colombo 05 — Free)? Reply with Delivery or Pickup.",
    }
  }

  if (order.delivery_method === "delivery" && !order.delivery_address) {
    return {
      step: "ask_delivery_address",
      status: "awaiting_details",
      reply: "Please share your full delivery address (including city and contact number).",
    }
  }

  // All missing details collected!
  if (order.has_custom_items) {
    const finalStandard = order.standard_total_lkr + order.delivery_fee_lkr
    return {
      step: "completed",
      status: "quote_requested",
      reply: [
        `Thank you! We have received all details for *${order.reference}*.`,
        `Because your order includes custom/design-quote items, it has been routed to our *${order.responsible_brand}* team for pricing and artwork review.`,
        order.standard_total_lkr > 0
          ? `Standard items + delivery so far: ${formatLkr(finalStandard)} (custom items will be quoted shortly).`
          : null,
        "",
        `Status: *Quote requested*`,
        `Reference: *${order.reference}*`,
      ]
        .filter(Boolean)
        .join("\n"),
    }
  }

  if (!order.payment_method) {
    const grandTotal = order.standard_total_lkr + order.delivery_fee_lkr
    return {
      step: "ask_payment_method",
      status: "awaiting_payment",
      reply: [
        `Great! Here is your final total for *${order.reference}*:`,
        `• Items: ${formatLkr(order.standard_total_lkr)}`,
        `• ${order.delivery_method === "pickup" ? "Showroom Pickup" : "Delivery"}: ${formatLkr(order.delivery_fee_lkr)}`,
        `• *Final Amount: ${formatLkr(grandTotal)}*`,
        "",
        "Please choose your preferred payment method:",
        "1. *Bank Transfer* (Commercial Bank / Sampath Bank)",
        "2. *Cash on Delivery / Pickup*",
        "3. *Card Payment Link*",
      ].join("\n"),
    }
  }

  const grandTotal = order.standard_total_lkr + order.delivery_fee_lkr
  return {
    step: "completed",
    status: "order_confirmed",
    reply: [
      `Your order *${order.reference}* is *Order confirmed*!`,
      `Final Amount: *${formatLkr(grandTotal)}*`,
      `Payment Method: ${order.payment_method}`,
      `Required Date: ${order.required_date}`,
      `Fulfillment: ${
        order.delivery_method === "pickup"
          ? "Showroom Pickup"
          : `Delivery to ${order.delivery_address}`
      }`,
      "",
      "Our team will notify you here as soon as production begins.",
    ].join("\n"),
  }
}

export function processBotMessage(
  current: OrderState,
  incomingText: string,
  senderName?: string
): { updated: OrderState; botReply: string | null } {
  const text = incomingText.trim()
  const now = new Date().toISOString()

  const customerMsg: ChatMessage = {
    id: `msg_${Date.now()}_c`,
    sender: "customer",
    text,
    timestamp: now,
    sender_name: senderName || current.customer_name || "Customer",
  }

  const state: OrderState = {
    ...current,
    messages: [...(current.messages || []), customerMsg],
  }

  if (state.staff_takeover || state.bot_step === "staff_takeover") {
    return { updated: state, botReply: null }
  }

  let reply = ""

  if (state.bot_step === "awaiting_reference") {
    const summary = formatOrderSummary(state)
    const next = nextMissingPrompt(state)
    state.bot_step = next.step
    state.status = next.status
    reply = [
      `Hi${state.customer_name ? ` ${state.customer_name}` : ""}! Welcome to Softwave.`,
      "I've retrieved your saved cart — no need to reselect products or retype quantities:",
      "",
      summary,
      "",
      next.reply,
    ].join("\n")
  } else if (state.bot_step === "ask_artwork") {
    if (/design\s*support/i.test(text)) {
      state.artwork_link = "Requested Softwave Design Support"
      state.has_custom_items = true
    } else {
      state.artwork_link = text
    }
    const next = nextMissingPrompt(state)
    state.bot_step = next.step
    state.status = next.status
    reply = next.reply
  } else if (state.bot_step === "ask_required_date") {
    state.required_date = text
    const next = nextMissingPrompt(state)
    state.bot_step = next.step
    state.status = next.status
    reply = next.reply
  } else if (state.bot_step === "ask_delivery_method") {
    if (/pickup|pick\s*up|collect|showroom/i.test(text)) {
      state.delivery_method = "pickup"
      state.delivery_fee_lkr = 0
      const next = nextMissingPrompt(state)
      state.bot_step = next.step
      state.status = next.status
      reply = next.reply
    } else if (/deliver|courier|ship/i.test(text)) {
      state.delivery_method = "delivery"
      state.delivery_fee_lkr = STANDARD_DELIVERY_FEE_LKR
      const next = nextMissingPrompt(state)
      state.bot_step = next.step
      state.status = next.status
      reply = next.reply
    } else {
      reply =
        'Please reply with *"Delivery"* (LKR 450.00) or *"Pickup"* (Free at Softwave Colombo showroom).'
    }
  } else if (state.bot_step === "ask_delivery_address") {
    state.delivery_address = text
    const next = nextMissingPrompt(state)
    state.bot_step = next.step
    state.status = next.status
    reply = next.reply
  } else if (state.bot_step === "ask_payment_method") {
    if (/1|bank|transfer/i.test(text)) {
      state.payment_method =
        "Bank Transfer (Commercial Bank Acc: 1000456789 — Softwave Pvt Ltd)"
    } else if (/2|cash|cod|pickup/i.test(text)) {
      state.payment_method = "Cash on Delivery / Pickup"
    } else if (/3|card|link|pay/i.test(text)) {
      state.payment_method = "Card Payment Link (sent by Softwave team)"
    } else {
      reply =
        "Please reply with *1* (Bank Transfer), *2* (Cash on Delivery / Pickup), or *3* (Card Payment Link)."
      const botMsg: ChatMessage = {
        id: `msg_${Date.now()}_b`,
        sender: "bot",
        text: reply,
        timestamp: new Date().toISOString(),
        sender_name: "Softwave Bot",
      }
      state.messages.push(botMsg)
      return { updated: state, botReply: reply }
    }

    const next = nextMissingPrompt(state)
    state.bot_step = next.step
    state.status = next.status
    reply = next.reply
  } else {
    // Already completed
    reply = `Your order *${state.reference}* is currently *${
      state.status === "quote_requested" ? "Quote requested" : "Order confirmed"
    }*. Reply "agent" if you'd like to speak with a Softwave team member.`
    if (/agent|staff|human|help/i.test(text)) {
      state.staff_takeover = true
      state.bot_step = "staff_takeover"
      state.status = "staff_takeover"
      reply = `Got it — I've handed *${state.reference}* over to our ${state.responsible_brand} team. A staff member will reply here shortly.`
    }
  }

  const botMsg: ChatMessage = {
    id: `msg_${Date.now()}_b`,
    sender: "bot",
    text: reply,
    timestamp: new Date().toISOString(),
    sender_name: "Softwave Bot",
  }
  state.messages.push(botMsg)

  return { updated: state, botReply: reply }
}
