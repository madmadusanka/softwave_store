import test from "node:test"
import assert from "node:assert/strict"
import {
  extractOrderReference,
  processBotMessage,
  type OrderState,
} from "../src/modules/whatsapp-order/bot-engine"

function makeBusinessCardOrder(): OrderState {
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
  }
}

test("extractOrderReference parses SW-YYYY-NNNN from prefilled WhatsApp message", () => {
  const ref = extractOrderReference(
    "Hi Softwave! I'd like to continue my order.\nOrder Reference: SW-2026-4821"
  )
  assert.equal(ref, "SW-2026-4821")
})

test("Acceptance example: 500 double-sided matte-laminated business cards -> Order confirmed", () => {
  let state = makeBusinessCardOrder()

  // 1. Customer sends prefilled message
  let res = processBotMessage(
    state,
    "Hi Softwave! Order Reference: SW-2026-4821"
  )
  state = res.updated
  assert.ok(res.botReply?.includes("Premium Business Cards"))
  assert.ok(res.botReply?.includes("500"))
  assert.ok(res.botReply?.includes("Double-sided"))
  assert.ok(res.botReply?.includes("Matte-laminated"))
  assert.ok(res.botReply?.includes("9,000.00"))
  assert.equal(state.bot_step, "ask_artwork")

  // 2. Customer provides artwork link
  res = processBotMessage(state, "https://drive.google.com/cards.pdf")
  state = res.updated
  assert.equal(state.artwork_link, "https://drive.google.com/cards.pdf")
  assert.equal(state.bot_step, "ask_required_date")

  // 3. Customer provides required date
  res = processBotMessage(state, "2026-12-20")
  state = res.updated
  assert.equal(state.required_date, "2026-12-20")
  assert.equal(state.bot_step, "ask_delivery_method")

  // 4. Customer chooses Delivery
  res = processBotMessage(state, "Delivery")
  state = res.updated
  assert.equal(state.delivery_method, "delivery")
  assert.equal(state.delivery_fee_lkr, 450)
  assert.equal(state.bot_step, "ask_delivery_address")

  // 5. Customer provides delivery address
  res = processBotMessage(state, "42 Galle Road, Colombo 03")
  state = res.updated
  assert.equal(state.bot_step, "ask_payment_method")
  assert.equal(state.status, "awaiting_payment")
  assert.ok(res.botReply?.includes("9,450.00"))

  // 6. Customer selects Bank Transfer
  res = processBotMessage(state, "1")
  state = res.updated
  assert.equal(state.status, "order_confirmed")
  assert.equal(state.bot_step, "completed")
  assert.ok(res.botReply?.includes("Order confirmed"))
})

test("Custom quote job routes to responsible team with Quote requested status", () => {
  let state: OrderState = {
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
  }

  // Since artwork_status is needs_design_support, bot skips ask_artwork and asks required_date directly
  let res = processBotMessage(state, "Order Reference: SW-2026-9901")
  state = res.updated
  assert.equal(state.bot_step, "ask_required_date")

  res = processBotMessage(state, "2026-12-28")
  state = res.updated
  assert.equal(state.bot_step, "ask_delivery_method")

  res = processBotMessage(state, "Pickup")
  state = res.updated
  assert.equal(state.delivery_method, "pickup")
  assert.equal(state.delivery_fee_lkr, 0)
  assert.equal(state.status, "quote_requested")
  assert.ok(res.botReply?.includes("Quote requested"))
  assert.ok(res.botReply?.includes("Softwave Publishing"))
})

test("Staff takeover suppresses automated bot replies", () => {
  const state: OrderState = {
    ...makeBusinessCardOrder(),
    staff_takeover: true,
    bot_step: "staff_takeover",
    status: "staff_takeover",
  }

  const res = processBotMessage(state, "Can I change to 1000 cards?")
  assert.equal(res.botReply, null)
  assert.equal(res.updated.messages.length, 1)
  assert.equal(res.updated.messages[0].sender, "customer")
})
