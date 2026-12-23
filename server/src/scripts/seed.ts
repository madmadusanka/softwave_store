import { ContainerRegistrationKeys, Modules, ProductStatus } from "@medusajs/framework/utils"
import {
  createApiKeysWorkflow,
  createProductCategoriesWorkflow,
  createProductsWorkflow,
  createRegionsWorkflow,
  createSalesChannelsWorkflow,
  linkSalesChannelsToApiKeyWorkflow,
  updateStoresWorkflow,
} from "@medusajs/medusa/core-flows"

export default async function seedSoftwaveData({ container }: { container: any }) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const storeModuleService = container.resolve(Modules.STORE)
  const salesChannelModuleService = container.resolve(Modules.SALES_CHANNEL)
  const productCategoryModuleService = container.resolve(Modules.PRODUCT)
  const regionModuleService = container.resolve(Modules.REGION)
  const apiKeyModuleService = container.resolve(Modules.API_KEY)

  logger.info("Seeding Softwave Online Shop (Medusa v2 + LKR catalog)...")

  // 1. Store & LKR default currency
  const [store] = await storeModuleService.listStores()
  let defaultSalesChannel = (
    await salesChannelModuleService.listSalesChannels({
      name: "Softwave Webshop",
    })
  )[0]

  if (!defaultSalesChannel) {
    const { result } = await createSalesChannelsWorkflow(container).run({
      input: {
        salesChannelsData: [
          {
            name: "Softwave Webshop",
            description: "Softwave online print & personalised gifts storefront",
          },
        ],
      },
    })
    defaultSalesChannel = result[0]
  }

  if (store) {
    await updateStoresWorkflow(container).run({
      input: {
        selector: { id: store.id },
        update: {
          name: "Softwave",
          supported_currencies: [
            { currency_code: "lkr", is_default: true },
          ],
          default_sales_channel_id: defaultSalesChannel.id,
        },
      },
    })
  }

  // 2. Sri Lanka Region (LKR)
  const existingRegions = await regionModuleService.listRegions({ name: "Sri Lanka" })
  if (!existingRegions.length) {
    await createRegionsWorkflow(container).run({
      input: {
        regions: [
          {
            name: "Sri Lanka",
            currency_code: "lkr",
            countries: ["lk"],
            payment_providers: ["pp_system_default"],
          },
        ],
      },
    })
  }

  // 3. Publishable API Key for Storefront
  const existingKeys = await apiKeyModuleService.listApiKeys({
    title: "Softwave Storefront",
  })
  let publishableKey = existingKeys[0]
  if (!publishableKey) {
    const { result } = await createApiKeysWorkflow(container).run({
      input: {
        api_keys: [
          {
            title: "Softwave Storefront",
            type: "publishable",
            created_by: "seed",
          },
        ],
      },
    })
    publishableKey = result[0]
    await linkSalesChannelsToApiKeyWorkflow(container).run({
      input: {
        id: publishableKey.id,
        add: [defaultSalesChannel.id],
      },
    })
  }

  logger.info(`Publishable API Key: ${publishableKey.token}`)

  // 4. Six required Softwave categories
  const categoryDefs = [
    {
      name: "Business Cards & Stationery",
      handle: "business-cards-and-stationery",
      description: "Double-sided, laminated business cards, letterheads, and envelopes.",
      is_active: true,
    },
    {
      name: "Marketing Materials",
      handle: "marketing-materials",
      description: "Flyers, tri-fold brochures, posters, and promotional handouts.",
      is_active: true,
    },
    {
      name: "Books",
      handle: "books",
      description: "Perfect-bound, hardcover, and saddle-stitched books and catalogues.",
      is_active: true,
    },
    {
      name: "Packaging",
      handle: "packaging",
      description: "Custom printed boxes, sleeves, paper bags, and product labels.",
      is_active: true,
    },
    {
      name: "Signage",
      handle: "signage",
      description: "Roll-up banners, acrylic shopfront signs, and indoor/outdoor displays.",
      is_active: true,
    },
    {
      name: "Personalised Gifts",
      handle: "personalised-gifts",
      description: "Custom engraved tumblers, notebooks, mugs, and corporate gift sets.",
      is_active: true,
    },
  ]

  const existingCats = await productCategoryModuleService.listProductCategories({})
  const catMap = new Map<string, string>()
  for (const c of existingCats) {
    catMap.set(c.handle, c.id)
  }

  const missingCats = categoryDefs.filter((c) => !catMap.has(c.handle))
  if (missingCats.length) {
    const { result: createdCats } = await createProductCategoriesWorkflow(
      container
    ).run({
      input: { product_categories: missingCats },
    })
    for (const c of createdCats) {
      catMap.set(c.handle, c.id)
    }
  }

  // 5. Seed Products (only if not already present)
  const existingProducts = await productCategoryModuleService.listProducts({})
  const existingHandles = new Set(existingProducts.map((p) => p.handle))

  const productsToCreate = [
    {
      title: "Premium Business Cards",
      handle: "premium-business-cards",
      subtitle: "350gsm / 400gsm cards with matte or gloss lamination",
      description:
        "Crisp full-colour business cards printed on heavy art card. Choose single or double-sided printing and protective lamination.",
      status: ProductStatus.PUBLISHED,
      category_ids: [catMap.get("business-cards-and-stationery")!],
      sales_channels: [{ id: defaultSalesChannel.id }],
      thumbnail:
        "https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&w=900&q=80",
      images: [
        {
          url: "https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&w=900&q=80",
        },
        {
          url: "https://images.unsplash.com/photo-1611532736597-de2d4265fba3?auto=format&fit=crop&w=900&q=80",
        },
      ],
      metadata: {
        min_quantity: 100,
        quantity_tiers: [100, 250, 500, 1000],
        is_custom_quote: false,
        responsible_brand: "Softwave Print",
        available: true,
        sizes: ["90mm x 54mm (Standard)", "85mm x 55mm (Euro)"],
        materials: ["350gsm Art Card", "400gsm Textured Card"],
        colours: ["Full Colour CMYK", "Black & White"],
        allow_personalisation: true,
        user_mode_rules: {
          properties: {
            size: { min_expertise: "intermediate" },
            material: { min_expertise: "intermediate" },
            colour: { min_expertise: "pro" },
            custom_quantity: { min_expertise: "intermediate" },
          },
          option_values: {
            "Finish:Matte-laminated": { min_quality: "premium", min_budget: "balanced" },
            "Finish:Gloss-laminated": { min_quality: "premium", min_budget: "balanced" },
            "Material:400gsm Textured Card": { min_quality: "luxury", min_budget: "flexible" },
          },
        },
      },
      options: [
        { title: "Print Sides", values: ["Double-sided", "Single-sided"] },
        { title: "Finish", values: ["Matte-laminated", "Gloss-laminated", "Uncoated"] },
      ],
      variants: [
        {
          title: "Double-sided / Matte-laminated",
          sku: "SW-BC-DS-MATTE",
          options: { "Print Sides": "Double-sided", Finish: "Matte-laminated" },
          prices: [{ amount: 18, currency_code: "lkr" }],
        },
        {
          title: "Double-sided / Gloss-laminated",
          sku: "SW-BC-DS-GLOSS",
          options: { "Print Sides": "Double-sided", Finish: "Gloss-laminated" },
          prices: [{ amount: 17, currency_code: "lkr" }],
        },
        {
          title: "Double-sided / Uncoated",
          sku: "SW-BC-DS-UNCOATED",
          options: { "Print Sides": "Double-sided", Finish: "Uncoated" },
          prices: [{ amount: 15, currency_code: "lkr" }],
        },
        {
          title: "Single-sided / Matte-laminated",
          sku: "SW-BC-SS-MATTE",
          options: { "Print Sides": "Single-sided", Finish: "Matte-laminated" },
          prices: [{ amount: 14, currency_code: "lkr" }],
        },
        {
          title: "Single-sided / Gloss-laminated",
          sku: "SW-BC-SS-GLOSS",
          options: { "Print Sides": "Single-sided", Finish: "Gloss-laminated" },
          prices: [{ amount: 13, currency_code: "lkr" }],
        },
      ],
    },
    {
      title: "Corporate Letterheads",
      handle: "corporate-letterheads",
      subtitle: "100gsm Conqueror or bond paper in A4",
      description:
        "Professional A4 company letterheads printed with sharp brand colours on 100gsm or 120gsm stock.",
      status: ProductStatus.PUBLISHED,
      category_ids: [catMap.get("business-cards-and-stationery")!],
      sales_channels: [{ id: defaultSalesChannel.id }],
      thumbnail:
        "https://images.unsplash.com/photo-1586281380349-632531db7ed4?auto=format&fit=crop&w=900&q=80",
      images: [
        {
          url: "https://images.unsplash.com/photo-1586281380349-632531db7ed4?auto=format&fit=crop&w=900&q=80",
        },
      ],
      metadata: {
        min_quantity: 100,
        quantity_tiers: [100, 250, 500, 1000],
        is_custom_quote: false,
        responsible_brand: "Softwave Print",
        available: true,
        sizes: ["A4 (210mm x 297mm)"],
        materials: ["100gsm Woodfree Bond", "120gsm Conqueror Laid"],
        colours: ["Full Colour CMYK", "2-Colour Spot"],
        allow_personalisation: true,
      },
      options: [
        { title: "Paper", values: ["100gsm Bond", "120gsm Conqueror"] },
      ],
      variants: [
        {
          title: "100gsm Bond",
          sku: "SW-LH-100",
          options: { Paper: "100gsm Bond" },
          prices: [{ amount: 28, currency_code: "lkr" }],
        },
        {
          title: "120gsm Conqueror",
          sku: "SW-LH-120",
          options: { Paper: "120gsm Conqueror" },
          prices: [{ amount: 45, currency_code: "lkr" }],
        },
      ],
    },
    {
      title: "Tri-Fold Marketing Brochures",
      handle: "tri-fold-brochures",
      subtitle: "A4 folded to DL on 150gsm gloss or matte art paper",
      description:
        "High-impact tri-fold brochures ideal for product catalogues, menus, and event handouts.",
      status: ProductStatus.PUBLISHED,
      category_ids: [catMap.get("marketing-materials")!],
      sales_channels: [{ id: defaultSalesChannel.id }],
      thumbnail:
        "https://images.unsplash.com/photo-1542744094-3a31f272c490?auto=format&fit=crop&w=900&q=80",
      images: [
        {
          url: "https://images.unsplash.com/photo-1542744094-3a31f272c490?auto=format&fit=crop&w=900&q=80",
        },
      ],
      metadata: {
        min_quantity: 100,
        quantity_tiers: [100, 250, 500, 1000],
        is_custom_quote: false,
        responsible_brand: "Softwave Marketing",
        available: true,
        sizes: ["A4 Tri-Fold to DL", "A3 Bi-Fold to A4"],
        materials: ["150gsm Art Paper", "170gsm Matte Art Paper"],
        colours: ["Full Colour CMYK"],
        allow_personalisation: false,
      },
      options: [
        { title: "Finish", values: ["Gloss Art", "Matte Art"] },
      ],
      variants: [
        {
          title: "Gloss Art",
          sku: "SW-BR-GLOSS",
          options: { Finish: "Gloss Art" },
          prices: [{ amount: 65, currency_code: "lkr" }],
        },
        {
          title: "Matte Art",
          sku: "SW-BR-MATTE",
          options: { Finish: "Matte Art" },
          prices: [{ amount: 70, currency_code: "lkr" }],
        },
      ],
    },
    {
      title: "Custom Hardcover Book & Annual Report",
      handle: "custom-hardcover-book",
      subtitle: "Bespoke binding, page count, and foil stamping",
      description:
        "Custom-printed hardcover books, coffee-table editions, and annual reports. Final price depends on page count, paper stock, and binding finish.",
      status: ProductStatus.PUBLISHED,
      category_ids: [catMap.get("books")!],
      sales_channels: [{ id: defaultSalesChannel.id }],
      thumbnail:
        "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=900&q=80",
      images: [
        {
          url: "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=900&q=80",
        },
      ],
      metadata: {
        min_quantity: 25,
        quantity_tiers: [25, 50, 100, 250, 500],
        is_custom_quote: true,
        responsible_brand: "Softwave Publishing",
        available: true,
        sizes: ["A4 Portrait", "A5 Portrait", "Custom Size"],
        materials: ["130gsm Matte Inner + Casebound Cover", "100gsm Ivory Book Paper"],
        colours: ["Full Colour", "Black & White Inner + Colour Cover"],
        allow_personalisation: true,
      },
      options: [
        { title: "Binding", values: ["Hardcover Casebound", "Perfect Bound"] },
        { title: "Finish", values: ["Matte + Gold Foil", "Matte Laminated"] },
      ],
      variants: [
        {
          title: "Hardcover Casebound / Matte + Gold Foil",
          sku: "SW-BK-HC-FOIL",
          options: { Binding: "Hardcover Casebound", Finish: "Matte + Gold Foil" },
          prices: [{ amount: 0, currency_code: "lkr" }],
        },
        {
          title: "Perfect Bound / Matte Laminated",
          sku: "SW-BK-PB-MATTE",
          options: { Binding: "Perfect Bound", Finish: "Matte Laminated" },
          prices: [{ amount: 0, currency_code: "lkr" }],
        },
      ],
    },
    {
      title: "Custom Die-Cut Product Packaging Box",
      handle: "custom-packaging-box",
      subtitle: "Bespoke corrugated or 350gsm board boxes with custom dieline",
      description:
        "Tailored retail and e-commerce packaging boxes with your brand dieline, spot UV, or matte lamination. Priced per project specifications.",
      status: ProductStatus.PUBLISHED,
      category_ids: [catMap.get("packaging")!],
      sales_channels: [{ id: defaultSalesChannel.id }],
      thumbnail:
        "https://images.unsplash.com/photo-1607166452427-7e4477079cb9?auto=format&fit=crop&w=900&q=80",
      images: [
        {
          url: "https://images.unsplash.com/photo-1607166452427-7e4477079cb9?auto=format&fit=crop&w=900&q=80",
        },
      ],
      metadata: {
        min_quantity: 100,
        quantity_tiers: [100, 250, 500, 1000],
        is_custom_quote: true,
        responsible_brand: "Softwave Packaging",
        available: true,
        sizes: ["Small (12x8x5cm)", "Medium (20x15x8cm)", "Custom Dieline"],
        materials: ["350gsm Ivory Board", "E-Flute Corrugated"],
        colours: ["Full Colour CMYK", "Kraft Natural + Black"],
        allow_personalisation: true,
        user_mode_rules: {
          properties: {
            size: { min_expertise: "beginner" },
            material: { min_expertise: "intermediate" },
            colour: { min_expertise: "pro" },
            custom_quantity: { min_expertise: "intermediate" },
          },
          option_values: {
            "Size:Custom Dieline": { min_expertise: "pro", min_budget: "flexible" },
            "Finish:Spot UV": { min_quality: "luxury", min_budget: "flexible" },
          },
        },
      },
      options: [
        { title: "Material", values: ["350gsm Ivory Board", "E-Flute Corrugated"] },
        { title: "Finish", values: ["Matte Laminated", "Spot UV"] },
      ],
      variants: [
        {
          title: "350gsm Ivory Board / Matte Laminated",
          sku: "SW-PK-IV-MATTE",
          options: { Material: "350gsm Ivory Board", Finish: "Matte Laminated" },
          prices: [{ amount: 0, currency_code: "lkr" }],
        },
        {
          title: "E-Flute Corrugated / Spot UV",
          sku: "SW-PK-EF-UV",
          options: { Material: "E-Flute Corrugated", Finish: "Spot UV" },
          prices: [{ amount: 0, currency_code: "lkr" }],
        },
      ],
    },
    {
      title: "Roll-Up Pull-Up Banner Stand",
      handle: "roll-up-banner-stand",
      subtitle: "85cm x 200cm aluminium stand with non-curl PVC print",
      description:
        "Portable event and retail pull-up banner with padded carry bag and high-resolution print.",
      status: ProductStatus.PUBLISHED,
      category_ids: [catMap.get("signage")!],
      sales_channels: [{ id: defaultSalesChannel.id }],
      thumbnail:
        "https://images.unsplash.com/photo-1557804506-669a67965ba0?auto=format&fit=crop&w=900&q=80",
      images: [
        {
          url: "https://images.unsplash.com/photo-1557804506-669a67965ba0?auto=format&fit=crop&w=900&q=80",
        },
      ],
      metadata: {
        min_quantity: 1,
        quantity_tiers: [1, 2, 5, 10],
        is_custom_quote: false,
        responsible_brand: "Softwave Signage",
        available: true,
        sizes: ["85cm x 200cm", "100cm x 200cm"],
        materials: ["Non-Curl Greyback PVC", "PP Matte Film"],
        colours: ["Full Colour CMYK"],
        allow_personalisation: false,
      },
      options: [
        { title: "Size", values: ["85cm x 200cm", "100cm x 200cm"] },
      ],
      variants: [
        {
          title: "85cm x 200cm",
          sku: "SW-SG-RU-85",
          options: { Size: "85cm x 200cm" },
          prices: [{ amount: 14500, currency_code: "lkr" }],
        },
        {
          title: "100cm x 200cm",
          sku: "SW-SG-RU-100",
          options: { Size: "100cm x 200cm" },
          prices: [{ amount: 18500, currency_code: "lkr" }],
        },
      ],
    },
    {
      title: "Engraved Bamboo Tumbler & Notebook Gift Set",
      handle: "engraved-gift-set",
      subtitle: "Laser-engraved insulated tumbler + A5 PU leather notebook",
      description:
        "Corporate and personal gift set with custom name or logo laser engraving on both the bamboo tumbler and notebook.",
      status: ProductStatus.PUBLISHED,
      category_ids: [catMap.get("personalised-gifts")!],
      sales_channels: [{ id: defaultSalesChannel.id }],
      thumbnail:
        "https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=900&q=80",
      images: [
        {
          url: "https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=900&q=80",
        },
      ],
      metadata: {
        min_quantity: 1,
        quantity_tiers: [1, 10, 25, 50, 100],
        is_custom_quote: false,
        responsible_brand: "Softwave Gifts",
        available: true,
        sizes: ["Standard Gift Box"],
        materials: ["Bamboo + Stainless Steel + PU Leather"],
        colours: ["Matte Black", "Navy Blue", "Natural Bamboo"],
        allow_personalisation: true,
      },
      options: [
        { title: "Colour", values: ["Matte Black", "Navy Blue"] },
      ],
      variants: [
        {
          title: "Matte Black",
          sku: "SW-GF-SET-BLK",
          options: { Colour: "Matte Black" },
          prices: [{ amount: 5200, currency_code: "lkr" }],
        },
        {
          title: "Navy Blue",
          sku: "SW-GF-SET-NVY",
          options: { Colour: "Navy Blue" },
          prices: [{ amount: 5200, currency_code: "lkr" }],
        },
      ],
    },
  ].filter((p) => !existingHandles.has(p.handle))

  if (productsToCreate.length) {
    await createProductsWorkflow(container).run({
      input: { products: productsToCreate },
    })
    logger.info(`Seeded ${productsToCreate.length} Softwave products.`)
  } else {
    logger.info("All Softwave products already seeded.")
  }

  // 6. Sample Promotion (idempotent)
  const promotionModuleService = container.resolve(Modules.PROMOTION)
  const existingWelcomePromo = await promotionModuleService.listPromotions({
    code: ["WELCOME10"],
  })
  if (!existingWelcomePromo.length) {
    await promotionModuleService.createPromotions([
      {
        code: "WELCOME10",
        type: "standard",
        status: "active",
        is_automatic: false,
        application_method: {
          type: "percentage",
          target_type: "items",
          allocation: "across",
          value: 10,
          currency_code: "lkr",
        },
      },
    ])
    logger.info("Seeded sample promotion WELCOME10 (10% off standard items).")
  }

  logger.info("Softwave seeding complete!")
}
