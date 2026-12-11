"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const node_test_1 = __importDefault(require("node:test"));
const strict_1 = __importDefault(require("node:assert/strict"));
const bot_engine_1 = require("../src/modules/whatsapp-order/bot-engine");
function makeBusinessCardOrder() {
    return {
        reference: "SW-2026-4821",
        items: [
            {
                product_id: "prod_bc",
                product_title: "Premium Business Cards",
                handle: "premium-business-cards",
                quantity: 500,
                min_quantity: 100,
                unit_price_lkr: 18,
                line_total_lkr: 9000,
                is_custom_quote: false,
                responsible_brand: "Softwave Print",
                options: {
                    "Print Sides": "Double-sided",
                    Finish: "Matte-laminated",
                    Size: "90mm x 54mm (Standard)",
                },
                artwork_status: "has_artwork",
            },
        ],
        standard_total_lkr: 9000,
        delivery_fee_lkr: 0,
        has_custom_items: false,
        responsible_brand: "Softwave Print",
        status: "pending_whatsapp",
        bot_step: "awaiting_reference",
        customer_name: "Kasun",
        customer_phone: "94771234567",
        artwork_link: null,
        required_date: null,
        delivery_method: null,
        delivery_address: null,
        payment_method: null,
        staff_takeover: false,
        messages: [],
    };
}
(0, node_test_1.default)("extractOrderReference parses SW-YYYY-NNNN from prefilled WhatsApp message", () => {
    const ref = (0, bot_engine_1.extractOrderReference)("Hi Softwave! I'd like to continue my order.\nOrder Reference: SW-2026-4821");
    strict_1.default.equal(ref, "SW-2026-4821");
});
(0, node_test_1.default)("Acceptance example: 500 double-sided matte-laminated business cards -> Order confirmed", () => {
    let state = makeBusinessCardOrder();
    // 1. Customer sends prefilled message
    let res = (0, bot_engine_1.processBotMessage)(state, "Hi Softwave! Order Reference: SW-2026-4821");
    state = res.updated;
    strict_1.default.ok(res.botReply?.includes("Premium Business Cards"));
    strict_1.default.ok(res.botReply?.includes("500"));
    strict_1.default.ok(res.botReply?.includes("Double-sided"));
    strict_1.default.ok(res.botReply?.includes("Matte-laminated"));
    strict_1.default.ok(res.botReply?.includes("9,000.00"));
    strict_1.default.equal(state.bot_step, "ask_artwork");
    // 2. Customer provides artwork link
    res = (0, bot_engine_1.processBotMessage)(state, "https://drive.google.com/cards.pdf");
    state = res.updated;
    strict_1.default.equal(state.artwork_link, "https://drive.google.com/cards.pdf");
    strict_1.default.equal(state.bot_step, "ask_required_date");
    // 3. Customer provides required date
    res = (0, bot_engine_1.processBotMessage)(state, "2026-12-20");
    state = res.updated;
    strict_1.default.equal(state.required_date, "2026-12-20");
    strict_1.default.equal(state.bot_step, "ask_delivery_method");
    // 4. Customer chooses Delivery
    res = (0, bot_engine_1.processBotMessage)(state, "Delivery");
    state = res.updated;
    strict_1.default.equal(state.delivery_method, "delivery");
    strict_1.default.equal(state.delivery_fee_lkr, 450);
    strict_1.default.equal(state.bot_step, "ask_delivery_address");
    // 5. Customer provides delivery address
    res = (0, bot_engine_1.processBotMessage)(state, "42 Galle Road, Colombo 03");
    state = res.updated;
    strict_1.default.equal(state.bot_step, "ask_payment_method");
    strict_1.default.equal(state.status, "awaiting_payment");
    strict_1.default.ok(res.botReply?.includes("9,450.00"));
    // 6. Customer selects Bank Transfer
    res = (0, bot_engine_1.processBotMessage)(state, "1");
    state = res.updated;
    strict_1.default.equal(state.status, "order_confirmed");
    strict_1.default.equal(state.bot_step, "completed");
    strict_1.default.ok(res.botReply?.includes("Order confirmed"));
});
(0, node_test_1.default)("Custom quote job routes to responsible team with Quote requested status", () => {
    let state = {
        ...makeBusinessCardOrder(),
        reference: "SW-2026-9901",
        has_custom_items: true,
        responsible_brand: "Softwave Publishing",
        standard_total_lkr: 0,
        items: [
            {
                product_id: "prod_book",
                product_title: "Custom Hardcover Book & Annual Report",
                quantity: 50,
                unit_price_lkr: 0,
                line_total_lkr: 0,
                is_custom_quote: true,
                responsible_brand: "Softwave Publishing",
                artwork_status: "needs_design_support",
            },
        ],
    };
    // Since artwork_status is needs_design_support, bot skips ask_artwork and asks required_date directly
    let res = (0, bot_engine_1.processBotMessage)(state, "Order Reference: SW-2026-9901");
    state = res.updated;
    strict_1.default.equal(state.bot_step, "ask_required_date");
    res = (0, bot_engine_1.processBotMessage)(state, "2026-12-28");
    state = res.updated;
    strict_1.default.equal(state.bot_step, "ask_delivery_method");
    res = (0, bot_engine_1.processBotMessage)(state, "Pickup");
    state = res.updated;
    strict_1.default.equal(state.delivery_method, "pickup");
    strict_1.default.equal(state.delivery_fee_lkr, 0);
    strict_1.default.equal(state.status, "quote_requested");
    strict_1.default.ok(res.botReply?.includes("Quote requested"));
    strict_1.default.ok(res.botReply?.includes("Softwave Publishing"));
});
(0, node_test_1.default)("Staff takeover suppresses automated bot replies", () => {
    const state = {
        ...makeBusinessCardOrder(),
        staff_takeover: true,
        bot_step: "staff_takeover",
        status: "staff_takeover",
    };
    const res = (0, bot_engine_1.processBotMessage)(state, "Can I change to 1000 cards?");
    strict_1.default.equal(res.botReply, null);
    strict_1.default.equal(res.updated.messages.length, 1);
    strict_1.default.equal(res.updated.messages[0].sender, "customer");
});
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiYm90LWVuZ2luZS50ZXN0LmpzIiwic291cmNlUm9vdCI6IiIsInNvdXJjZXMiOlsiLi4vLi4vLi4vdGVzdHMvYm90LWVuZ2luZS50ZXN0LnRzIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiI7Ozs7O0FBQUEsMERBQTRCO0FBQzVCLGdFQUF1QztBQUN2Qyx5RUFJaUQ7QUFFakQsU0FBUyxxQkFBcUI7SUFDNUIsT0FBTztRQUNMLFNBQVMsRUFBRSxjQUFjO1FBQ3pCLEtBQUssRUFBRTtZQUNMO2dCQUNFLFVBQVUsRUFBRSxTQUFTO2dCQUNyQixhQUFhLEVBQUUsd0JBQXdCO2dCQUN2QyxNQUFNLEVBQUUsd0JBQXdCO2dCQUNoQyxRQUFRLEVBQUUsR0FBRztnQkFDYixZQUFZLEVBQUUsR0FBRztnQkFDakIsY0FBYyxFQUFFLEVBQUU7Z0JBQ2xCLGNBQWMsRUFBRSxJQUFJO2dCQUNwQixlQUFlLEVBQUUsS0FBSztnQkFDdEIsaUJBQWlCLEVBQUUsZ0JBQWdCO2dCQUNuQyxPQUFPLEVBQUU7b0JBQ1AsYUFBYSxFQUFFLGNBQWM7b0JBQzdCLE1BQU0sRUFBRSxpQkFBaUI7b0JBQ3pCLElBQUksRUFBRSx3QkFBd0I7aUJBQy9CO2dCQUNELGNBQWMsRUFBRSxhQUFhO2FBQzlCO1NBQ0Y7UUFDRCxrQkFBa0IsRUFBRSxJQUFJO1FBQ3hCLGdCQUFnQixFQUFFLENBQUM7UUFDbkIsZ0JBQWdCLEVBQUUsS0FBSztRQUN2QixpQkFBaUIsRUFBRSxnQkFBZ0I7UUFDbkMsTUFBTSxFQUFFLGtCQUFrQjtRQUMxQixRQUFRLEVBQUUsb0JBQW9CO1FBQzlCLGFBQWEsRUFBRSxPQUFPO1FBQ3RCLGNBQWMsRUFBRSxhQUFhO1FBQzdCLFlBQVksRUFBRSxJQUFJO1FBQ2xCLGFBQWEsRUFBRSxJQUFJO1FBQ25CLGVBQWUsRUFBRSxJQUFJO1FBQ3JCLGdCQUFnQixFQUFFLElBQUk7UUFDdEIsY0FBYyxFQUFFLElBQUk7UUFDcEIsY0FBYyxFQUFFLEtBQUs7UUFDckIsUUFBUSxFQUFFLEVBQUU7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