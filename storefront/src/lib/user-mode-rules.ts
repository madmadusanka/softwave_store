import type {
  BudgetLevel,
  ExpertiseLevel,
  Product,
  PropertyRule,
  QualityLevel,
  UserModePreset,
  UserModeProfile,
} from "./api"

export const BUDGET_RANK: Record<BudgetLevel, number> = {
  economy: 1,
  balanced: 2,
  flexible: 3,
}

export const EXPERTISE_RANK: Record<ExpertiseLevel, number> = {
  beginner: 1,
  intermediate: 2,
  pro: 3,
}

export const QUALITY_RANK: Record<QualityLevel, number> = {
  standard: 1,
  premium: 2,
  luxury: 3,
}

export const BUDGET_LABELS: Record<BudgetLevel, { label: string; hint: string }> = {
  economy: {
    label: "Economy",
    hint: "Cost-focused options, essential finishes & standard LKR pricing",
  },
  balanced: {
    label: "Balanced",
    hint: "Best value mix of quality finishes and practical pricing",
  },
  flexible: {
    label: "Flexible",
    hint: "All options unlocked, including premium stocks & bespoke custom quotes",
  },
}

export const EXPERTISE_LABELS: Record<
  ExpertiseLevel,
  { label: string; hint: string }
> = {
  beginner: {
    label: "Beginner",
    hint: "Guided view: auto-fills technical print specs & defaults to design support",
  },
  intermediate: {
    label: "Intermediate",
    hint: "Standard configurator with size, material, colour & custom quantities",
  },
  pro: {
    label: "Print Pro",
    hint: "Full technical control: spot colours, custom dielines & advanced specs",
  },
}

export const QUALITY_LABELS: Record<QualityLevel, { label: string; hint: string }> = {
  standard: {
    label: "Standard",
    hint: "Reliable everyday print stocks & clean uncoated finishes",
  },
  premium: {
    label: "Premium",
    hint: "Protective matte/gloss lamination & heavier branded stocks",
  },
  luxury: {
    label: "Luxury",
    hint: "Executive finishes: gold foil, Spot UV, casebound & bespoke packaging",
  },
}

export interface PresetDefinition {
  id: Exclude<UserModePreset, "custom">
  label: string
  tagline: string
  budget: BudgetLevel
  expertise: ExpertiseLevel
  quality: QualityLevel
}

export const USER_MODE_PRESETS: PresetDefinition[] = [
  {
    id: "quick_affordable",
    label: "Quick & Affordable",
    tagline: "Guided setup with budget-friendly options",
    budget: "economy",
    expertise: "beginner",
    quality: "standard",
  },
  {
    id: "business_standard",
    label: "Business Standard",
    tagline: "Balanced finishes & standard controls",
    budget: "balanced",
    expertise: "intermediate",
    quality: "premium",
  },
  {
    id: "print_pro",
    label: "Print Pro",
    tagline: "All stocks, dielines & luxury finishes unlocked",
    budget: "flexible",
    expertise: "pro",
    quality: "luxury",
  },
]

export const DEFAULT_USER_MODE: UserModeProfile = {
  budget: "balanced",
  expertise: "intermediate",
  quality: "premium",
  preset: "business_standard",
  enabled: true,
}

export function detectPreset(
  budget: BudgetLevel,
  expertise: ExpertiseLevel,
  quality: QualityLevel
): UserModePreset {
  const match = USER_MODE_PRESETS.find(
    (p) =>
      p.budget === budget && p.expertise === expertise && p.quality === quality
  )
  return match ? match.id : "custom"
}

export function formatUserModeSummary(mode: UserModeProfile): string {
  if (!mode.enabled) return "All Options"
  const preset = USER_MODE_PRESETS.find((p) => p.id === mode.preset)
  if (preset) return preset.label
  return `${BUDGET_LABELS[mode.budget].label} · ${EXPERTISE_LABELS[mode.expertise].label} · ${QUALITY_LABELS[mode.quality].label}`
}

export type ConfiguratorPropertyKey =
  | "size"
  | "material"
  | "colour"
  | "custom_quantity"
  | "personalisation"
  | "artwork_notes"

const DEFAULT_PROPERTY_RULES: Record<ConfiguratorPropertyKey, PropertyRule> = {
  size: { min_expertise: "intermediate" },
  material: { min_expertise: "intermediate" },
  colour: { min_expertise: "intermediate" },
  custom_quantity: { min_expertise: "intermediate" },
  personalisation: { min_expertise: "beginner" },
  artwork_notes: { min_expertise: "beginner" },
}

