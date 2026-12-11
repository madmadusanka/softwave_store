"use client"

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import {
  Product,
  StoreCategory,
  fetchCategories,
  fetchProducts,
  isCustomQuoteProduct,
} from "../lib/api"
import ProductCard from "../components/ProductCard"

export default function HomePage() {
  const [products, setProducts] = useState<Product[]>([])
  const [categories, setCategories] = useState<StoreCategory[]>([])
  const [selectedCategory, setSelectedCategory] = useState<string>("all")
  const [priceFilter, setPriceFilter] = useState<"all" | "standard" | "quote">("all")
  const [search, setSearch] = useState("")
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  useEffect(() => {
    Promise.all([fetchProducts(), fetchCategories()])
      .then(([pRes, cRes]) => {
        setProducts(pRes.products || [])
        setCategories(cRes.product_categories || [])
      })
      .catch((err) => {
        setError(
          err?.message ||
            "Could not connect to Medusa backend at http://localhost:9000."
        )
      })
      .finally(() => setLoading(false))
  }, [])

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
  }, [products, selectedCategory, priceFilter, search])

  return (
    <div className="container" style={{ paddingBottom: 60 }}>
      <section style={{ padding: "36px 0 12px" }}>
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "flex-end", gap: 16 }}>
          <div>
            <span className="badge badge-wa" style={{ marginBottom: 10 }}>
              Medusa + WhatsApp Checkout
            </span>
            <h1 style={{ fontSize: 36, margin: "4px 0 8px", lineHeight: 1.15 }}>
              Softwave Print &amp; Custom Shop
            </h1>
            <p className="muted" style={{ maxWidth: 640, margin: 0, fontSize: 15 }}>
              Configure business cards, marketing materials, books, packaging, signage,
              and personalised gifts in LKR — then continue straight to WhatsApp with your
              saved order reference.
            </p>
          </div>

          <Link href="/products/premium-business-cards" className="btn btn-sm">
            Quick Start: 500 Matte Business Cards &rarr;
          </Link>
        </div>
      </section>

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
          <strong>Backend connection note:</strong> {error}
          <div className="muted" style={{ marginTop: 6 }}>
            Start PostgreSQL and Medusa server (<code>cd server &amp;&amp; npm run dev</code>) and run{" "}
            <code>npm run seed</code> to load the Softwave catalog.
          </div>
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
    </div>
  )
}
