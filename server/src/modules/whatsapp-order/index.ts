import { Module } from "@medusajs/framework/utils"
import WhatsAppOrderModuleService from "./service"

export const WHATSAPP_ORDER_MODULE = "whatsappOrder"

export default Module(WHATSAPP_ORDER_MODULE, {
  service: WhatsAppOrderModuleService,
})