const BEGINNER_GLOSSARY: Array<{ pattern: RegExp; tip: string }> = [
  {
    pattern: /matte[- ]?laminat/i,
    tip: "Smooth, non-glare protective coating — resists fingerprints and feels modern.",
  },
  {
    pattern: /gloss[- ]?laminat/i,
    tip: "Shiny protective coating that makes bright colours and photos pop.",
  },
  {
    pattern: /uncoated/i,
    tip: "Natural paper feel without coating — easy to write on and budget-friendly.",
  },
  {
    pattern: /double[- ]?sided/i,
    tip: "Printed on both front and back for extra room for details or branding.",
  },
  {
    pattern: /single[- ]?sided/i,
    tip: "Printed on the front only — the most affordable choice.",
  },
  {
    pattern: /gold foil|foil/i,
    tip: "Metallic foil stamping for an executive, high-impact finish.",
  },
  {
    pattern: /spot uv/i,
    tip: "Raised glossy highlights applied selectively over logos or text.",
  },
  {
    pattern: /hardcover|casebound/i,
    tip: "Rigid book cover built for durability and prestige editions.",
  },
  {
    pattern: /perfect bound/i,
    tip: "Flat-spine glued paperback binding — clean and cost-effective.",
  },
  {
    pattern: /conqueror|400gsm|textured/i,
    tip: "Heavier, tactile premium stock for a standout corporate impression.",
  },
  {
    pattern: /cmyk/i,
    tip: "Standard 4-colour printing used for full-colour photos and logos.",
  },
  {
    pattern: /spot/i,
    tip: "Custom-mixed brand inks (Pantone) for exact corporate colour matching.",
  },
]

export function getBeginnerTooltip(value: string): string | undefined {
  const found = BEGINNER_GLOSSARY.find((entry) => entry.pattern.test(value))
  return found?.tip
}

function inferOptionRule(groupTitle: string, value: string): PropertyRule {
  const combined = `${groupTitle} ${value}`.toLowerCase()

  if (
    /custom dieline|custom size|2-colour spot|spot colour|pantone/.test(combined)
  ) {
    return {
      min_expertise: "pro",
      min_budget: "flexible",
      min_quality: "luxury",
    }
  }

  if (/foil|spot uv|hardcover|casebound|emboss|deboss/.test(combined)) {
    return {
      min_budget: "flexible",
      min_quality: "luxury",
    }
  }

  if (
    /120gsm|conqueror|400gsm|textured|e-flute|corrugated|100cm/.test(combined)
  ) {
    return {
      min_budget: "balanced",
      min_quality: "premium",
    }
  }

  if (
    /matte[- ]?laminat|gloss[- ]?laminat|matte art|170gsm|double[- ]?sided/.test(
      combined
    )
  ) {
    return {
      min_budget: "balanced",
      min_quality: "premium",
    }
  }

  return {
    min_budget: "economy",
    min_expertise: "beginner",
    min_quality: "standard",
  }
}

export interface EvaluatedOptionValue {
  value: string
  enabled: boolean
  recommended: boolean
  reason?: string
  tooltip?: string
  rule: PropertyRule
}

export interface EvaluatedOptionGroup {
  title: string
  values: EvaluatedOptionValue[]
  recommendedValue: string
  fallbackApplied: boolean
}

export interface EvaluatedPropertyState {
  key: ConfiguratorPropertyKey
  visible: boolean
  collapsed: boolean
  reason?: string
}

export interface ProductModeEvaluation {
  modeActive: boolean
  properties: Record<ConfiguratorPropertyKey, EvaluatedPropertyState>
  variantOptions: Record<string, EvaluatedOptionGroup>
  sizes: EvaluatedOptionGroup | null
  materials: EvaluatedOptionGroup | null
  colours: EvaluatedOptionGroup | null
  allowedQuantityTiers: number[]
  defaultArtworkStatus: "has_artwork" | "needs_design_support"
  showBeginnerHints: boolean
  restrictedCount: number
  collapsedAdvancedCount: number
}

