import { model } from "@medusajs/framework/utils"

export const WhatsAppOrder = model.define("whatsapp_order", {
  id: model.id().primaryKey(),
  reference: model.text().unique(),
  medusa_cart_id: model.text().nullable(),
  items: model.json(),
  standard_total_lkr: model.number().default(0),
  delivery_fee_lkr: model.number().default(0),
  has_custom_items: model.boolean().default(false),
  responsible_brand: model.text().default("Softwave Print"),
  status: model
    .enum([
      "pending_whatsapp",
      "awaiting_details",
      "quote_requested",
      "awaiting_payment",
      "order_confirmed",
      "staff_takeover",
      "cancelled",
    ])
    .default("pending_whatsapp"),
  bot_step: model
    .enum([
      "awaiting_reference",
      "ask_artwork",
      "ask_required_date",
      "ask_delivery_method",
      "ask_delivery_address",
      "ask_payment_method",
      "completed",
      "staff_takeover",
    ])
    .default("awaiting_reference"),
  customer_name: model.text().nullable(),
  customer_phone: model.text().nullable(),
  artwork_link: model.text().nullable(),
  required_date: model.text().nullable(),
  delivery_method: model.text().nullable(),
  delivery_address: model.text().nullable(),
  payment_method: model.text().nullable(),
  assigned_staff: model.text().nullable(),
  staff_takeover: model.boolean().default(false),
  staff_notes: model.text().nullable(),
  messages: model.json(),
  prefilled_message: model.text(),
  whatsapp_link: model.text(),
})
