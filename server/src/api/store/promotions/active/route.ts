import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import type { IPromotionModuleService } from "@medusajs/framework/types"
import { Modules } from "@medusajs/framework/utils"

function toNumber(val: unknown): number | null {
  if (val === null || val === undefined) return null
  if (typeof val === "number") return Number.isFinite(val) ? val : null
  if (typeof val === "string") {
    const n = Number(val)
    return Number.isFinite(n) ? n : null
  }
  if (typeof val === "object" && "valueOf" in val) {
    const n = Number((val as { valueOf: () => unknown }).valueOf())
    return Number.isFinite(n) ? n : null
  }
  return null
}

export const GET = async (req: MedusaRequest, res: MedusaResponse) => {
  const promotionService = req.scope.resolve<IPromotionModuleService>(
    Modules.PROMOTION
  )

  const promotions = await promotionService.listPromotions(
    { status: ["active"] },
    { relations: ["application_method", "campaign", "campaign.budget"] }
  )

  const now = new Date()

  const active = promotions
    .filter((promo) => {
      if (promo.campaign?.starts_at && new Date(promo.campaign.starts_at) > now) {
        return false
      }
      if (promo.campaign?.ends_at && new Date(promo.campaign.ends_at) < now) {
        return false
      }
      const budget = promo.campaign?.budget
      if (budget && budget.limit !== null && budget.limit !== undefined) {
        const limit = toNumber(budget.limit)
        const used = toNumber(budget.used) ?? 0
        if (limit !== null && used >= limit) {
          return false
        }
      }
      return true
    })
    .map((promo) => ({
      id: promo.id,
      code: promo.code || "",
      is_automatic: Boolean(promo.is_automatic),
      type: promo.type || "standard",
      application_method_type: promo.application_method?.type || null,
      value: toNumber(promo.application_method?.value),
      currency_code: promo.application_method?.currency_code || "lkr",
      target_type: promo.application_method?.target_type || null,
      campaign_name: promo.campaign?.name || null,
      ends_at: promo.campaign?.ends_at || null,
    }))

  return res.status(200).json({ promotions: active })
}
