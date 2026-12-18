"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.POST = void 0;
const zod_1 = require("zod");
const whatsapp_order_1 = require("../../../modules/whatsapp-order");
const ItemSchema = zod_1.z.object({
    product_id: zod_1.z.string(),
    product_title: zod_1.z.string(),
    handle: zod_1.z.string().optional(),
    variant_id: zod_1.z.string().optional(),
    variant_title: zod_1.z.string().optional(),
    quantity: zod_1.z.number().int().positive(),
    min_quantity: zod_1.z.number().int().positive().optional(),
    unit_price_lkr: zod_1.z.number().nonnegative(),
    line_total_lkr: zod_1.z.number().nonnegative(),
    is_custom_quote: zod_1.z.boolean().default(false),
    responsible_brand: zod_1.z.string().optional(),
    options: zod_1.z.record(zod_1.z.string()).optional(),
    personalisation_text: zod_1.z.string().optional(),
    artwork_status: zod_1.z.enum(["has_artwork", "needs_design_support"]).default("has_artwork"),
    artwork_notes: zod_1.z.string().optional(),
});
const CreateWhatsAppOrderSchema = zod_1.z.object({
    items: zod_1.z.array(ItemSchema).min(1),
    customer_name: zod_1.z.string().optional(),
    customer_phone: zod_1.z.string().optional(),
    medusa_cart_id: zod_1.z.string().optional(),
});
function generateOrderReference() {
    const year = new Date().getFullYear();
    const rand = Math.floor(1000 + Math.random() * 9000);
    return `SW-${year}-${rand}`;
}
const POST = async (req, res) => {
    const parsed = CreateWhatsAppOrderSchema.safeParse(req.body);
    if (!parsed.success) {
        return res.status(400).json({
            message: "Invalid WhatsApp order payload",
            errors: parsed.error.flatten(),
        });
    }
    const { items, customer_name, customer_phone, medusa_cart_id } = parsed.data;
    const whatsappOrderService = req.scope.resolve(whatsapp_order_1.WHATSAPP_ORDER_MODULE);
    let reference = generateOrderReference();
    for (let i = 0; i < 5; i++) {
        const existing = await whatsappOrderService.listWhatsAppOrders({ reference });
        if (!existing.length)
            break;
        reference = generateOrderReference();
    }
    const standard_total_lkr = items.reduce((sum, item) => sum + (item.is_custom_quote ? 0 : item.line_total_lkr), 0);
    const has_custom_items = items.some((i) => i.is_custom_quote);
    const responsible_brand = items.find((i) => i.responsible_brand)?.responsible_brand || "Softwave Print";
    const whatsappNumber = (process.env.WHATSAPP_NUMBER || "94777389522").replace(/[^\d]/g, "");
    const prefilled_message = [
        `Hi Softwave! I'd like to continue my order.`,
        `Order Reference: ${reference}`,
        `Items: ${items.map((i) => `${i.product_title} x${i.quantity}`).join(", ")}`,
    ].join("\n");
    const whatsapp_link = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(prefilled_message)}`;
    const order = await whatsappOrderService.createWhatsAppOrders({
        reference,
        medusa_cart_id: medusa_cart_id || null,
        items: items,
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
        messages: [],
        prefilled_message,
        whatsapp_link,
    });
    return res.status(201).json({ order });
};
exports.POST = POST;
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoicm91dGUuanMiLCJzb3VyY2VSb290IjoiIiwic291cmNlcyI6WyIuLi8uLi8uLi8uLi8uLi8uLi9zcmMvYXBpL3N0b3JlL3doYXRzYXBwLW9yZGVycy9yb3V0ZS50cyJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiOzs7QUFDQSw2QkFBdUI7QUFDdkIsb0VBQXVFO0FBR3ZFLE1BQU0sVUFBVSxHQUFHLE9BQUMsQ0FBQyxNQUFNLENBQUM7SUFDMUIsVUFBVSxFQUFFLE9BQUMsQ0FBQyxNQUFNLEVBQUU7SUFDdEIsYUFBYSxFQUFFLE9BQUMsQ0FBQyxNQUFNLEVBQUU7SUFDekIsTUFBTSxFQUFFLE9BQUMsQ0FBQyxNQUFNLEVBQUUsQ0FBQyxRQUFRLEVBQUU7SUFDN0IsVUFBVSxFQUFFLE9BQUMsQ0FBQyxNQUFNLEVBQUUsQ0FBQyxRQUFRLEVBQUU7SUFDakMsYUFBYSxFQUFFLE9BQUMsQ0FBQyxNQUFNLEVBQUUsQ0FBQyxRQUFRLEVBQUU7SUFDcEMsUUFBUSxFQUFFLE9BQUMsQ0FBQyxNQUFNLEVBQUUsQ0FBQyxHQUFHLEVBQUUsQ0FBQyxRQUFRLEVBQUU7SUFDckMsWUFBWSxFQUFFLE9BQUMsQ0FBQyxNQUFNLEVBQUUsQ0FBQyxHQUFHLEVBQUUsQ0FBQyxRQUFRLEVBQUUsQ0FBQyxRQUFRLEVBQUU7SUFDcEQsY0FBYyxFQUFFLE9BQUMsQ0FBQyxNQUFNLEVBQUUsQ0FBQyxXQUFXLEVBQUU7SUFDeEMsY0FBYyxFQUFFLE9BQUMsQ0FBQyxNQUFNLEVBQUUsQ0FBQyxXQUFXLEVBQUU7SUFDeEMsZUFBZSxFQUFFLE9BQUMsQ0FBQyxPQUFPLEVBQUUsQ0FBQyxPQUFPLENBQUMsS0FBSyxDQUFDO0lBQzNDLGlCQUFpQixFQUFFLE9BQUMsQ0FBQyxNQUFNLEVBQUUsQ0FBQyxRQUFRLEVBQUU7SUFDeEMsT0FBTyxFQUFFLE9BQUMsQ0FBQyxNQUFNLENBQUMsT0FBQyxDQUFDLE1BQU0sRUFBRSxDQUFDLENBQUMsUUFBUSxFQUFFO0lBQ3hDLG9CQUFvQixFQUFFLE9BQUMsQ0FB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