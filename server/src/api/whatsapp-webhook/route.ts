import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { WHATSAPP_ORDER_MODULE } from "../../modules/whatsapp-order"
import type WhatsAppOrderModuleService from "../../modules/whatsapp-order/service"
import {
  extractOrderReference,
  processBotMessage,
  type OrderState,
  type WhatsAppOrderItem,
  type ChatMessage,
  type OrderStatus,
  type BotStep,
} from "../../modules/whatsapp-order/bot-engine"

/**
 * Meta WhatsApp Cloud API webhook verification
 */
export const GET = async (req: MedusaRequest, res: MedusaResponse) => {
  const mode = req.query["hub.mode"]
  const token = req.query["hub.verify_token"]
  const challenge = req.query["hub.challenge"]

  const expected = process.env.WHATSAPP_VERIFY_TOKEN || "softwave-verify-token"
  if (mode === "subscribe" && token === expected) {
    return res.status(200).send(challenge)
  }
  return res.status(403).json({ message: "Verification failed" })
}

/**
 * Handles both Meta WhatsApp Cloud API webhooks and the built-in Softwave Bot Simulator.
 */
export const POST = async (req: MedusaRequest, res: MedusaResponse) => {
  const body = req.body as Record<string, any>

  let text = ""
  let customerPhone: string | undefined
  let customerName: string | undefined
  let explicitReference: string | undefined

  // 1. Check Meta WhatsApp Cloud API shape
  const waMsg = body?.entry?.[0]?.changes?.[0]?.value?.messages?.[0]
  if (waMsg) {
    text = waMsg?.text?.body || ""
    customerPhone = waMsg?.from
    customerName =
      body?.entry?.[0]?.changes?.[0]?.value?.contacts?.[0]?.profile?.name
  } else {
    // 2. Direct / simulator shape
    text = typeof body?.text === "string" ? body.text : ""
    customerPhone =
      typeof body?.customer_phone === "string" ? body.customer_phone : undefined
    customerName =
      typeof body?.customer_name === "string" ? body.customer_name : undefined
    explicitReference =
      typeof body?.reference === "string" ? body.reference.toUpperCase() : undefined
  }

  if (!text.trim()) {
    return res.status(400).json({ message: "Message text is required" })
  }

  const whatsappOrderService = req.scope.resolve<WhatsAppOrderModuleService>(
    WHATSAPP_ORDER_MODULE
  )

  const refFromText = extractOrderReference(text)
  const targetRef = explicitReference || refFromText

  let orderRecord: any = null

  if (targetRef) {
    const found = await whatsappOrderService.listWhatsAppOrders({
      reference: targetRef,
    })
    orderRecord = found[0]
  } else if (customerPhone) {
    const byPhone = await whatsappOrderService.listWhatsAppOrders(
      { customer_phone: customerPhone },
      { order: { created_at: "DESC" }, take: 1 }
    )
    orderRecord = byPhone[0]
  }

  if (!orderRecord) {
    return res.status(404).json({
      message:
        "No matching order found. Please include your Softwave order reference (e.g. SW-2026-1234).",
    })
  }

  const state: OrderState = {
    reference: orderRecord.reference,
    items: (orderRecord.items || []) as WhatsAppOrderItem[],
    standard_total_lkr: Number(orderRecord.standard_total_lkr || 0),
    delivery_fee_lkr: Number(orderRecord.delivery_fee_lkr || 0),
    has_custom_items: Boolean(orderRecord.has_custom_items),
    responsible_brand: orderRecord.responsible_brand || "Softwave Print",
    status: orderRecord.status as OrderStatus,
    bot_step: orderRecord.bot_step as BotStep,
    customer_name: customerName || orderRecord.customer_name || null,
    customer_phone: customerPhone || orderRecord.customer_phone || null,
    artwork_link: orderRecord.artwork_link || null,
    required_date: orderRecord.required_date || null,
    delivery_method: orderRecord.delivery_method || null,
    delivery_address: orderRecord.delivery_address || null,
    payment_method: orderRecord.payment_method || null,
    staff_takeover: Boolean(orderRecord.staff_takeover),
    messages: (orderRecord.messages || []) as ChatMessage[],
  }

  const { updated, botReply } = processBotMessage(state, text, customerName)

  const saved = await whatsappOrderService.updateWhatsAppOrders({
    id: orderRecord.id,
    status: updated.status,
    bot_step: updated.bot_step,
    customer_name: updated.customer_name,
    customer_phone: updated.customer_phone,
    artwork_link: updated.artwork_link,
    required_date: updated.required_date,
    delivery_method: updated.delivery_method,
    delivery_address: updated.delivery_address,
    delivery_fee_lkr: updated.delivery_fee_lkr,
    payment_method: updated.payment_method,
    has_custom_items: updated.has_custom_items,
    staff_takeover: updated.staff_takeover,
    messages: updated.messages as unknown as Record<string, unknown>,
  })

  // Optional: send reply via Meta WhatsApp Cloud API if credentials are set
  if (
    botReply &&
    customerPhone &&
    process.env.WHATSAPP_CLOUD_TOKEN &&
    process.env.WHATSAPP_PHONE_NUMBER_ID
  ) {
    try {
      await fetch(
        `https://graph.facebook.com/v20.0/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${process.env.WHATSAPP_CLOUD_TOKEN}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            messaging_product: "whatsapp",
            to: customerPhone,
            type: "text",
            text: { body: botReply },
          }),
        }
      )
    } catch (err) {
      console.warn("[whatsapp-webhook] Cloud API send skipped:", err)
    }
  }

  return res.json({ order: saved, reply: botReply })
}
