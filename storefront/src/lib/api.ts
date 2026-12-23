const BASE_URL =
  process.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL || "http://localhost:9000"
const PUBLISHABLE_KEY =
  process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY || ""

function storeHeaders(): HeadersInit {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  }
  if (PUBLISHABLE_KEY) {
    headers["x-publishable-api-key"] = PUBLISHABLE_KEY
  }
  return headers
}

export interface ProductImage {
  id: string
  url: string
}

export interface ProductOptionValue {
  id: string
  value: string
  option_id?: string
}

export interface ProductOption {
  id: string
  title: string
  values?: ProductOptionValue[]
}

export interface VariantPrice {
  currency_code: string
  amount: number
}

export interface ProductVariant {
  id: string
  title: string
  sku?: string
  options?: Array<{ id: string; value: string; option?: { title: string } }>
  calculated_price?: {
    calculated_amount?: number
    currency_code?: string
  }
  prices?: VariantPrice[]
}

export interface StoreCategory {
  id: string
  name: string
  handle: string
  description?: string
}

export type BudgetLevel = "economy" | "balanced" | "flexible"
export type ExpertiseLevel = "beginner" | "intermediate" | "pro"
export type QualityLevel = "standard" | "premium" | "luxury"
export type UserModePreset =
  | "quick_affordable"
  | "business_standard"
  | "print_pro"
  | "custom"

export interface UserModeProfile {
  budget: BudgetLevel
  expertise: ExpertiseLevel
  quality: QualityLevel
  preset: UserModePreset
  enabled: boolean
}

export interface PropertyRule {
  min_expertise?: ExpertiseLevel
  min_budget?: BudgetLevel
  min_quality?: QualityLevel
}

export interface ProductUserModeRules {
  properties?: Record<string, PropertyRule>
  option_values?: Record<string, PropertyRule>
}

export interface ProductMetadata {
  min_quantity?: number
  quantity_tiers?: number[]
  is_custom_quote?: boolean
  responsible_brand?: string
  available?: boolean
  sizes?: string[]
  materials?: string[]
  colours?: string[]
  allow_personalisation?: boolean
  user_mode_rules?: ProductUserModeRules
}

export interface Product {
  id: string
  title: string
  subtitle?: string
  description?: string
  handle: string
  thumbnail?: string
  images?: ProductImage[]
  options?: ProductOption[]
  variants?: ProductVariant[]
  categories?: StoreCategory[]
  metadata?: ProductMetadata | null
}

export interface WhatsAppOrderItemPayload {
  product_id: string
  product_title: string
  handle?: string
  variant_id?: string
  variant_title?: string
  quantity: number
  min_quantity?: number
  unit_price_lkr: number
  line_total_lkr: number
  is_custom_quote: boolean
  responsible_brand?: string
  options?: Record<string, string>
  personalisation_text?: string
  artwork_status: "has_artwork" | "needs_design_support"
  artwork_notes?: string
}

export interface WhatsAppOrderRecord {
  id: string
  reference: string
  items: WhatsAppOrderItemPayload[]
  standard_total_lkr: number
  delivery_fee_lkr: number
  has_custom_items: boolean
  responsible_brand: string
  status: string
  bot_step: string
  customer_name: string | null
  customer_phone: string | null
  artwork_link: string | null
  required_date: string | null
  delivery_method: string | null
  delivery_address: string | null
  payment_method: string | null
  staff_takeover: boolean
  messages: Array<{
    id: string
    sender: "customer" | "bot" | "staff"
    text: string
    timestamp: string
    sender_name?: string
  }>
  prefilled_message: string
  whatsapp_link: string
}

export function formatLkr(amount: number): string {
  return `LKR ${new Intl.NumberFormat("en-LK", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount)}`
}

export function getVariantPriceLkr(variant?: ProductVariant): number {
  if (!variant) return 0
  if (typeof variant.calculated_price?.calculated_amount === "number") {
    return variant.calculated_price.calculated_amount
  }
  const lkr = variant.prices?.find(
    (p) => p.currency_code?.toLowerCase() === "lkr"
  )
  return lkr?.amount ?? variant.prices?.[0]?.amount ?? 0
}

export function getMinQuantity(product: Product): number {
  const m = Number(product.metadata?.min_quantity)
  return !Number.isNaN(m) && m > 0 ? m : 1
}

