"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.POST = exports.GET = void 0;
const whatsapp_order_1 = require("../../../../modules/whatsapp-order");
const GET = async (req, res) => {
    const { id } = req.params;
    const whatsappOrderService = req.scope.resolve(whatsapp_order_1.WHATSAPP_ORDER_MODULE);
    const order = await whatsappOrderService.retrieveWhatsAppOrder(id);
    if (!order) {
        return res.status(404).json({ message: "WhatsApp order not found" });
    }
    return res.json({ whatsapp_order: order });
};
exports.GET = GET;
const POST = async (req, res) => {
    const { id } = req.params;
    const body = req.body;
    const whatsappOrderService = req.scope.resolve(whatsapp_order_1.WHATSAPP_ORDER_MODULE);
    const existing = await whatsappOrderService.retrieveWhatsAppOrder(id);
    if (!existing) {
        return res.status(404).json({ message: "WhatsApp order not found" });
    }
    const messages = Array.isArray(existing.messages)
        ? [...existing.messages]
        : [];
    const updatePayload = { id };
    if (body.status !== undefined)
        updatePayload.status = body.status;
    if (body.responsible_brand !== undefined)
        updatePayload.responsible_brand = body.responsible_brand;
    if (body.standard_total_lkr !== undefined)
        updatePayload.standard_total_lkr = Number(body.standard_total_lkr);
    if (body.delivery_fee_lkr !== undefined)
        updatePayload.delivery_fee_lkr = Number(body.delivery_fee_lkr);
    if (body.assigned_staff !== undefined)
        updatePayload.assigned_staff = body.assigned_staff;
    if (body.staff_notes !== undefined)
        updatePayload.staff_notes = body.staff_notes;
    if (body.staff_takeover !== undefined) {
        updatePayload.staff_takeover = body.staff_takeover;
        if (body.staff_takeover) {
            updatePayload.bot_step = "staff_takeover";
            if (!body.status && existing.status !== "order_confirmed") {
                updatePayload.status = "staff_takeover";
            }
        }
    }
    if (body.staff_reply && body.staff_reply.trim()) {
        const staffName = body.assigned_staff || existing.assigned_staff || "Softwave Staff";
        messages.push({
            id: `msg_${Date.now()}_s`,
            sender: "staff",
            text: body.staff_reply.trim(),
            timestamp: new Date().toISOString(),
            sender_name: staffName,
        });
        updatePayload.messages = messages;
        updatePayload.staff_takeover = true;
        updatePayload.bot_step = "staff_takeover";
        if (!body.status && existing.status === "pending_whatsapp") {
            updatePayload.status = "staff_takeover";
        }
    }
    const updated = await whatsappOrderService.updateWhatsAppOrders(updatePayload);
    return res.json({ whatsapp_order: updated });
};
exports.POST = POST;
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoicm91dGUuanMiLCJzb3VyY2VSb290IjoiIiwic291cmNlcyI6WyIuLi8uLi8uLi8uLi8uLi8uLi8uLi9zcmMvYXBpL2FkbWluL3doYXRzYXBwLW9yZGVycy9baWRdL3JvdXRlLnRzIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiI7OztBQUNBLHVFQUEwRTtBQUluRSxNQUFNLEdBQUcsR0FBRyxLQUFLLEVBQUUsR0FBa0IsRUFBRSxHQUFtQixFQUFFLEVBQUU7SUFDbkUsTUFBTSxFQUFFLEVBQUUsRUFBRSxHQUFHLEdBQUcsQ0FBQyxNQUFNLENBQUE7SUFDekIsTUFBTSxvQkFBb0IsR0FBRyxHQUFHLENBQUMsS0FBSyxDQUFDLE9BQU8sQ0FDNUMsc0NBQXFCLENBQ3RCLENBQUE7SUFFRCxNQUFNLEtBQUssR0FBRyxNQUFNLG9CQUFvQixDQUFDLHFCQUFxQixDQUFDLEVBQUUsQ0FBQyxDQUFBO0lBQ2xFLElBQUksQ0FBQyxLQUFLLEVBQUUsQ0FBQztRQUNYLE9BQU8sR0FBRyxDQUFDLE1BQU0sQ0FBQyxHQUFHLENBQUMsQ0FBQyxJQUFJLENBQUMsRUFBRSxPQUFPLEVBQUUsMEJBQTBCLEVBQUUsQ0FBQyxDQUFBO0lBQ3RFLENBQUM7SUFFRCxPQUFPLEdBQUcsQ0FBQyxJQUFJLENBQUMsRUFBRSxjQUFjLEVBQUUsS0FBSyxFQUFFLENBQUMsQ0FBQTtBQUM1QyxDQUFDLENBQUE7QUFaWSxRQUFBLEdBQUcsT0FZZjtBQUVNLE1BQU0sSUFBSSxHQUFHLEtBQUssRUFBRSxHQUFrQixFQUFFLEdBQW1CLEVBQUUsRUFBRTtJQUNwRSxNQUFNLEVBQUUsRUFBRSxFQUFFLEdBQUcsR0FBRyxDQUFDLE1BQU0sQ0FBQTtJQUN6QixNQUFNLElBQUksR0FBRyxHQUFHLENBQUMsSUFTaEIsQ0FBQTtJQUVELE1BQU0sb0JBQW9CLEdBQUcsR0FBRyxDQUFDLEtBQUssQ0FBQyxPQUFPLENBQzVDLHNDQUFxQixDQUN0QixDQUFBO0lBRUQsTUFBTSxRQUFRLEdBQUcsTUFBTSxvQkFBb0IsQ0FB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