function checkRule(
  rule: PropertyRule,
  mode: UserModeProfile
): { allowed: boolean; reasons: string[] } {
  const reasons: string[] = []
  if (
    rule.min_budget &&
    BUDGET_RANK[mode.budget] < BUDGET_RANK[rule.min_budget]
  ) {
    reasons.push(`${BUDGET_LABELS[rule.min_budget].label} budget`)
  }
  if (
    rule.min_expertise &&
    EXPERTISE_RANK[mode.expertise] < EXPERTISE_RANK[rule.min_expertise]
  ) {
    reasons.push(`${EXPERTISE_LABELS[rule.min_expertise].label} expertise`)
  }
  if (
    rule.min_quality &&
    QUALITY_RANK[mode.quality] < QUALITY_RANK[rule.min_quality]
  ) {
    reasons.push(`${QUALITY_LABELS[rule.min_quality].label} quality`)
  }
  return { allowed: reasons.length === 0, reasons }
}

function resolveOptionGroup(
  title: string,
  rawValues: string[],
  mode: UserModeProfile,
  overrides: Record<string, PropertyRule> | undefined,
  forceShowAll: boolean,
  preservedValue?: string
): EvaluatedOptionGroup {
  const showHints = mode.enabled && mode.expertise === "beginner"
  const evaluated: EvaluatedOptionValue[] = rawValues.map((value) => {
    const overrideRule =
      overrides?.[`${title}:${value}`] || overrides?.[value]
    const rule = overrideRule || inferOptionRule(title, value)
    const check = checkRule(rule, mode)

    const isPreserved = preservedValue === value
    const enabled = !mode.enabled || forceShowAll || check.allowed || isPreserved
    const recommended = mode.enabled && check.allowed

    return {
      value,
      enabled,
      recommended,
      reason:
        !check.allowed && mode.enabled
          ? `Requires ${check.reasons.join(" + ")}`
          : undefined,
      tooltip: showHints ? getBeginnerTooltip(value) : undefined,
      rule,
    }
  })

  let fallbackApplied = false
  if (evaluated.length > 0 && !evaluated.some((v) => v.enabled)) {
    // Guarantee at least one selectable option (prefer lowest total rank requirement)
    let bestIdx = 0
    let bestScore = Infinity
    evaluated.forEach((item, idx) => {
      const score =
        BUDGET_RANK[item.rule.min_budget || "economy"] +
        EXPERTISE_RANK[item.rule.min_expertise || "beginner"] +
        QUALITY_RANK[item.rule.min_quality || "standard"]
      if (score < bestScore) {
        bestScore = score
        bestIdx = idx
      }
    })
    evaluated[bestIdx] = {
      ...evaluated[bestIdx],
      enabled: true,
      recommended: true,
      reason: "Closest available option for your mode",
    }
    fallbackApplied = true
  }

  // Pick best recommended value (prefer highest quality that fits the user's mode)
  const enabledItems = evaluated.filter((v) => v.enabled)
  let recommendedValue = enabledItems[0]?.value || rawValues[0] || ""
  if (mode.enabled && enabledItems.length > 1) {
    const sorted = [...enabledItems].sort((a, b) => {
      const qa = QUALITY_RANK[a.rule.min_quality || "standard"]
      const qb = QUALITY_RANK[b.rule.min_quality || "standard"]
      const targetQ = QUALITY_RANK[mode.quality]
      return Math.abs(qa - targetQ) - Math.abs(qb - targetQ)
    })
    recommendedValue = sorted[0].value
  }

  return {
    title,
    values: evaluated,
    recommendedValue,
    fallbackApplied,
  }
}

