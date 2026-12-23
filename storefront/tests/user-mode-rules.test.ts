import assert from "node:assert/strict"
import type { Product, UserModeProfile } from "../src/lib/api"
import {
  evaluateProductCatalogMatch,
  evaluateProductForUserMode,
} from "../src/lib/user-mode-rules"

const businessCards: Product = {
  id: "prod_bc",
  title: "Premium Business Cards",
  handle: "premium-business-cards",
  options: [
    {
      id: "opt_sides",
      title: "Print Sides",
      values: [
        { id: "v1", value: "Double-sided" },
        { id: "v2", value: "Single-sided" },
      ],
    },
    {
      id: "opt_finish",
      title: "Finish",
      values: [
        { id: "v3", value: "Matte-laminated" },
        { id: "v4", value: "Gloss-laminated" },
        { id: "v5", value: "Uncoated" },
      ],
    },
  ],
  metadata: {
    min_quantity: 100,
    quantity_tiers: [100, 250, 500, 1000],
    is_custom_quote: false,
    sizes: ["90mm x 54mm (Standard)", "85mm x 55mm (Euro)"],
    materials: ["350gsm Art Card", "400gsm Textured Card"],
    colours: ["Full Colour CMYK", "Black & White"],
    allow_personalisation: true,
    user_mode_rules: {
      properties: {
        colour: { min_expertise: "pro" },
      },
      option_values: {
        "Material:400gsm Textured Card": {
          min_quality: "luxury",
          min_budget: "flexible",
        },
      },
    },
  },
}

const customBox: Product = {
  id: "prod_box",
  title: "Custom Packaging Box",
  handle: "custom-packaging-box",
  options: [
    {
      id: "opt_finish",
      title: "Finish",
      values: [
        { id: "v1", value: "Matte Laminated" },
        { id: "v2", value: "Spot UV" },
      ],
    },
  ],
  metadata: {
    min_quantity: 100,
    quantity_tiers: [100, 250, 500],
    is_custom_quote: true,
    sizes: ["Small", "Custom Dieline"],
  },
}

// 1. Quick & Affordable (Economy + Beginner + Standard)
const quickMode: UserModeProfile = {
  budget: "economy",
  expertise: "beginner",
  quality: "standard",
  preset: "quick_affordable",
  enabled: true,
}

const quickEval = evaluateProductForUserMode(businessCards, quickMode)
assert.equal(quickEval.defaultArtworkStatus, "needs_design_support")
assert.equal(quickEval.showBeginnerHints, true)
assert.equal(quickEval.properties.size.collapsed, true)
assert.equal(quickEval.properties.material.collapsed, true)
assert.equal(quickEval.properties.colour.collapsed, true)
assert.equal(quickEval.properties.custom_quantity.collapsed, true)
assert.deepEqual(quickEval.allowedQuantityTiers, [100, 250, 500])

const quickFinish = quickEval.variantOptions["Finish"]
assert.equal(
  quickFinish.values.find((v) => v.value === "Uncoated")?.enabled,
  true
)
assert.equal(
  quickFinish.values.find((v) => v.value === "Matte-laminated")?.enabled,
  false
)
assert.equal(quickFinish.recommendedValue, "Uncoated")

// 2. Print Pro (Flexible + Pro + Luxury) unlocks everything
const proMode: UserModeProfile = {
  budget: "flexible",
  expertise: "pro",
  quality: "luxury",
  preset: "print_pro",
  enabled: true,
}

const proEval = evaluateProductForUserMode(businessCards, proMode)
assert.equal(proEval.defaultArtworkStatus, "has_artwork")
assert.equal(proEval.properties.colour.visible, true)
assert.equal(proEval.restrictedCount, 0)
assert.equal(
  proEval.materials?.values.find((v) => v.value === "400gsm Textured Card")
    ?.enabled,
  true
)

// 3. Fallback guarantee when all variants exceed mode (Economy on Custom Box with Matte Laminated & Spot UV)
const boxEconomyEval = evaluateProductForUserMode(customBox, quickMode)
assert.equal(boxEconomyEval.variantOptions["Finish"].fallbackApplied, true)
assert.equal(
  boxEconomyEval.variantOptions["Finish"].values.some((v) => v.enabled),
  true
)

// 4. Preserved cart-edit option stays enabled even in stricter mode
const editEval = evaluateProductForUserMode(businessCards, quickMode, {
  preservedOptions: { Finish: "Matte-laminated" },
})
assert.equal(
  editEval.variantOptions["Finish"].values.find(
    (v) => v.value === "Matte-laminated"
  )?.enabled,
  true
)

// 5. Catalog match flags custom quote product as non-match in Economy mode
const boxMatchEco = evaluateProductCatalogMatch(customBox, quickMode)
assert.equal(boxMatchEco.matches, false)
const boxMatchPro = evaluateProductCatalogMatch(customBox, proMode)
assert.equal(boxMatchPro.matches, true)

console.log("All User Level Mode rule tests passed!")
