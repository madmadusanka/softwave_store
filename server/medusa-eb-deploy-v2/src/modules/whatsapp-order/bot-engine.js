"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.STANDARD_DELIVERY_FEE_LKR = void 0;
exports.formatLkr = formatLkr;
exports.extractOrderReference = extractOrderReference;
exports.formatOrderSummary = formatOrderSummary;
exports.processBotMessage = processBotMessage;
exports.STANDARD_DELIVERY_FEE_LKR = 450;
function formatLkr(amount) {
    return `LKR ${new Intl.NumberFormat("en-LK", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    }).format(amount)}`;
}
function extractOrderReference(text) {
    const match = text.toUpperCase().match(/\bSW-\d{4}-\d{4}\b/);
    return match ? match[0] : null;
}
function formatOrderSummary(order) {
    const lines = order.items.map((item, idx) => {
        const opts = item.options
            ? Object.entries(item.options)
                .filter(([, v]) => Boolean(v))
                .map(([k, v]) => `${k}: ${v}`)
                .join(", ")
            : "";
        const artworkLabel = item.artwork_status === "has_artwork"
            ? "Artwork: Customer will provide"
            : "Artwork: Design support requested";
        const priceLabel = item.is_custom_quote
            ? "Quote required"
            : formatLkr(item.line_total_lkr);
        const parts = [
            `${idx + 1}. *${item.product_title}* × ${item.quantity}`,
            opts ? `   Options: ${opts}` : null,
            item.personalisation_text
                ? `   Personalisation: "${item.personalisation_text}"`
                : null,
            `   ${artworkLabel}`,
            `   Price: ${priceLabel}`,
        ].filter(Boolean);
        return parts.join("\n");
    });
    const totalLine = order.has_custom_items
        ? `Standard items subtotal: ${formatLkr(order.standard_total_lkr)} (+ Custom items: Quote required)`
        : `Standard items subtotal: ${formatLkr(order.standard_total_lkr)}`;
    return [
        `Order Reference: *${order.reference}*`,
        `Responsible Team: ${order.responsible_brand}`,
        "",
        ...lines,
        "",
        totalLine,
    ].join("\n");
}
function needsArtworkInput(order) {
    if (order.artwork_link)
        return false;
    return order.items.some((i) => i.artwork_status === "has_artwork");
}
function nextMissingPrompt(order) {
    if (needsArtworkInput(order)) {
        return {
            step: "ask_artwork",
            status: "awaiting_details",
            reply: "Please share your print-ready artwork link or file name (e.g. Google Drive/Dropbox link or PDF/AI filename), or reply \"design support\" if you'd like our team to prepare it.",
        };
    }
    if (!order.required_date) {
        return {
            step: "ask_required_date",
            status: "awaiting_details",
            reply: "When do you need this order ready by? (e.g. 2026-12-20 or \"Next Friday\")",
        };
    }
    if (!order.delivery_method) {
        return {
            step: "ask_delivery_method",
            status: "awaiting_details",
            reply: "Would you prefer *Delivery* (LKR 450.00) or *Pickup* from Softwave (107D, Havelock Road, Colombo 05 — Free)? Reply with Delivery or Pickup.",
        };
    }
    if (order.delivery_method === "delivery" && !order.delivery_address) {
        return {
            step: "ask_delivery_address",
            status: "awaiting_details",
            reply: "Please share your full delivery address (including city and contact number).",
        };
    }
    // All missing details collected!
    if (order.has_custom_items) {
        const finalStandard = order.standard_total_lkr + order.delivery_fee_lkr;
        return {
            step: "completed",
            status: "quote_requested",
            reply: [
                `Thank you! We have received all details for *${order.reference}*.`,
                `Because your order includes custom/design-quote items, it has been routed to our *${order.responsible_brand}* team for pricing and artwork review.`,
                order.standard_total_lkr > 0
                    ? `Standard items + delivery so far: ${formatLkr(finalStandard)} (custom items will be quoted shortly).`
                    : null,
                "",
                `Status: *Quote requested*`,
                `Reference: *${order.reference}*`,
            ]
                .filter(Boolean)
                .join("\n"),
        };
    }
    if (!order.payment_method) {
        const grandTotal = order.standard_total_lkr + order.delivery_fee_lkr;
        return {
            step: "ask_payment_method",
            status: "awaiting_payment",
            reply: [
                `Great! Here is your final total for *${order.reference}*:`,
                `• Items: ${formatLkr(order.standard_total_lkr)}`,
                `• ${order.delivery_method === "pickup" ? "Showroom Pickup" : "Delivery"}: ${formatLkr(order.delivery_fee_lkr)}`,
                `• *Final Amount: ${formatLkr(grandTotal)}*`,
                "",
                "Please choose your preferred payment method:",
                "1. *Bank Transfer* (Commercial Bank / Sampath Bank)",
                "2. *Cash on Delivery / Pickup*",
                "3. *Card Payment Link*",
            ].join("\n"),
        };
    }
    const grandTotal = order.standard_total_lkr + order.delivery_fee_lkr;
    return {
        step: "completed",
        status: "order_confirmed",
        reply: [
            `Your order *${order.reference}* is *Order confirmed*!`,
            `Final Amount: *${formatLkr(grandTotal)}*`,
            `Payment Method: ${order.payment_method}`,
            `Required Date: ${order.required_date}`,
            `Fulfillment: ${order.delivery_method === "pickup"
                ? "Showroom Pickup"
                : `Delivery to ${order.delivery_address}`}`,
            "",
            "Our team will notify you here as soon as production begins.",
        ].join("\n"),
    };
}
function processBotMessage(current, incomingText, senderName) {
    const text = incomingText.trim();
    const now = new Date().toISOString();
    const customerMsg = {
        id: `msg_${Date.now()}_c`,
        sender: "customer",
        text,
        timestamp: now,
        sender_name: senderName || current.customer_name || "Customer",
    };
    const state = {
        ...current,
        messages: [...(current.messages || []), customerMsg],
    };
    if (state.staff_takeover || state.bot_step === "staff_takeover") {
        return { updated: state, botReply: null };
    }
    let reply = "";
    if (state.bot_step === "awaiting_reference") {
        const summary = formatOrderSummary(state);
        const next = nextMissingPrompt(state);
        state.bot_step = next.step;
        state.status = next.status;
        reply = [
            `Hi${state.customer_name ? ` ${state.customer_name}` : ""}! Welcome to Softwave.`,
            "I've retrieved your saved cart — no need to reselect products or retype quantities:",
            "",
            summary,
            "",
            next.reply,
        ].join("\n");
    }
    else if (state.bot_step === "ask_artwork") {
        if (/design\s*support/i.test(text)) {
            state.artwork_link = "Requested Softwave Design Support";
            state.has_custom_items = true;
        }
        else {
            state.artwork_link = text;
        }
        const next = nextMissingPrompt(state);
        state.bot_step = next.step;
        state.status = next.status;
        reply = next.reply;
    }
    else if (state.bot_step === "ask_required_date") {
        state.required_date = text;
        const next = nextMissingPrompt(state);
        state.bot_step = next.step;
        state.status = next.status;
        reply = next.reply;
    }
    else if (state.bot_step === "ask_delivery_method") {
        if (/pickup|pick\s*up|collect|showroom/i.test(text)) {
            state.delivery_method = "pickup";
            state.delivery_fee_lkr = 0;
            const next = nextMissingPrompt(state);
            state.bot_step = next.step;
            state.status = next.status;
            reply = next.reply;
        }
        else if (/deliver|courier|ship/i.test(text)) {
            state.delivery_method = "delivery";
            state.delivery_fee_lkr = exports.STANDARD_DELIVERY_FEE_LKR;
            const next = nextMissingPrompt(state);
            state.bot_step = next.step;
            state.status = next.status;
            reply = next.reply;
        }
        else {
            reply =
                'Please reply with *"Delivery"* (LKR 450.00) or *"Pickup"* (Free at Softwave Colombo showroom).';
        }
    }
    else if (state.bot_step === "ask_delivery_address") {
        state.delivery_address = text;
        const next = nextMissingPrompt(state);
        state.bot_step = next.step;
        state.status = next.status;
        reply = next.reply;
    }
    else if (state.bot_step === "ask_payment_method") {
        if (/1|bank|transfer/i.test(text)) {
            state.payment_method =
                "Bank Transfer (Commercial Bank Acc: 1000456789 — Softwave Pvt Ltd)";
        }
        else if (/2|cash|cod|pickup/i.test(text)) {
            state.payment_method = "Cash on Delivery / Pickup";
        }
        else if (/3|card|link|pay/i.test(text)) {
            state.payment_method = "Card Payment Link (sent by Softwave team)";
        }
        else {
            reply =
                "Please reply with *1* (Bank Transfer), *2* (Cash on Delivery / Pickup), or *3* (Card Payment Link).";
            const botMsg = {
                id: `msg_${Date.now()}_b`,
                sender: "bot",
                text: reply,
                timestamp: new Date().toISOString(),
                sender_name: "Softwave Bot",
            };
            state.messages.push(botMsg);
            return { updated: state, botReply: reply };
        }
        const next = nextMissingPrompt(state);
        state.bot_step = next.step;
        state.status = next.status;
        reply = next.reply;
    }
    else {
        // Already completed
        reply = `Your order *${state.reference}* is currently *${state.status === "quote_requested" ? "Quote requested" : "Order confirmed"}*. Reply "agent" if you'd like to speak with a Softwave team member.`;
        if (/agent|staff|human|help/i.test(text)) {
            state.staff_takeover = true;
            state.bot_step = "staff_takeover";
            state.status = "staff_takeover";
            reply = `Got it — I've handed *${state.reference}* over to our ${state.responsible_brand} team. A staff member will reply here shortly.`;
        }
    }
    const botMsg = {
        id: `msg_${Date.now()}_b`,
        sender: "bot",
        text: reply,
        timestamp: new Date().toISOString(),
        sender_name: "Softwave Bot",
    };
    state.messages.push(botMsg);
    return { updated: state, botReply: reply };
}
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiYm90LWVuZ2luZS5qcyIsInNvdXJjZVJvb3QiOiIiLCJzb3VyY2VzIjpbIi4uLy4uLy4uLy4uLy4uL3NyYy9tb2R1bGVzL3doYXRzYXBwLW9yZGVyL2JvdC1lbmdpbmUudHMiXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6Ijs7O0FBbUVBLDhCQUtDO0FBRUQsc0RBR0M7QUFFRCxnREF5Q0M7QUEwR0QsOENBbUlDO0FBcFNZLFFBQUEseUJBQXlCLEdBQUcsR0FBRyxDQUFBO0FBRTVDLFNBQWdCLFNBQVMsQ0FBQyxNQUFjO0lBQ3RDLE9BQU8sT0FBTyxJQUFJLElBQUksQ0FBQyxZQUFZLENBQUMsT0FBTyxFQUFFO1FBQzNDLHFCQUFxQixFQUFFLENBQUM7UUFDeEIscUJBQXFCLEVBQUUsQ0FBQztLQUN6QixDQUFDLENBQUMsTUFBTSxDQUFDLE1BQU0sQ0FBQyxFQUFFLENBQUE7QUFDckIsQ0FBQztBQUVELFNBQWdCLHFCQUFxQixDQUFDLElBQVk7SUFDaEQsTUFBTSxLQUFLLEdBQUcsSUFBSSxDQUFDLFdBQVcsRUFBRSxDQUFDLEtBQUssQ0FBQyxvQkFBb0IsQ0FBQyxDQUFBO0lBQzVELE9BQU8sS0FBSyxDQUFDLENBQUMsQ0FBQyxLQUFLLENBQUMsQ0FBQyxDQUFDLENBQUMsQ0FBQyxDQUFDLElBQUksQ0FBQTtBQUNoQyxDQUFDO0FBRUQsU0FBZ0Isa0JBQWtCLENBQUMsS0FBaUI7SUFDbEQsTUFBTSxLQUFLLEdBQUcsS0FBSyxDQUFDLEtBQUssQ0FBQyxHQUFHLENBQUMsQ0FBQyxJQUFJLEVBQUUsR0FBRyxFQUFFLEVBQUU7UUFDMUMsTUFBTSxJQUFJLEdBQUcsSUFBSSxDQUFDLE9BQU87WUFDdkIsQ0FBQyxDQUFDLE1BQU0sQ0FBQyxPQUFPLENBQUMsSUFBSSxDQUFDLE9BQU8sQ0FBQztpQkFDekIsTUFBTSxDQUFDLENBQUMsQ0FBQyxFQUFFLENBQUMsQ0FBQyxFQUFFLEVBQUUsQ0FBQyxPQUFPLENBQUMsQ0FBQyxDQUFDLENBQUM7aUJBQzdCLEdBQUcsQ0FBQyxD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