export function isCustomQuoteProduct(product: Product): boolean {
  return Boolean(product.metadata?.is_custom_quote)
}

export function firstImage(product: Product): string | undefined {
  return product.thumbnail || product.images?.[0]?.url
}

export async function fetchProducts(): Promise<{ products: Product[] }> {
  const res = await fetch(
    `${BASE_URL}/store/products?limit=100&fields=*categories,*variants,*variants.prices,*options,*options.values,*images,+metadata`,
    { headers: storeHeaders(), cache: "no-store" }
  )
  if (!res.ok) throw new Error(`Failed to load products (${res.status})`)
  return res.json()
}

export async function fetchProductByHandleOrId(
  idOrHandle: string
): Promise<Product | null> {
  const { products } = await fetchProducts()
  return (
    products.find((p) => p.id === idOrHandle || p.handle === idOrHandle) || null
  )
}

export async function fetchCategories(): Promise<{
  product_categories: StoreCategory[]
}> {
  const res = await fetch(`${BASE_URL}/store/product-categories?limit=50`, {
    headers: storeHeaders(),
    cache: "no-store",
  })
  if (!res.ok) throw new Error(`Failed to load categories (${res.status})`)
  return res.json()
}

export async function createWhatsAppOrder(payload: {
  items: WhatsAppOrderItemPayload[]
  customer_name?: string
  customer_phone?: string
}): Promise<{ order: WhatsAppOrderRecord }> {
  const res = await fetch(`${BASE_URL}/store/whatsapp-orders`, {
    method: "POST",
    headers: storeHeaders(),
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.message || `Failed to create WhatsApp order (${res.status})`)
  }
  return res.json()
}

export async function fetchWhatsAppOrder(
  reference: string
): Promise<{ order: WhatsAppOrderRecord }> {
  const res = await fetch(
    `${BASE_URL}/store/whatsapp-orders/${encodeURIComponent(reference)}`,
    { headers: storeHeaders(), cache: "no-store" }
  )
  if (!res.ok) throw new Error(`Order ${reference} not found`)
  return res.json()
}

export async function sendBotMessage(payload: {
  reference?: string
  text: string
  customer_name?: string
  customer_phone?: string
}): Promise<{ order: WhatsAppOrderRecord; reply: string | null }> {
  const res = await fetch(`${BASE_URL}/whatsapp-webhook`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.message || `Bot error (${res.status})`)
  }
  return res.json()
}

export interface ActivePromotion {
  id: string
  code: string
  is_automatic: boolean
  type: string
  application_method_type: "percentage" | "fixed" | null
  value: number | null
  currency_code: string
  target_type: string | null
  campaign_name: string | null
  ends_at: string | null
}

export interface AppliedPromotion {
  id: string
  code: string
  is_automatic: boolean
  type: string
  application_method_type: "percentage" | "fixed" | null
  value: number | null
  currency_code: string
  discount_amount_lkr: number
}

export interface PromotionPreviewResponse {
  subtotal_lkr: number
  discount_total_lkr: number
  final_total_lkr: number
  applied_promotions: AppliedPromotion[]
  item_discounts: Array<{
    line_id: string
    code: string
    amount_lkr: number
  }>
  rejected_codes: Array<{
    code: string
    reason: string
  }>
}

export async function fetchActivePromotions(): Promise<{
  promotions: ActivePromotion[]
}> {
  const res = await fetch(`${BASE_URL}/store/promotions/active`, {
    headers: storeHeaders(),
    cache: "no-store",
  })
  if (!res.ok) {
    return { promotions: [] }
  }
  return res.json()
}

export async function previewPromotions(payload: {
  items: Array<{
    line_id: string
    product_id: string
    variant_id?: string
    quantity: number
    unit_price_lkr: number
    is_custom_quote: boolean
  }>
  promo_codes: string[]
}): Promise<PromotionPreviewResponse> {
  const res = await fetch(`${BASE_URL}/store/promotions/preview`, {
    method: "POST",
    headers: storeHeaders(),
    body: JSON.stringify({
      items: payload.items,
      promo_codes: payload.promo_codes,
      currency_code: "lkr",
    }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.message || `Failed to validate promotion (${res.status})`)
  }
  return res.json()
}
