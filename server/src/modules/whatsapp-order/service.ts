import { MedusaService } from "@medusajs/framework/utils"
import { WhatsAppOrder } from "./models/whatsapp-order"

class WhatsAppOrderModuleService extends MedusaService({
  WhatsAppOrder,
}) {}

export default WhatsAppOrderModuleService
