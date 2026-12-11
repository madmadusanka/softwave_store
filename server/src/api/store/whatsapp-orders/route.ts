import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { z } from "zod"
import { WHATSAPP_ORDER_MODULE } from "../../../modules/whatsapp-order"
import type WhatsAppOrderModuleService from "../../../modules/whatsapp-order/service"

const ItemSchema = z.object({
  product_id: z.string(),
  product_title: z.string(),
  handle: z.string().optional(),
  variant_id: z.string().optional(),
  variant_title: z.string().optional(),
  quantity: z.number().int().positive(),
  min_quantity: z.number().int().positive().optional(),
  unit_price_lkr: z.number().nonnegative(),
  line_total_lkr: z.number().nonnegative(),
  is_custom_quote: z.boolean().default(false),
  responsible_brand: z.string().optional(),
  options: z.record(z.string()).optional(),
  personalisation_text: z.string().optional(),
  artwork_status: z.enum(["has_artwork", "needs_design_support"]).default("has_artwork"),
  artwork_notes: z.string().optional(),
})

const CreateWhatsAppOrderSchema = z.object({
  items: z.array(ItemSchema).min(1),
  customer_name: z.string().optional(),
  customer_phone: z.string().optional(),
  medusa_cart_id: z.string().optional(),
})

function generateOrderReference(): string {
  const year = new Date().getFullYear()
  const rand = Math.floor(1000 + Math.random() * 9000)
  return `SW-${year}-${rand}`
}

export const POST = async (req: MedusaRequest, res: MedusaResponse) => {
  const parsed = CreateWhatsAppOrderSchema.safeParse(req.body)
  if (!parsed.success) {
    return res.status(400).json({
      message: "Invalid WhatsApp order payload",
      errors: parsed.error.flatten(),
    })
  }

  const { items, customer_name, customer_phone, medusa_cart_id } = parsed.data
  const whatsappOrderService = req.scope.resolve<WhatsAppOrderModuleService>(
    WHATSAPP_ORDER_MODULE
  )

  let reference = generateOrderReference()
  for (let i = 0; i < 5; i++) {
    const existing = await whatsappOrderService.listWhatsAppOrders({ reference })
    if (!existing.length) break
    reference = generateOrderReference()
  }

  const standard_total_lkr = items.reduce(
    (sum, item) => sum + (item.is_custom_quote ? 0 : item.line_total_lkr),
    0
  )
  const has_custom_items = items.some((i) => i.is_custom_quote)
  const responsible_brand =
    items.find((i) => i.responsible_brand)?.responsible_brand || "Softwave Print"

  const whatsappNumber = (process.env.WHATSAPP_NUMBER || "94777389522").replace(
    /[^\d]/g,
    ""
  )

  const prefilled_message = [
    `Hi Softwave! I'd like to continue my order.`,
    `Order Reference: ${reference}`,
    `Items: ${items.map((i) => `${i.product_title} x${i.quantity}`).join(", ")}`,
  ].join("\n")

  const whatsapp_link = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
    prefilled_message
  )}`

  const order = await whatsappOrderService.createWhatsAppOrders({
    reference,
    medusa_cart_id: medusa_cart_id || null,
    items: items as unknown as Record<string, unknown>,
    standard_total_lkr,
    delivery_fee_lkr: 0,
    has_custom_items,
    responsible_brand,
    status: "pending_whatsapp",
    bot_step: "awaiting_reference",
    customer_name: customer_name || null,
    customer_phone: customer_phone || null,
    artwork_link: null,
    required_date: null,
    delivery_method: null,
    delivery_address: null,
    payment_method: null,
    assigned_staff: null,
    staff_takeover: false,
    staff_notes: null,
    messages: [] as unknown as Record<string, unknown>,
    prefilled_message,
    whatsapp_link,
  })

  return res.status(201).json({ order })
}
