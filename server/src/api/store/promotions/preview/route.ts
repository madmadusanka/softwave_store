import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import type {
  ComputeActionContext,
  ComputeActionItemLine,
  IPromotionModuleService,
  IProductModuleService,
} from "@medusajs/framework/types"
import { Modules } from "@medusajs/framework/utils"
import { z } from "zod"

const PreviewItemSchema = z.object({
  line_id: z.string().optional(),
  product_id: z.string(),
  variant_id: z.string().optional(),
  quantity: z.number().int().positive(),
  unit_price_lkr: z.number().nonnegative(),
  is_custom_quote: z.boolean().default(false),
})

const PreviewPromotionSchema = z.object({
  items: z.array(PreviewItemSchema).default([]),
  promo_codes: z.array(z.string()).default([]),
  currency_code: z.string().default("lkr"),
})

function toNumber(val: unknown): number {
  if (typeof val === "number") return Number.isFinite(val) ? val : 0
  if (typeof val === "string") {
    const n = Number(val)
    return Number.isFinite(n) ? n : 0
  }
  if (val && typeof val === "object" && "valueOf" in val) {
    const n = Number((val as { valueOf: () => unknown }).valueOf())
    return Number.isFinite(n) ? n : 0
  }
  return 0
}

function roundCurrency(amount: number): number {
  return Math.round(amount * 100) / 100
}

