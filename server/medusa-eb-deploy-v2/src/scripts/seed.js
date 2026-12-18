"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = seedSoftwaveData;
const utils_1 = require("@medusajs/framework/utils");
const core_flows_1 = require("@medusajs/medusa/core-flows");
async function seedSoftwaveData({ container }) {
    const logger = container.resolve(utils_1.ContainerRegistrationKeys.LOGGER);
    const storeModuleService = container.resolve(utils_1.Modules.STORE);
    const salesChannelModuleService = container.resolve(utils_1.Modules.SALES_CHANNEL);
    const productCategoryModuleService = container.resolve(utils_1.Modules.PRODUCT);
    const regionModuleService = container.resolve(utils_1.Modules.REGION);
    const apiKeyModuleService = container.resolve(utils_1.Modules.API_KEY);
    logger.info("Seeding Softwave Online Shop (Medusa v2 + LKR catalog)...");
    // 1. Store & LKR default currency
    const [store] = await storeModuleService.listStores();
    let defaultSalesChannel = (await salesChannelModuleService.listSalesChannels({
        name: "Softwave Webshop",
    }))[0];
    if (!defaultSalesChannel) {
        const { result } = await (0, core_flows_1.createSalesChannelsWorkflow)(container).run({
            input: {
                salesChannelsData: [
                    {
                        name: "Softwave Webshop",
                        description: "Softwave online print & personalised gifts storefront",
                    },
                ],
            },
        });
        defaultSalesChannel = result[0];
    }
    if (store) {
        await (0, core_flows_1.updateStoresWorkflow)(container).run({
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
        });
    }
    // 2. Sri Lanka Region (LKR)
    const existingRegions = await regionModuleService.listRegions({ name: "Sri Lanka" });
    if (!existingRegions.length) {
        await (0, core_flows_1.createRegionsWorkflow)(container).run({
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
        });
    }
    // 3. Publishable API Key for Storefront
    const existingKeys = await apiKeyModuleService.listApiKeys({
        title: "Softwave Storefront",
    });
    let publishableKey = existingKeys[0];
    if (!publishableKey) {
        const { result } = await (0, core_flows_1.createApiKeysWorkflow)(container).run({
            input: {
                api_keys: [
                    {
                        title: "Softwave Storefront",
                        type: "publishable",
                        created_by: "seed",
                    },
                ],
            },
        });
        publishableKey = result[0];
        await (0, core_flows_1.linkSalesChannelsToApiKeyWorkflow)(container).run({
            input: {
                id: publishableKey.id,
                add: [defaultSalesChannel.id],
            },
        });
    }
    logger.info(`Publishable API Key: ${publishableKey.token}`);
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
    ];
    const existingCats = await productCategoryModuleService.listProductCategories({});
    const catMap = new Map();
    for (const c of existingCats) {
        catMap.set(c.handle, c.id);
    }
    const missingCats = categoryDefs.filter((c) => !catMap.has(c.handle));
    if (missingCats.length) {
        const { result: createdCats } = await (0, core_flows_1.createProductCategoriesWorkflow)(container).run({
            input: { product_categories: missingCats },
        });
        for (const c of createdCats) {
            catMap.set(c.handle, c.id);
        }
    }
    // 5. Seed Products (only if not already present)
    const existingProducts = await productCategoryModuleService.listProducts({});
    const existingHandles = new Set(existingProducts.map((p) => p.handle));
    const productsToCreate = [
        {
            title: "Premium Business Cards",
            handle: "premium-business-cards",
            subtitle: "350gsm / 400gsm cards with matte or gloss lamination",
            description: "Crisp full-colour business cards printed on heavy art card. Choose single or double-sided printing and protective lamination.",
            status: utils_1.ProductStatus.PUBLISHED,
            category_ids: [catMap.get("business-cards-and-stationery")],
            sales_channels: [{ id: defaultSalesChannel.id }],
            thumbnail: "https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&w=900&q=80",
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
            description: "Professional A4 company letterheads printed with sharp brand colours on 100gsm or 120gsm stock.",
            status: utils_1.ProductStatus.PUBLISHED,
            category_ids: [catMap.get("business-cards-and-stationery")],
            sales_channels: [{ id: defaultSalesChannel.id }],
            thumbnail: "https://images.unsplash.com/photo-1586281380349-632531db7ed4?auto=format&fit=crop&w=900&q=80",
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
            description: "High-impact tri-fold brochures ideal for product catalogues, menus, and event handouts.",
            status: utils_1.ProductStatus.PUBLISHED,
            category_ids: [catMap.get("marketing-materials")],
            sales_channels: [{ id: defaultSalesChannel.id }],
            thumbnail: "https://images.unsplash.com/photo-1542744094-3a31f272c490?auto=format&fit=crop&w=900&q=80",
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
            description: "Custom-printed hardcover books, coffee-table editions, and annual reports. Final price depends on page count, paper stock, and binding finish.",
            status: utils_1.ProductStatus.PUBLISHED,
            category_ids: [catMap.get("books")],
            sales_channels: [{ id: defaultSalesChannel.id }],
            thumbnail: "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=900&q=80",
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
            description: "Tailored retail and e-commerce packaging boxes with your brand dieline, spot UV, or matte lamination. Priced per project specifications.",
            status: utils_1.ProductStatus.PUBLISHED,
            category_ids: [catMap.get("packaging")],
            sales_channels: [{ id: defaultSalesChannel.id }],
            thumbnail: "https://images.unsplash.com/photo-1607166452427-7e4477079cb9?auto=format&fit=crop&w=900&q=80",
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
            description: "Portable event and retail pull-up banner with padded carry bag and high-resolution print.",
            status: utils_1.ProductStatus.PUBLISHED,
            category_ids: [catMap.get("signage")],
            sales_channels: [{ id: defaultSalesChannel.id }],
            thumbnail: "https://images.unsplash.com/photo-1557804506-669a67965ba0?auto=format&fit=crop&w=900&q=80",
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
            description: "Corporate and personal gift set with custom name or logo laser engraving on both the bamboo tumbler and notebook.",
            status: utils_1.ProductStatus.PUBLISHED,
            category_ids: [catMap.get("personalised-gifts")],
            sales_channels: [{ id: defaultSalesChannel.id }],
            thumbnail: "https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=900&q=80",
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
    ].filter((p) => !existingHandles.has(p.handle));
    if (productsToCreate.length) {
        await (0, core_flows_1.createProductsWorkflow)(container).run({
            input: { products: productsToCreate },
        });
        logger.info(`Seeded ${productsToCreate.length} Softwave products.`);
    }
    else {
        logger.info("All Softwave products already seeded.");
    }
    logger.info("Softwave seeding complete!");
}
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoic2VlZC5qcyIsInNvdXJjZVJvb3QiOiIiLCJzb3VyY2VzIjpbIi4uLy4uLy4uLy4uL3NyYy9zY3JpcHRzL3NlZWQudHMiXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6Ijs7QUFXQSxtQ0EwZkM7QUFyZ0JELHFEQUE2RjtBQUM3Riw0REFRb0M7QUFFckIsS0FBSyxVQUFVLGdCQUFnQixDQUFDLEVBQUUsU0FBUyxFQUFzQjtJQUM5RSxNQUFNLE1BQU0sR0FBRyxTQUFTLENBQUMsT0FBTyxDQUFDLGlDQUF5QixDQUFDLE1BQU0sQ0FBQyxDQUFBO0lBQ2xFLE1BQU0sa0JBQWtCLEdBQUcsU0FBUyxDQUFDLE9BQU8sQ0FBQyxlQUFPLENBQUMsS0FBSyxDQUFDLENBQUE7SUFDM0QsTUFBTSx5QkFBeUIsR0FBRyxTQUFTLENBQUMsT0FBTyxDQUFDLGVBQU8sQ0FBQyxhQUFhLENBQUMsQ0FBQTtJQUMxRSxNQUFNLDRCQUE0QixHQUFHLFNBQVMsQ0FBQyxPQUFPLENBQUMsZUFBTyxDQUFDLE9BQU8sQ0FBQyxDQUFBO0lBQ3ZFLE1BQU0sbUJBQW1CLEdBQUcsU0FBUyxDQUFDLE9BQU8sQ0FBQyxlQUFPLENBQUMsTUFBTSxDQUFDLENBQUE7SUFDN0QsTUFBTSxtQkFBbUIsR0FBRyxTQUFTLENBQUMsT0FBTyxDQUFDLGVBQU8sQ0FBQyxPQUFPLENBQUMsQ0FBQTtJQUU5RCxNQUFNLENBQUMsSUFBSSxDQUFDLDJEQUEyRCxDQUFDLENBQUE7SUFFeEUsa0NBQWtDO0lBQ2xDLE1BQU0sQ0FBQyxLQUFLLENBQUMsR0FBRyxNQUFNLGtCQUFrQixDQUFDLFVBQVUsRUFBRSxDQUFBO0lBQ3JELElBQUksbUJBQW1CLEdBQUcsQ0FDeEIsTUFBTSx5QkFBeUIsQ0FBQyxpQkFBaUIsQ0FBQztRQUNoRCxJQUFJLEVBQUUsa0JBQWtCO0tBQ3pCLENBQUMsQ0FDSCxDQUFDLENBQUMsQ0FBQyxDQUFBO0lBRUosSUFBSSxDQUFDLG1CQUFtQixFQUFFLENBQUM7UUFDekIsTUFBTSxFQUFFLE1BQU0sRUFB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