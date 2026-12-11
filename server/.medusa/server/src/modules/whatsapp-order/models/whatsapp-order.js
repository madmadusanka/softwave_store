"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.WhatsAppOrder = void 0;
const utils_1 = require("@medusajs/framework/utils");
exports.WhatsAppOrder = utils_1.model.define("whatsapp_order", {
    id: utils_1.model.id().primaryKey(),
    reference: utils_1.model.text().unique(),
    medusa_cart_id: utils_1.model.text().nullable(),
    items: utils_1.model.json(),
    standard_total_lkr: utils_1.model.number().default(0),
    delivery_fee_lkr: utils_1.model.number().default(0),
    has_custom_items: utils_1.model.boolean().default(false),
    responsible_brand: utils_1.model.text().default("Softwave Print"),
    status: utils_1.model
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
    bot_step: utils_1.model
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
    customer_name: utils_1.model.text().nullable(),
    customer_phone: utils_1.model.text().nullable(),
    artwork_link: utils_1.model.text().nullable(),
    required_date: utils_1.model.text().nullable(),
    delivery_method: utils_1.model.text().nullable(),
    delivery_address: utils_1.model.text().nullable(),
    payment_method: utils_1.model.text().nullable(),
    assigned_staff: utils_1.model.text().nullable(),
    staff_takeover: utils_1.model.boolean().default(false),
    staff_notes: utils_1.model.text().nullable(),
    messages: utils_1.model.json(),
    prefilled_message: utils_1.model.text(),
    whatsapp_link: utils_1.model.text(),
});
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoid2hhdHNhcHAtb3JkZXIuanMiLCJzb3VyY2VSb290IjoiIiwic291cmNlcyI6WyIuLi8uLi8uLi8uLi8uLi8uLi9zcmMvbW9kdWxlcy93aGF0c2FwcC1vcmRlci9tb2RlbHMvd2hhdHNhcHAtb3JkZXIudHMiXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6Ijs7O0FBQUEscURBQWlEO0FBRXBDLFFBQUEsYUFBYSxHQUFHLGFBQUssQ0FBQyxNQUFNLENBQUMsZ0JBQWdCLEVBQUU7SUFDMUQsRUFBRSxFQUFFLGFBQUssQ0FBQyxFQUFFLEVBQUUsQ0FBQyxVQUFVLEVBQUU7SUFDM0IsU0FBUyxFQUFFLGFBQUssQ0FBQyxJQUFJLEVBQUUsQ0FBQyxNQUFNLEVBQUU7SUFDaEMsY0FBYyxFQUFFLGFBQUssQ0FBQyxJQUFJLEVBQUUsQ0FBQyxRQUFRLEVBQUU7SUFDdkMsS0FBSyxFQUFFLGFBQUssQ0FBQyxJQUFJLEVBQUU7SUFDbkIsa0JBQWtCLEVBQUUsYUFBSyxDQUFDLE1BQU0sRUFBRSxDQUFDLE9BQU8sQ0FBQyxDQUFDLENBQUM7SUFDN0MsZ0JBQWdCLEVBQUUsYUFBSyxDQUFDLE1BQU0sRUFBRSxDQUFDLE9BQU8sQ0FBQyxDQUFDLENBQUM7SUFDM0MsZ0JBQWdCLEVBQUUsYUFBSyxDQUFDLE9BQU8sRUFBRSxDQUFDLE9BQU8sQ0FBQyxLQUFLLENBQUM7SUFDaEQsaUJBQWlCLEVBQUUsYUFBSyxDQUFDLElBQUksRUFBRSxDQUFDLE9BQU8sQ0FBQyxnQkFBZ0IsQ0FBQztJQUN6RCxNQUFNLEVBQUUsYUFBSztTQUNWLElBQUksQ0FBQztRQUNKLGtCQUFrQjtRQUNsQixrQkFBa0I7UUFDbEIsaUJBQWlCO1FBQ2pCLGtCQUFrQjtRQUNsQixpQkFBaUI7UUFDakIsZ0JBQWdCO1FBQ2hCLFdBQVc7S0FDWixDQUFDO1NBQ0QsT0FBTyxDQUFDLGtCQUFrQixDQUFDO0lBQzlCLFFBQVEsRUFBRSxhQUFLO1NBQ1osSUFBSSxDQUFDO1FBQ0osb0JBQW9CO1FBQ3BCLGFBQWE7UUFDYixtQkFBbUI7UUFDbkIscUJBQXFCO1FBQ3JCLHNCQUFzQjtRQUN0QixvQkFBb0I7UUFDcEIsV0FBVztRQUNYLGdCQUFnQjtLQUNqQixDQUFDO1NBQ0QsT0FBTyxDQUFDLG9CQUFvQixDQUFDO0lBQ2hDLGFBQWEsRUFBRSxhQUFLLENBQUMsSUFBSSxFQUFFLENBQUMsUUFBUSxFQUFFO0lBQ3RDLGNBQWMsRUFBRSxhQUFLLENBQUMsSUFBSSxFQUFFLENBQUMsUUFBUSxFQUFFO0lBQ3ZDLFlBQVksRUFBRSxhQUFLLENBQUMsSUFBSSxFQUFFLENBQUMsUUFBUSxFQUFFO0lBQ3JDLGFBQWEsRUFBRSxhQUFLLENBQUMsSUFBSSxFQUFFLENBQUMsUUFBUSxFQUFFO0lBQ3RDLGVBQWUsRUFBRSxhQUFLLENBQUMsSUFBSSxFQUFFLENBQUMsUUFBUSxFQUFFO0lBQ3hDLGdCQUFnQixFQUFFLGFBQUssQ0FBQyxJQUFJLEVBQUUsQ0FBQyxRQUFRLEVBQUU7SUFDekMsY0FBYyxFQUFFLGFBQUssQ0FBQyxJQUFJLEVBQUUsQ0FBQyxRQUFRLEVBQUU7SUFDdkMsY0FBYyxFQUFFLGFBQUssQ0FBQyxJQUFJLEVBQUUsQ0FBQyxRQUFRLEVBQUU7SUFDdkMsY0FBYyxFQUFFLGFBQUssQ0FBQyxPQUFPLEVBQUUsQ0FBQyxPQUFPLENBQUMsS0FBSyxDQUFDO0lBQzlDLFdBQVcsRUFBRSxhQUFLLENBQUMsSUFBSSxFQUFFLENBQUMsUUFBUSxFQUFFO0lBQ3BDLFFBQVEsRUFBRSxhQUFLLENBQUMsSUFBSSxFQUFFO0lBQ3RCLGlCQUFpQixFQUFFLGFBQUssQ0FBQyxJQUFJLEVBQUU7SUFDL0IsYUFBYSxFQUFFLGFBQUssQ0FBQyxJQUFJLEVBQUU7Q0FDNUIsQ0FBQyxDQUFBIn0=