export const POST = async (req: MedusaRequest, res: MedusaResponse) => {
  const parsed = PreviewPromotionSchema.safeParse(req.body)
  if (!parsed.success) {
    return res.status(400).json({
      message: "Invalid promotion preview payload",
      errors: parsed.error.flatten(),
    })
  }

  const { items, promo_codes, currency_code } = parsed.data
  const normalizedCodes = Array.from(
    new Set(
      promo_codes
        .map((c) => c.trim())
        .filter((c) => c.length > 0)
    )
  )

  const standardItems = items.filter(
    (item) => !item.is_custom_quote && item.unit_price_lkr > 0
  )

  const subtotal_lkr = roundCurrency(
    standardItems.reduce(
      (sum, item) => sum + item.unit_price_lkr * item.quantity,
      0
    )
  )

  if (standardItems.length === 0) {
    return res.status(200).json({
      subtotal_lkr: 0,
      discount_total_lkr: 0,
      final_total_lkr: 0,
      applied_promotions: [],
      item_discounts: [],
      rejected_codes: normalizedCodes.map((code) => ({
        code,
        reason:
          "Add at least one standard LKR priced item to apply a promotion code.",
      })),
    })
  }

  const promotionService = req.scope.resolve<IPromotionModuleService>(
    Modules.PROMOTION
  )
  const productService = req.scope.resolve<IProductModuleService>(
    Modules.PRODUCT
  )

  // Enrich items with Medusa product metadata (categories, collection, tags, type)
  // so product/category/collection/tag promotion rules evaluate accurately.
  const uniqueProductIds = Array.from(
    new Set(standardItems.map((i) => i.product_id))
  )
  const products = uniqueProductIds.length
    ? await productService.listProducts(
        { id: uniqueProductIds },
        { relations: ["categories", "tags"] }
      )
    : []
  const productMap = new Map(products.map((p) => [p.id, p]))

  const computeItems: ComputeActionItemLine[] = standardItems.map(
    (item, idx) => {
      const lineId = item.line_id || `item_${idx}`
      const lineTotal = roundCurrency(item.unit_price_lkr * item.quantity)
      const prod = productMap.get(item.product_id)

      return {
        id: lineId,
        quantity: item.quantity,
        subtotal: lineTotal,
        original_total: lineTotal,
        is_discountable: true,
        product: {
          id: item.product_id,
          ...(prod?.collection_id ? { collection_id: prod.collection_id } : {}),
          ...(prod?.type_id ? { type_id: prod.type_id } : {}),
          ...(prod?.categories?.length
            ? { categories: prod.categories.map((c) => ({ id: c.id })) }
            : {}),
          ...(prod?.tags?.length
            ? { tags: prod.tags.map((t) => ({ id: t.id })) }
            : {}),
        },
      }
    }
  )

  const context: ComputeActionContext = {
    currency_code: currency_code.toLowerCase(),
    items: computeItems,
  }

  const actions = await promotionService.computeActions(
    normalizedCodes,
    context
  )

  const itemDiscounts: Array<{
    line_id: string
    code: string
    amount_lkr: number
  }> = []
  const discountByCode = new Map<string, number>()
  const limitExceededCodes = new Set<string>()

  for (const action of actions) {
    if (action.action === "addItemAdjustment") {
      const amount = roundCurrency(toNumber(action.amount))
      if (amount > 0) {
        itemDiscounts.push({
          line_id: action.item_id,
          code: action.code,
          amount_lkr: amount,
        })
        discountByCode.set(
          action.code,
          roundCurrency((discountByCode.get(action.code) || 0) + amount)
        )
      }
    } else if (
      action.action === "campaignBudgetExceeded" ||
      action.action === "promotionLimitExceeded"
    ) {
      limitExceededCodes.add(action.code)
    }
  }

  // Fetch promotion details for all applied + requested codes
  const codesToLookup = Array.from(
    new Set([...normalizedCodes, ...Array.from(discountByCode.keys())])
  )
  const matchedPromotions = codesToLookup.length
    ? await promotionService.listPromotions(
        { code: codesToLookup },
        { relations: ["application_method", "campaign", "campaign.budget"] }
      )
    : []

  const promoByLowerCode = new Map(
    matchedPromotions
      .filter((p) => Boolean(p.code))
      .map((p) => [p.code!.toLowerCase(), p])
  )

  const applied_promotions = Array.from(discountByCode.entries()).map(
    ([code, discount_amount_lkr]) => {
      const promo = promoByLowerCode.get(code.toLowerCase())
      return {
        id: promo?.id || code,
        code: promo?.code || code,
        is_automatic: Boolean(promo?.is_automatic),
        type: promo?.type || "standard",
        application_method_type: promo?.application_method?.type || null,
        value:
          promo?.application_method?.value !== undefined
            ? toNumber(promo.application_method.value)
            : null,
        currency_code: promo?.application_method?.currency_code || "lkr",
        discount_amount_lkr,
      }
    }
  )

  const now = new Date()
  const appliedLowerCodes = new Set(
    applied_promotions.map((p) => p.code.toLowerCase())
  )
  const limitExceededLower = new Set(
    Array.from(limitExceededCodes).map((c) => c.toLowerCase())
  )

  const rejected_codes: Array<{ code: string; reason: string }> = []
  for (const requestedCode of normalizedCodes) {
    const lower = requestedCode.toLowerCase()
    if (appliedLowerCodes.has(lower)) continue

    const promo = promoByLowerCode.get(lower)
    if (!promo) {
      rejected_codes.push({
        code: requestedCode,
        reason: `Promo code "${requestedCode}" was not found.`,
      })
      continue
    }

    if (promo.status !== "active") {
      rejected_codes.push({
        code: requestedCode,
        reason: `Promo code "${promo.code}" is currently inactive.`,
      })
      continue
    }

    if (promo.campaign?.starts_at && new Date(promo.campaign.starts_at) > now) {
      rejected_codes.push({
        code: requestedCode,
        reason: `Promo code "${promo.code}" is not active yet.`,
      })
      continue
    }

    if (promo.campaign?.ends_at && new Date(promo.campaign.ends_at) < now) {
      rejected_codes.push({
        code: requestedCode,
        reason: `Promo code "${promo.code}" has expired.`,
      })
      continue
    }

    if (limitExceededLower.has(lower)) {
      rejected_codes.push({
        code: requestedCode,
        reason: `Promo code "${promo.code}" has reached its usage limit.`,
      })
      continue
    }

    rejected_codes.push({
      code: requestedCode,
      reason: `Promo code "${promo.code}" does not apply to your current cart items.`,
    })
  }

  const rawDiscountTotal = applied_promotions.reduce(
    (sum, p) => sum + p.discount_amount_lkr,
    0
  )
  const discount_total_lkr = roundCurrency(
    Math.min(subtotal_lkr, rawDiscountTotal)
  )
  const final_total_lkr = roundCurrency(
    Math.max(0, subtotal_lkr - discount_total_lkr)
  )

  return res.status(200).json({
    subtotal_lkr,
    discount_total_lkr,
    final_total_lkr,
    applied_promotions,
    item_discounts: itemDiscounts,
    rejected_codes,
  })
}
