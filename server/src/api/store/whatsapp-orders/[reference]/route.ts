import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { WHATSAPP_ORDER_MODULE } from "../../../../modules/whatsapp-order"
import type WhatsAppOrderModuleService from "../../../../modules/whatsapp-order/service"

export const GET = async (req: MedusaRequest, res: MedusaResponse) => {
  const { reference } = req.params
  const whatsappOrderService = req.scope.resolve<WhatsAppOrderModuleService>(
    WHATSAPP_ORDER_MODULE
  )

  const orders = await whatsappOrderService.listWhatsAppOrders({
    reference: reference.toUpperCase(),
  })

  if (!orders.length) {
    return res.status(404).json({ message: `Order ${reference} not found` })
  }

  return res.json({ order: orders[0] })
}
