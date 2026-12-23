"use client"

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import {
  ActivePromotion,
  Product,
  StoreCategory,
  fetchActivePromotions,
  fetchCategories,
  fetchProducts,
  formatLkr,
  isCustomQuoteProduct,
} from "../lib/api"
import ProductCard from "../components/ProductCard"
import { useUserMode } from "../lib/user-mode-context"
import {
  BUDGET_LABELS,
  EXPERTISE_LABELS,
  QUALITY_LABELS,
  evaluateProductCatalogMatch,
  formatUserModeSummary,
} from "../lib/user-mode-rules"

export default function HomePage() {
  const { mode, openModal } = useUserMode()
  const [products, setProducts] = useState<Product[]>([])
  const [categories, setCategories] = useState<StoreCategory[]>([])
  const [activePromotions, setActivePromotions] = useState<ActivePromotion[]>([])
  const [copiedCode, setCopiedCode] = useState<string>("")
  const [selectedCategory, setSelectedCategory] = useState<string>("all")
  const [priceFilter, setPriceFilter] = useState<"all" | "standard" | "quote">("all")
  const [modeMatchOnly, setModeMatchOnly] = useState(false)
  const [search, setSearch] = useState("")
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  useEffect(() => {
    Promise.all([
      fetchProducts(),
      fetchCategories(),
      fetchActivePromotions().catch(() => ({ promotions: [] })),
    ])
      .then(([pRes, cRes, promoRes]) => {
        setProducts(pRes.products || [])
        setCategories(cRes.product_categories || [])
        setActivePromotions(promoRes.promotions || [])
      })
      .catch((err) => {
        setError(
          err?.message ||
            "Could not connect to Medusa backend at http://localhost:9000."
        )
      })
      .finally(() => setLoading(false))
  }, [])

  const formatPromoOffer = (promo: ActivePromotion): string => {
    if (promo.value === null) return "Special Offer"
    if (promo.application_method_type === "percentage") {
      return `${promo.value}% OFF`
    }
    if (promo.application_method_type === "fixed") {
      return `${formatLkr(promo.value)} OFF`
    }
    return "Special Offer"
  }

  const handleCopyCode = (code: string) => {
    if (!code) return
    navigator.clipboard?.writeText(code).catch(() => {})
    setCopiedCode(code)
    setTimeout(() => setCopiedCode(""), 2000)
  }

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      if (selectedCategory !== "all") {
        const matchesCat = p.categories?.some(
          (c) => c.handle === selectedCategory || c.id === selectedCategory
        )
        if (!matchesCat) return false
      }

      const custom = isCustomQuoteProduct(p)
      if (priceFilter === "standard" && custom) return false
      if (priceFilter === "quote" && !custom) return false

      if (modeMatchOnly && mode.enabled) {
        const match = evaluateProductCatalogMatch(p, mode)
        if (!match.matches) return false
      }

      if (search.trim()) {
        const q = search.trim().toLowerCase()
        const hay = [p.title, p.subtitle, p.description, p.metadata?.responsible_brand]
          .filter(Boolean)
          .join(" ")
          .toLowerCase()
        if (!hay.includes(q)) return false
      }

      return true
    })
  }, [products, selectedCategory, priceFilter, search, modeMatchOnly, mode])

  const featuredProductHref = useMemo(() => {
    const businessCard = products.find((p) =>
      `${p.handle} ${p.title}`.toLowerCase().includes("card")
    )
    const first = businessCard || products[0]
    return first ? `/products/${first.handle || first.id}` : "#catalog"
  }, [products])

  return (
    <div className="container" style={{ paddingBottom: 60 }}>
      <section className="shop-hero">
        <div className="shop-hero-copy">
          <span className="badge badge-store" style={{ marginBottom: 10 }}>PRINTED IN COLOMBO · DELIVERED ISLANDWIDE</span>
          <h1>Print without<br /><span>the pause.</span></h1>
          <p>Business cards, packaging, signage and more, made by Softwave. Choose your print options, see LKR pricing where available, and send your selection straight to our team on WhatsApp.</p>
          <div className="shop-hero-actions">
            <a href="#catalog" className="btn btn-primary">Explore print products <span aria-hidden="true">↓</span></a>
            <Link href={featuredProductHref} className="btn">Start with business cards</Link>
          </div>
          <div className="shop-promises"><span>✓ Clear product options</span><span>✓ Pricing shown in LKR</span><span>✓ Talk to our print team</span></div>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="hero-sheet sheet-back">YOUR BRAND<br /><b>OUT THERE.</b></div>
          <div className="hero-sheet sheet-front"><span>SOFTWAVE / PRINT</span><b>Ideas<br />in print.</b><i>COLOMBO · SRI LANKA</i></div>
          <div className="hero-seal">PRINT<br />WITH<br />PURPOSE</div>
        </div>
      </section>

      <section className="service-strip" aria-label="Shop benefits">
        <div><b>01</b><span><strong>Made for your brand</strong><small>Choose the size, finish and details</small></span></div>
        <div><b>02</b><span><strong>Know what it costs</strong><small>See available prices before you enquire</small></span></div>
        <div><b>03</b><span><strong>Personal help when you need it</strong><small>Confirm artwork, delivery and final price</small></span></div>
      </section>

      {activePromotions.length > 0 && (
        <section className="promo-banner" aria-label="Active promotions">
          <div className="promo-banner-label">
            <span className="badge badge-store">ACTIVE OFFERS</span>
          </div>
          <div className="promo-banner-items">
            {activePromotions.map((promo) => (
              <div key={promo.id} className="promo-banner-chip">
                <strong>{formatPromoOffer(promo)}</strong>
                {promo.is_automatic ? (
                  <span className="muted">Applied automatically in cart</span>
                ) : (
                  <>
                    <span className="muted">Use code</span>
                    <button
                      type="button"
                      className="promo-code-btn"
                      onClick={() => handleCopyCode(promo.code)}
                      title="Click to copy promo code"
                    >
                      <span>{copiedCode === promo.code ? "Copied!" : promo.code}</span>
                      <svg
                        width="13"
                        height="13"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                        <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                      </svg>
                    </button>
                  </>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      <section id="catalog" className="catalog-section">
      <div className="catalog-heading"><div><span className="eyebrow">THE SOFTWAVE CATALOG</span><h2>Find the right print for the job.</h2></div><p className="muted">Browse by product or search for exactly what you need.</p></div>

      <div className="mode-home-bar">
        <div>
          <strong style={{ fontSize: 14 }}>
            User Level Mode: {formatUserModeSummary(mode)}
          </strong>
          <div className="muted" style={{ fontSize: 12 }}>
            {mode.enabled
              ? `${BUDGET_LABELS[mode.budget].label} budget · ${EXPERTISE_LABELS[mode.expertise].label} expertise · ${QUALITY_LABELS[mode.quality].label} quality — product page options adapt automatically.`
              : "Mode is off — all product options and specifications are enabled."}
          </div>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {mode.enabled && (
            <button
              type="button"
              className={`pill ${modeMatchOnly ? "active" : ""}`}
              onClick={() => setModeMatchOnly((v) => !v)}
            >
              {modeMatchOnly ? "Showing Mode Matches" : "Filter: Matches My Mode"}
            </button>
          )}
          <button type="button" className="btn btn-primary btn-sm" onClick={openModal}>
            Configure Mode
          </button>
        </div>
      </div>

      <div className="filters-bar">
        <input
          type="search"
          className="input"
          style={{ flex: "1 1 280px" }}
          placeholder="Search products (e.g. business cards, brochure, packaging, banner)..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <select
          className="input"
          style={{ width: "auto", minWidth: 190 }}
          value={priceFilter}
          onChange={(e) => setPriceFilter(e.target.value as any)}
        >
          <option value="all">All Pricing Types</option>
          <option value="standard">Standard LKR Pricing</option>
          <option value="quote">Custom / Quote Required</option>
        </select>
      </div>

      <div className="cat-pills">
        <button
          type="button"
          className={`pill ${selectedCategory === "all" ? "active" : ""}`}
          onClick={() => setSelectedCategory("all")}
        >
          All Categories
        </button>
        {categories.map((c) => (
          <button
            key={c.id}
            type="button"
            className={`pill ${selectedCategory === c.handle ? "active" : ""}`}
            onClick={() => setSelectedCategory(c.handle)}
          >
            {c.name}
          </button>
        ))}
      </div>

      {loading && <div className="panel muted">Loading Softwave catalog from Medusa...</div>}

      {error && (
        <div className="notice" style={{ marginBottom: 20 }}>
          <strong>The product catalog is temporarily unavailable.</strong>
          <div className="muted" style={{ marginTop: 6 }}>
            Please try again shortly, or message our team and tell us what you need printed.
          </div>
          <a className="btn btn-sm" style={{ marginTop: 12 }} href="https://wa.me/94777389522?text=Hi%20Softwave%2C%20I%27d%20like%20help%20with%20a%20print%20order.">Message Softwave on WhatsApp</a>
        </div>
      )}

      {!loading && !error && filteredProducts.length === 0 && (
        <div className="panel muted">
          No products match your current search or filters.
        </div>
      )}

      <div className="grid">
        {filteredProducts.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
      </section>
    </div>
  )
}
