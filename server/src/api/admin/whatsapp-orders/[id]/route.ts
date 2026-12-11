import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { WHATSAPP_ORDER_MODULE } from "../../../../modules/whatsapp-order"
import type WhatsAppOrderModuleService from "../../../../modules/whatsapp-order/service"
import type { ChatMessage } from "../../../../modules/whatsapp-order/bot-engine"

export const GET = async (req: MedusaRequest, res: MedusaResponse) => {
  const { id } = req.params
  const whatsappOrderService = req.scope.resolve<WhatsAppOrderModuleService>(
    WHATSAPP_ORDER_MODULE
  )

  const order = await whatsappOrderService.retrieveWhatsAppOrder(id)
  if (!order) {
    return res.status(404).json({ message: "WhatsApp order not found" })
  }

  return res.json({ whatsapp_order: order })
}

export const POST = async (req: MedusaRequest, res: MedusaResponse) => {
  const { id } = req.params
  const body = req.body as {
    status?: string
    responsible_brand?: string
    standard_total_lkr?: number
    delivery_fee_lkr?: number
    staff_takeover?: boolean
    assigned_staff?: string
    staff_notes?: string
    staff_reply?: string
  }

  const whatsappOrderService = req.scope.resolve<WhatsAppOrderModuleService>(
    WHATSAPP_ORDER_MODULE
  )

  const existing = await whatsappOrderService.retrieveWhatsAppOrder(id)
  if (!existing) {
    return res.status(404).json({ message: "WhatsApp order not found" })
  }

  const messages = Array.isArray(existing.messages)
    ? ([...(existing.messages as unknown as ChatMessage[])] as ChatMessage[])
    : []

  const updatePayload: Record<string, unknown> = { id }

  if (body.status !== undefined) updatePayload.status = body.status
  if (body.responsible_brand !== undefined)
    updatePayload.responsible_brand = body.responsible_brand
  if (body.standard_total_lkr !== undefined)
    updatePayload.standard_total_lkr = Number(body.standard_total_lkr)
  if (body.delivery_fee_lkr !== undefined)
    updatePayload.delivery_fee_lkr = Number(body.delivery_fee_lkr)
  if (body.assigned_staff !== undefined)
    updatePayload.assigned_staff = body.assigned_staff
  if (body.staff_notes !== undefined)
    updatePayload.staff_notes = body.staff_notes

  if (body.staff_takeover !== undefined) {
    updatePayload.staff_takeover = body.staff_takeover
    if (body.staff_takeover) {
      updatePayload.bot_step = "staff_takeover"
      if (!body.status && existing.status !== "order_confirmed") {
        updatePayload.status = "staff_takeover"
      }
    }
  }

  if (body.staff_reply && body.staff_reply.trim()) {
    const staffName = body.assigned_staff || existing.assigned_staff || "Softwave Staff"
    messages.push({
      id: `msg_${Date.now()}_s`,
      sender: "staff",
      text: body.staff_reply.trim(),
      timestamp: new Date().toISOString(),
      sender_name: staffName,
    })
    updatePayload.messages = messages
    updatePayload.staff_takeover = true
    updatePayload.bot_step = "staff_takeover"
    if (!body.status && existing.status === "pending_whatsapp") {
      updatePayload.status = "staff_takeover"
    }
  }

  const updated = await whatsappOrderService.updateWhatsAppOrders(updatePayload)
  return res.json({ whatsapp_order: updated })
}
