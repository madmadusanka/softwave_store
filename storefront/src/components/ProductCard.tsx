"use client"

import Link from "next/link"
import {
  Product,
  firstImage,
  formatLkr,
  getMinQuantity,
  getVariantPriceLkr,
  isCustomQuoteProduct,
} from "../lib/api"
import { useUserMode } from "../lib/user-mode-context"
import { evaluateProductCatalogMatch } from "../lib/user-mode-rules"

export default function ProductCard({ product }: { product: Product }) {
  const { mode } = useUserMode()
  const img = firstImage(product)
  const customQuote = isCustomQuoteProduct(product)
  const minQty = getMinQuantity(product)
  const unitPrice = getVariantPriceLkr(product.variants?.[0])
  const categoryName = product.categories?.[0]?.name || "Print & Custom"
  const available = product.metadata?.available !== false
  const modeMatch = evaluateProductCatalogMatch(product, mode)

  return (
    <div className="card">
      <Link href={`/products/${product.handle || product.id}`} className="thumb">
        {img ? (
          <img src={img} alt={product.title} />
        ) : (
          <span className="muted">No photo</span>
        )}
      </Link>
      <div className="body">
        <div style={{ display: "flex", justifyContent: "space-between", gap: 6, flexWrap: "wrap" }}>
          <span className="badge">{categoryName}</span>
          {customQuote ? (
            <span className="badge badge-quote">Quote required</span>
          ) : (
            <span className="badge badge-lkr">LKR Pricing</span>
          )}
          {mode.enabled && modeMatch.label && (
            <span
              className={`badge ${
                modeMatch.tone === "match" ? "badge-mode-match" : ""
              }`}
            >
              {modeMatch.label}
            </span>
          )}
        </div>

        <Link href={`/products/${product.handle || product.id}`} className="title">
          {product.title}
        </Link>

        {product.subtitle && (
          <p className="muted" style={{ margin: 0 }}>
            {product.subtitle}
          </p>
        )}

        <div style={{ marginTop: "auto", paddingTop: 8 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
            <span className="price">
              {customQuote ? "Quote required" : `${formatLkr(unitPrice)} / unit`}
            </span>
            <span className="muted">Min: {minQty}</span>
          </div>

          <Link
            href={`/products/${product.handle || product.id}`}
            className="btn btn-primary btn-block btn-sm"
          >
            {available ? "Configure & Order" : "Currently Unavailable"}
          </Link>
        </div>
      </div>
    </div>
  )
}