export function evaluateProductForUserMode(
  product: Product,
  mode: UserModeProfile,
  options?: {
    forceShowAll?: boolean
    preservedOptions?: Record<string, string>
  }
): ProductModeEvaluation {
  const forceShowAll = Boolean(options?.forceShowAll)
  const preserved = options?.preservedOptions || {}
  const rulesMeta = product.metadata?.user_mode_rules
  const modeActive = mode.enabled && !forceShowAll

  // 1. Evaluate property-level visibility
  const properties = {} as Record<ConfiguratorPropertyKey, EvaluatedPropertyState>
  const propKeys: ConfiguratorPropertyKey[] = [
    "size",
    "material",
    "colour",
    "custom_quantity",
    "personalisation",
    "artwork_notes",
  ]

  let collapsedAdvancedCount = 0
  for (const key of propKeys) {
    const rule = rulesMeta?.properties?.[key] || DEFAULT_PROPERTY_RULES[key]
    if (!modeActive) {
      properties[key] = { key, visible: true, collapsed: false }
      continue
    }
    const check = checkRule(rule, mode)
    if (check.allowed) {
      properties[key] = { key, visible: true, collapsed: false }
    } else {
      // Collapse technical specs instead of making them permanently unreachable
      const hasData =
        (key === "size" && Boolean(product.metadata?.sizes?.length)) ||
        (key === "material" && Boolean(product.metadata?.materials?.length)) ||
        (key === "colour" && Boolean(product.metadata?.colours?.length)) ||
        key === "custom_quantity"
      if (hasData) collapsedAdvancedCount += 1
      properties[key] = {
        key,
        visible: false,
        collapsed: true,
        reason: `Auto-set for ${EXPERTISE_LABELS[mode.expertise].label} mode`,
      }
    }
  }

  // 2. Evaluate Medusa variant options
  const variantOptions: Record<string, EvaluatedOptionGroup> = {}
  let restrictedCount = 0

  for (const opt of product.options || []) {
    const rawVals = (opt.values || []).map((v) => v.value)
    const group = resolveOptionGroup(
      opt.title,
      rawVals,
      mode,
      rulesMeta?.option_values,
      forceShowAll,
      preserved[opt.title]
    )
    variantOptions[opt.title] = group
    restrictedCount += group.values.filter((v) => !v.enabled).length
  }

  // 3. Evaluate metadata option groups (Size, Material, Colour)
  const sizes = product.metadata?.sizes?.length
    ? resolveOptionGroup(
        "Size",
        product.metadata.sizes,
        mode,
        rulesMeta?.option_values,
        forceShowAll,
        preserved["Size"]
      )
    : null
  if (sizes) restrictedCount += sizes.values.filter((v) => !v.enabled).length

  const materials = product.metadata?.materials?.length
    ? resolveOptionGroup(
        "Material",
        product.metadata.materials,
        mode,
        rulesMeta?.option_values,
        forceShowAll,
        preserved["Material"]
      )
    : null
  if (materials)
    restrictedCount += materials.values.filter((v) => !v.enabled).length

  const colours = product.metadata?.colours?.length
    ? resolveOptionGroup(
        "Colour",
        product.metadata.colours,
        mode,
        rulesMeta?.option_values,
        forceShowAll,
        preserved["Colour"]
      )
    : null
  if (colours)
    restrictedCount += colours.values.filter((v) => !v.enabled).length

  // 4. Quantity tiers (Economy trims the highest bulk tier if > 3 tiers exist)
  const minQty = Number(product.metadata?.min_quantity) || 1
  const rawTiers = product.metadata?.quantity_tiers?.length
    ? product.metadata.quantity_tiers
    : [minQty]
  const allowedQuantityTiers =
    modeActive && mode.budget === "economy" && rawTiers.length > 3
      ? rawTiers.slice(0, 3)
      : rawTiers

  // 5. Smart artwork default
  const defaultArtworkStatus: "has_artwork" | "needs_design_support" =
    mode.enabled && mode.expertise === "beginner"
      ? "needs_design_support"
      : "has_artwork"

  return {
    modeActive,
    properties,
    variantOptions,
    sizes,
    materials,
    colours,
    allowedQuantityTiers,
    defaultArtworkStatus,
    showBeginnerHints: mode.enabled && mode.expertise === "beginner",
    restrictedCount,
    collapsedAdvancedCount,
  }
}

export interface ProductCatalogMatch {
  matches: boolean
  label: string
  tone: "match" | "partial" | "custom"
}

export function evaluateProductCatalogMatch(
  product: Product,
  mode: UserModeProfile
): ProductCatalogMatch {
  if (!mode.enabled) {
    return { matches: true, label: "", tone: "match" }
  }

  const isCustom = Boolean(product.metadata?.is_custom_quote)
  if (isCustom && mode.budget === "economy") {
    return {
      matches: false,
      label: "Bespoke / Flexible budget",
      tone: "custom",
    }
  }
  if (isCustom && mode.quality === "luxury") {
    return {
      matches: true,
      label: "Great fit for Luxury mode",
      tone: "match",
    }
  }
  if (isCustom) {
    return {
      matches: mode.budget === "flexible",
      label: mode.budget === "flexible" ? "Matches your mode" : "Custom quote item",
      tone: mode.budget === "flexible" ? "match" : "partial",
    }
  }

  const evalResult = evaluateProductForUserMode(product, mode)
  if (evalResult.restrictedCount === 0) {
    return { matches: true, label: "Matches your mode", tone: "match" }
  }
  return {
    matches: true,
    label: "Tailored options ready",
    tone: "match",
  }
}
