import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { WHATSAPP_ORDER_MODULE } from "../../../modules/whatsapp-order"
import type WhatsAppOrderModuleService from "../../../modules/whatsapp-order/service"

export const GET = async (req: MedusaRequest, res: MedusaResponse) => {
  const whatsappOrderService = req.scope.resolve<WhatsAppOrderModuleService>(
    WHATSAPP_ORDER_MODULE
  )

  const status = typeof req.query.status === "string" ? req.query.status : undefined
  const q = typeof req.query.q === "string" ? req.query.q.trim().toLowerCase() : ""

  const filters: Record<string, unknown> = {}
  if (status && status !== "all") {
    filters.status = status
  }

  let orders = await whatsappOrderService.listWhatsAppOrders(filters, {
    order: { created_at: "DESC" },
  })

  if (q) {
    orders = orders.filter((o: any) => {
      const haystack = [
        o.reference,
        o.customer_name,
        o.customer_phone,
        o.responsible_brand,
        o.status,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
      return haystack.includes(q)
    })
  }

  return res.json({ whatsapp_orders: orders, count: orders.length })
}
