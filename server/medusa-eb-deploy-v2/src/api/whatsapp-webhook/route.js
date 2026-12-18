"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.POST = exports.GET = void 0;
const whatsapp_order_1 = require("../../modules/whatsapp-order");
const bot_engine_1 = require("../../modules/whatsapp-order/bot-engine");
/**
 * Meta WhatsApp Cloud API webhook verification
 */
const GET = async (req, res) => {
    const mode = req.query["hub.mode"];
    const token = req.query["hub.verify_token"];
    const challenge = req.query["hub.challenge"];
    const expected = process.env.WHATSAPP_VERIFY_TOKEN || "softwave-verify-token";
    if (mode === "subscribe" && token === expected) {
        return res.status(200).send(challenge);
    }
    return res.status(403).json({ message: "Verification failed" });
};
exports.GET = GET;
/**
 * Handles both Meta WhatsApp Cloud API webhooks and the built-in Softwave Bot Simulator.
 */
const POST = async (req, res) => {
    const body = req.body;
    let text = "";
    let customerPhone;
    let customerName;
    let explicitReference;
    // 1. Check Meta WhatsApp Cloud API shape
    const waMsg = body?.entry?.[0]?.changes?.[0]?.value?.messages?.[0];
    if (waMsg) {
        text = waMsg?.text?.body || "";
        customerPhone = waMsg?.from;
        customerName =
            body?.entry?.[0]?.changes?.[0]?.value?.contacts?.[0]?.profile?.name;
    }
    else {
        // 2. Direct / simulator shape
        text = typeof body?.text === "string" ? body.text : "";
        customerPhone =
            typeof body?.customer_phone === "string" ? body.customer_phone : undefined;
        customerName =
            typeof body?.customer_name === "string" ? body.customer_name : undefined;
        explicitReference =
            typeof body?.reference === "string" ? body.reference.toUpperCase() : undefined;
    }
    if (!text.trim()) {
        return res.status(400).json({ message: "Message text is required" });
    }
    const whatsappOrderService = req.scope.resolve(whatsapp_order_1.WHATSAPP_ORDER_MODULE);
    const refFromText = (0, bot_engine_1.extractOrderReference)(text);
    const targetRef = explicitReference || refFromText;
    let orderRecord = null;
    if (targetRef) {
        const found = await whatsappOrderService.listWhatsAppOrders({
            reference: targetRef,
        });
        orderRecord = found[0];
    }
    else if (customerPhone) {
        const byPhone = await whatsappOrderService.listWhatsAppOrders({ customer_phone: customerPhone }, { order: { created_at: "DESC" }, take: 1 });
        orderRecord = byPhone[0];
    }
    if (!orderRecord) {
        return res.status(404).json({
            message: "No matching order found. Please include your Softwave order reference (e.g. SW-2026-1234).",
        });
    }
    const state = {
        reference: orderRecord.reference,
        items: (orderRecord.items || []),
        standard_total_lkr: Number(orderRecord.standard_total_lkr || 0),
        delivery_fee_lkr: Number(orderRecord.delivery_fee_lkr || 0),
        has_custom_items: Boolean(orderRecord.has_custom_items),
        responsible_brand: orderRecord.responsible_brand || "Softwave Print",
        status: orderRecord.status,
        bot_step: orderRecord.bot_step,
        customer_name: customerName || orderRecord.customer_name || null,
        customer_phone: customerPhone || orderRecord.customer_phone || null,
        artwork_link: orderRecord.artwork_link || null,
        required_date: orderRecord.required_date || null,
        delivery_method: orderRecord.delivery_method || null,
        delivery_address: orderRecord.delivery_address || null,
        payment_method: orderRecord.payment_method || null,
        staff_takeover: Boolean(orderRecord.staff_takeover),
        messages: (orderRecord.messages || []),
    };
    const { updated, botReply } = (0, bot_engine_1.processBotMessage)(state, text, customerName);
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
        messages: updated.messages,
    });
    // Optional: send reply via Meta WhatsApp Cloud API if credentials are set
    if (botReply &&
        customerPhone &&
        process.env.WHATSAPP_CLOUD_TOKEN &&
        process.env.WHATSAPP_PHONE_NUMBER_ID) {
        try {
            await fetch(`https://graph.facebook.com/v20.0/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`, {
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
            });
        }
        catch (err) {
            console.warn("[whatsapp-webhook] Cloud API send skipped:", err);
        }
    }
    return res.json({ order: saved, reply: botReply });
};
exports.POST = POST;
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoicm91dGUuanMiLCJzb3VyY2VSb290IjoiIiwic291cmNlcyI6WyIuLi8uLi8uLi8uLi8uLi9zcmMvYXBpL3doYXRzYXBwLXdlYmhvb2svcm91dGUudHMiXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6Ijs7O0FBQ0EsaUVBQW9FO0FBRXBFLHdFQVFnRDtBQUVoRDs7R0FFRztBQUNJLE1BQU0sR0FBRyxHQUFHLEtBQUssRUFBRSxHQUFrQixFQUFFLEdBQW1CLEVBQUUsRUFBRTtJQUNuRSxNQUFNLElBQUksR0FBRyxHQUFHLENBQUMsS0FBSyxDQUFDLFVBQVUsQ0FBQyxDQUFBO0lBQ2xDLE1BQU0sS0FBSyxHQUFHLEdBQUcsQ0FBQyxLQUFLLENBQUMsa0JBQWtCLENBQUMsQ0FBQTtJQUMzQyxNQUFNLFNBQVMsR0FBRyxHQUFHLENBQUMsS0FBSyxDQUFDLGVBQWUsQ0FBQyxDQUFBO0lBRTVDLE1BQU0sUUFBUSxHQUFHLE9BQU8sQ0FBQyxHQUFHLENBQUMscUJBQXFCLElBQUksdUJBQXVCLENBQUE7SUFDN0UsSUFBSSxJQUFJLEtBQUssV0FBVyxJQUFJLEtBQUssS0FBSyxRQUFRLEVBQUUsQ0FBQztRQUMvQyxPQUFPLEdBQUcsQ0FBQyxNQUFNLENBQUMsR0FBRyxDQUFDLENBQUMsSUFBSSxDQUFDLFNBQVMsQ0FBQyxDQUFBO0lBQ3hDLENBQUM7SUFDRCxPQUFPLEdBQUcsQ0FBQyxNQUFNLENBQUMsR0FBRyxDQUFDLENBQUMsSUFBSSxDQUFDLEVBQUUsT0FBTyxFQUFFLHFCQUFxQixFQUFFLENBQUMsQ0FBQTtBQUNqRSxDQUFDLENBQUE7QUFWWSxRQUFBLEdBQUcsT0FVZjtBQUVEOztHQUVHO0FBQ0ksTUFBTSxJQUFJLEdBQUcsS0FBSyxFQUFFLEdBQWtCLEVBQUUsR0FBbUIsRUFBRSxFQUFFO0lBQ3BFLE1BQU0sSUFBSSxHQUFHLEdBQUcsQ0FBQyxJQUEyQixDQUFBO0lBRTVDLElBQUksSUFBSSxHQUFHLEVBQUUsQ0FBQTtJQUNiLElBQUksYUFBaUMsQ0FBQTtJQUNyQyxJQUFJLFlBQWdDLENBQUE7SUFDcEMsSUFBSSxpQkFBcUMsQ0FBQTtJQUV6Qyx5Q0FBeUM7SUFDekMsTUFBTSxLQUFLLEdBQUcsSUFBSSxFQUFFLEtBQUssRUFBRSxDQUFDLENBQUMsQ0FBQyxFQUFFLE9BQU8sRUFBRSxDQUFDLENBQUMsQ0FBQyxFQUFFLEtBQUssRUFBRSxRQUFRLEVBQUUsQ0FBQyxDQUFDLENBQUMsQ0FBQTtJQUNsRSxJQUFJLEtBQUssRUFBRSxDQUFDO1FBQ1YsSUFBSSxHQUFHLEtBQUssRUFBRSxJQUFJLEVBQUUsSUFBSSxJQUFJLEVBQUUsQ0FBQTtRQUM5QixhQUFhLEdBQUcsS0FBSyxFQUFFLElBQUksQ0FBQTtRQUMzQixZQUFZO1lBQ1YsSUFBSSxFQUFFLEtBQUssRUFBRSxDQUFDLENBQUMsQ0FBQyxFQUFFLE9BQU8sRUFBRSxDQUFDLENBQUMsQ0FBQyxFQUFFLEtBQUssRUFBRSxRQUFRLEVBQUUsQ0FBQyxDQUFDLENBQUMsRUFBRSxPQUFPLEVBQUUsSUFBSSxDQUFBO0lBQ3ZFLENBQUM7U0FBTSxDQUFDO1FBQ04sOEJBQThCO1FBQzlCLElBQUksR0FBRyxPQUFPLElBQUksRUFBRSxJQUFJLEtBQUssUUFBUSxDQUFDLENBQUMsQ0FBQyxJQUFJLENBQUMsSUFBSSxDQUFDLENBQUMsQ0FBQyxFQUFFLENBQUE7UUFDdEQsYUFBYTtZQUNYLE9BQU8sSUFBSSxFQUFFLGNBQWMsS0FBSyxRQUFRLENBQUMsQ0FBQyxDQUFDLElBQUksQ0FBQyxjQUFjLENBQUMsQ0FBQyxDQUFDLFNBQVMsQ0FBQTtRQUM1RSxZQUFZO1lBQ1YsT0FBTyxJQUFJLEVBQUUsYUFBYSxLQUFLLFFBQVEsQ0FBQyxDQUFDLENBQUMsSUFBSSxDQUFDLGFBQWEsQ0FBQyxDQUFDLENBQUMsU0FBUyxDQUFBO1FBQzFFLGlCQUFpQjtZQUNmLE9BQU8sSUFBSSxFQUFFLFNBQVMsS0FBSyxRQUFRLENBQUMsQ0FBQyxDQUFDLElBQUksQ0FBQyxTQUFTLENBQUMsV0FBVyxFQUFFLENBQUMsQ0FBQyxDQUFDLFNBQVMsQ0FBQTtJQUNsRixDQUFDO0lBRUQsSUFBSSxDQUFDLElBQUksQ0FBQyxJQUFJLEVBQUUsRUFBRSxDQUFDO1FBQ2pCLE9BQU8sR0FBRyxDQUFDLE1BQU0sQ0FBQyxHQUFHLENBQUMsQ0FBQyxJQUFJLENBQUMsRUFBRSxPQUFPLEVBQUUsMEJBQTBCLEVBQUUsQ0FBQyxDQUFBO0lBQ3RFLENBQUM7SUFFRCxNQUFNLG9CQUFvQixHQUFHLEdBQUcsQ0FBQyxLQUFLLENBQUMsT0FBTyxDQUM1QyxzQ0FBcUIsQ0FDdEIsQ0FBQTtJQUVELE1BQU0sV0FBVyxHQUFHLElBQUEsa0NBQXFCLEVBQUMsSUFBSSxDQUFDLENBQUE7SUFDL0MsTUFBTSxTQUFTLEdBQUcsaUJBQWlCLElBQUksV0FBVyxDQUFBO0lBRWxELElBQUksV0FBVyxHQUFRLElBQUksQ0FBQTtJQUUzQixJQUFJLFNBQVMsRUFBRSxDQUFDO1FBQ2QsTUFBTSxLQUFLLEdBQUcsTUFBTSxvQkFBb0IsQ0FBQyxrQkFBa0IsQ0FBQztZQUMxRCxTQUFTLEVBQUUsU0FBUztTQUNyQixDQUFDLENBQUE7UUFDRixXQUFXLEdBQUcsS0FBSyxDQUFDLENBQUMsQ0FBQyxDQUFBO0lBQ3hCLENBQUM7U0FBTSxJQUFJLGFBQWEsRUFBRSxDQUFDO1FBQ3pCLE1BQU0sT0FBTyxHQUFHLE1BQU0sb0JBQW9CLENBQUMsa0JBQWtCLENBQzNELEVBQUUsY0FBYyxFQUFFLGFBQWEsRUFBRSxFQUNqQyxFQUFFLEtBQUssRUFBRSxFQUFFLFVBQVUsRUFBRSxNQUFNLEVBQUUsRUFBRSxJQUFJLEVBQUUsQ0FBQyxFQUFFLENBQzNDLENBQUE7UUFDRCxXQUFXLEdBQUcsT0FBTyxDQUFDLENBQUMsQ0FBQyxDQUFBO0lBQzFCLENBQUM7SUFFRCxJQUFJLENBQUMsV0FBVyxFQUFFLENBQUM7UUFDakIsT0FBTyxHQUFHLENBQUMsTUFBTSxDQUFDLEdBQUcsQ0FBQyxDQUFDLElBQUksQ0FBQztZQUMxQixPQUFPLEVBQ0wsNEZBQTRGO1NBQy9GLENBQUMsQ0FBQTtJQUNKLENBQUM7SUFFRCxNQUFNLEtBQUssR0FBZTtRQUN4QixTQUFTLEVBQUUsV0FBVyxDQUFDLFNBQVM7UUFDaEMsS0FBSyxFQUFFLENBQUMsV0FBVyxDQUFDLEtBQUssSUFBSSxFQUFFLENBQXdCO1FBQ3ZELGtCQUFrQixFQUFFLE1BQU0sQ0FBQyxXQUFXLENBQUMsa0JBQWtCLElBQUksQ0FBQyxDQUFDO1FBQy9ELGdCQUFnQixFQUFFLE1BQU0sQ0FBQyxXQUFXLENBQUMsZ0JBQWdCLElBQUksQ0FBQyxDQUFDO1FBQzNELGdCQUFnQixFQUFFLE9BQU8sQ0FBQyxXQUFXLENBQUMsZ0JBQWdCLENBQUM7UUFDdkQsaUJBQWlCLEVBQUUsV0FBVyxDQUFDLGlCQUFpQixJQUFJLGdCQUFnQjtRQUNwRSxNQUFNLEVBQUUsV0FBVyxDQUFDLE1BQXFCO1FBQ3pDLFFBQVEsRUFBRSxXQUFXLENBQUMsUUFBbUI7UUFDekMsYUFBYSxFQUFFLFlBQVksSUFBSSxXQUFXLENBQUMsYUFBYSxJQUFJLElBQUk7UUFDaEUsY0FBYyxFQUFFLGFBQWEsSUFBSSxXQUFXLENBQUMsY0FBYyxJQUFJLElBQUk7UUFDbkUsWUFBWSxFQUFFLFdBQVcsQ0FBQyxZQUFZLElBQUksSUFBSTtRQUM5QyxhQUFhLEVBQUUsV0FBVyxDQUFDLGFBQWEsSUFBSSxJQUFJO1FBQ2hELGVBQWUsRUFBRSxXQUFXLENBQUMsZUFBZSxJQUFJLElBQUk7UUFDcEQsZ0JBQWdCLEVBQUUsV0FBVyxDQUFDLGdCQUFnQixJQUFJLElBQUk7UUFDdEQsY0FBYyxFQUFFLFdBQVcsQ0FBQyxjQUFjLElBQUksSUFBSTtRQUNsRCxjQUFjLEVBQUUsT0FBTyxDQUFDLFdBQVcsQ0FBQyxjQUFjLENBQUM7UUFDbkQsUUFBUSxFQUFFLENBQUMsV0FBVyxDQUFDLFFBQVEsSUFBSSxFQUFFLENBQWtCO0tBQ3hELENBQUE7SUFFRCxNQUFNLEVBQUUsT0FBTyxFQUFFLFFBQVEsRUFBRSxHQUFHLElBQUEsOEJBQWlCLEVBQUMsS0FBSyxFQUFFLElBQUksRUFBRSxZQUFZLENBQUMsQ0FBQTtJQUUxRSxNQUFNLEtBQUssR0FBRyxNQUFNLG9CQUFvQixDQUFDLG9CQUFvQixDQUFDO1FBQzVELEVBQUUsRUFBRSxXQUFXLENBQUMsRUFBRTtRQUNsQixNQUFNLEVBQUUsT0FBTyxDQUFDLE1BQU07UUFDdEIsUUFBUSxFQUFFLE9BQU8sQ0FBQyxRQUFRO1FBQzFCLGFBQWEsRUFBRSxPQUFPLENBQUMsYUFBYTtRQUNwQyxjQUFjLEVBQUUsT0FBTyxDQUFDLGNBQWM7UUFDdEMsWUFBWSxFQUFFLE9BQU8sQ0FBQyxZQUFZO1FBQ2xDLGFBQWEsRUFBRSxPQUFPLENBQUMsYUFBYTtRQUNwQyxlQUFlLEVBQUUsT0FBTyxDQUFDLGVBQWU7UUFDeEMsZ0JBQWdCLEVBQUUsT0FBTyxDQUFDLGdCQUFnQjtRQUMxQyxnQkFBZ0IsRUFBRSxPQUFPLENBQUMsZ0JBQWdCO1FBQzFDLGNBQWMsRUFBRSxPQUFPLENBQUMsY0FBYztRQUN0QyxnQkFBZ0IsRUFBRSxPQUFPLENBQUMsZ0JBQWdCO1FBQzFDLGNBQWMsRUFBRSxPQUFPLENBQUMsY0FBYztRQUN0QyxRQUFRLEVBQUUsT0FBTyxDQUFDLFFBQThDO0tBQ2pFLENBQUMsQ0FBQTtJQUVGLDBFQUEwRTtJQUMxRSxJQUNFLFFBQVE7UUFDUixhQUFhO1FBQ2IsT0FBTyxDQUFDLEdBQUcsQ0FBQyxvQkFBb0I7UUFDaEMsT0FBTyxDQUFDLEdBQUcsQ0FBQyx3QkFBd0IsRUFDcEMsQ0FBQztRQUNELElBQUksQ0FBQztZQUNILE1BQU0sS0FBSyxDQUNULG9DQUFvQyxPQUFPLENBQUMsR0FBRyxDQUFDLHdCQUF3QixXQUFXLEVBQ25GO2dCQUNFLE1BQU0sRUFBRSxNQUFNO2dCQUNkLE9BQU8sRUFBRTtvQkFDUCxhQUFhLEVBQUUsVUFBVSxPQUFPLENBQUMsR0FBRyxDQUFDLG9CQUFvQixFQUFFO29CQUMzRCxjQUFjLEVBQUUsa0JBQWtCO2lCQUNuQztnQkFDRCxJQUFJLEVBQUUsSUFBSSxDQUFDLFNBQVMsQ0FBQztvQkFDbkIsaUJBQWlCLEVBQUUsVUFBVTtvQkFDN0IsRUFBRSxFQUFFLGFBQWE7b0JBQ2pCLElBQUksRUFBRSxNQUFNO29CQUNaLElBQUksRUFBRSxFQUFFLElBQUksRUFBRSxRQUFRLEVBQUU7aUJBQ3pCLENBQUM7YUFDSCxDQUNGLENBQUE7UUFDSCxDQUFDO1FBQUMsT0FBTyxHQUFHLEVBQUUsQ0FBQztZQUNiLE9BQU8sQ0FBQyxJQUFJLENBQUMsNENBQTRDLEVBQUUsR0FBRyxDQUFDLENBQUE7UUFDakUsQ0FBQztJQUNILENBQUM7SUFFRCxPQUFPLEdBQUcsQ0FBQyxJQUFJLENBQUMsRUFBRSxLQUFLLEVBQUUsS0FBSyxFQUFFLEtBQUssRUFBRSxRQUFRLEVBQUUsQ0FBQyxDQUFBO0FBQ3BELENBQUMsQ0FBQTtBQWhJWSxRQUFBLElBQUksUUFnSWhCIn0=