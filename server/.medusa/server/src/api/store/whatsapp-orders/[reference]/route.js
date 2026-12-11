"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GET = void 0;
const whatsapp_order_1 = require("../../../../modules/whatsapp-order");
const GET = async (req, res) => {
    const { reference } = req.params;
    const whatsappOrderService = req.scope.resolve(whatsapp_order_1.WHATSAPP_ORDER_MODULE);
    const orders = await whatsappOrderService.listWhatsAppOrders({
        reference: reference.toUpperCase(),
    });
    if (!orders.length) {
        return res.status(404).json({ message: `Order ${reference} not found` });
    }
    return res.json({ order: orders[0] });
};
exports.GET = GET;
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoicm91dGUuanMiLCJzb3VyY2VSb290IjoiIiwic291cmNlcyI6WyIuLi8uLi8uLi8uLi8uLi8uLi8uLi9zcmMvYXBpL3N0b3JlL3doYXRzYXBwLW9yZGVycy9bcmVmZXJlbmNlXS9yb3V0ZS50cyJdLCJuYW1lcyI6W10sIm1hcHBpbmdzIjoiOzs7QUFDQSx1RUFBMEU7QUFHbkUsTUFBTSxHQUFHLEdBQUcsS0FBSyxFQUFFLEdBQWtCLEVBQUUsR0FBbUIsRUFBRSxFQUFFO0lBQ25FLE1BQU0sRUFBRSxTQUFTLEVBQUUsR0FBRyxHQUFHLENBQUMsTUFBTSxDQUFBO0lBQ2hDLE1BQU0sb0JBQW9CLEdBQUcsR0FBRyxDQUFDLEtBQUssQ0FBQyxPQUFPLENBQzVDLHNDQUFxQixDQUN0QixDQUFBO0lBRUQsTUFBTSxNQUFNLEdBQUcsTUFBTSxvQkFBb0IsQ0FBQyxrQkFBa0IsQ0FBQztRQUMzRCxTQUFTLEVBQUUsU0FBUyxDQUFDLFdBQVcsRUFBRTtLQUNuQyxDQUFDLENBQUE7SUFFRixJQUFJLENBQUMsTUFBTSxDQUFDLE1BQU0sRUFBRSxDQUFDO1FBQ25CLE9BQU8sR0FBRyxDQUFDLE1BQU0sQ0FBQyxHQUFHLENBQUMsQ0FBQyxJQUFJLENBQUMsRUFBRSxPQUFPLEVBQUUsU0FBUyxTQUFTLFlBQVksRUFBRSxDQUFDLENBQUE7SUFDMUUsQ0FBQztJQUVELE9BQU8sR0FBRyxDQUFDLElBQUksQ0FBQyxFQUFFLEtBQUssRUFBRSxNQUFNLENBQUMsQ0FBQyxDQUFDLEVBQUUsQ0FBQyxDQUFBO0FBQ3ZDLENBQUMsQ0FBQTtBQWZZLFFBQUEsR0FBRyxPQWVmIn0=