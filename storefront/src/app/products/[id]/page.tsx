"use client"

import { Suspense, useEffect, useMemo, useState } from "react"
import { useParams, useRouter, useSearchParams } from "next/navigation"
import Link from "next/link"
import {
  Product,
  ProductVariant,
  fetchProductByHandleOrId,
  firstImage,
  formatLkr,
  getMinQuantity,
  getVariantPriceLkr,
  isCustomQuoteProduct,
} from "../../../lib/api"
import { useCart } from "../../../lib/cart-context"

function ProductConfiguratorContent() {
  const params = useParams<{ id: string }>()
  const searchParams = useSearchParams()
  const router = useRouter()
  const { items, addItem, updateItem } = useCart()

  const editLineId = searchParams.get("edit")
  const editingItem = useMemo(
    () => (editLineId ? items.find((i) => i.lineId === editLineId) : undefined),
    [editLineId, items]
  )

  const [product, setProduct] = useState<Product | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  const [activeImage, setActiveImage] = useState<string>("")
  const [selectedOptions, setSelectedOptions] = useState<Record<string, string>>({})
  const [size, setSize] = useState("")
  const [material, setMaterial] = useState("")
  const [colour, setColour] = useState("")
  const [quantity, setQuantity] = useState<number>(100)
  const [personalisationText, setPersonalisationText] = useState("")
  const [artworkStatus, setArtworkStatus] = useState<
    "has_artwork" | "needs_design_support"
  >("has_artwork")
  const [artworkNotes, setArtworkNotes] = useState("")

  useEffect(() => {
    setLoading(true)
    fetchProductByHandleOrId(params.id)
      .then((p) => {
        if (!p) {
          setError("Product not found.")
          return
        }
        setProduct(p)
        setActiveImage(firstImage(p) || "")

        const minQ = getMinQuantity(p)
        const tiers = p.metadata?.quantity_tiers || []

        if (editingItem && editingItem.product_id === p.id) {
          const restored: Record<string, string> = {}
          p.options?.forEach((opt) => {
            if (editingItem.options[opt.title]) {
              restored[opt.title] = editingItem.options[opt.title]
            }
          })
          setSelectedOptions(restored)
          setSize(editingItem.options["Size"] || p.metadata?.sizes?.[0] || "")
          setMaterial(
            editingItem.options["Material"] || p.metadata?.materials?.[0] || ""
          )
          setColour(editingItem.options["Colour"] || p.metadata?.colours?.[0] || "")
          setQuantity(editingItem.quantity)
          setPersonalisationText(editingItem.personalisation_text || "")
          setArtworkStatus(editingItem.artwork_status)
          setArtworkNotes(editingItem.artwork_notes || "")
        } else {
          const defaults: Record<string, string> = {}
          p.options?.forEach((opt) => {
            if (opt.values?.[0]?.value) {
              defaults[opt.title] = opt.values[0].value
            }
          })
          setSelectedOptions(defaults)
          setSize(p.metadata?.sizes?.[0] || "")
          setMaterial(p.metadata?.materials?.[0] || "")
          setColour(p.metadata?.colours?.[0] || "")
          setQuantity(tiers.includes(500) ? 500 : tiers[0] || minQ)
        }
      })
      .catch((err) => setError(err?.message || "Failed to load product"))
      .finally(() => setLoading(false))
  }, [params.id, editingItem])

  const matchedVariant: ProductVariant | undefined = useMemo(() => {
    if (!product?.variants?.length) return undefined
    return (
      product.variants.find((v) =>
        (product.options || []).every((opt) => {
          const wanted = selectedOptions[opt.title]
          if (!wanted) return true
          return v.options?.some(
            (vo) =>
              (vo.option?.title === opt.title || !vo.option?.title) &&
              vo.value === wanted
          )
        })
      ) || product.variants[0]
    )
  }, [product, selectedOptions])

  if (loading) {
    return (
      <div className="container" style={{ padding: "40px 20px" }}>
        <div className="panel muted">Loading product configurator...</div>
      </div>
    )
  }

  if (error || !product) {
    return (
      <div className="container" style={{ padding: "40px 20px" }}>
        <div className="notice">{error || "Product not found."}</div>
        <Link href="/" className="btn" style={{ marginTop: 16 }}>
          &larr; Back to Shop
        </Link>
      </div>
    )
  }

  const minQuantity = getMinQuantity(product)
  const customQuote = isCustomQuoteProduct(product)
  const available = product.metadata?.available !== false
  const unitPrice = getVariantPriceLkr(matchedVariant)
  const lineTotal = unitPrice * Math.max(quantity, minQuantity)
  const tiers = product.metadata?.quantity_tiers || [minQuantity]
  const images = product.images?.length
    ? product.images.map((i) => i.url)
    : activeImage
    ? [activeImage]
    : []

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!available) return
    const safeQty = Math.max(minQuantity, Number(quantity) || minQuantity)

    const mergedOptions: Record<string, string> = {
      ...selectedOptions,
      ...(size ? { Size: size } : {}),
      ...(material ? { Material: material } : {}),
      ...(colour ? { Colour: colour } : {}),
    }

    const payload = {
      product_id: product.id,
      product_title: product.title,
      handle: product.handle,
      image: activeImage || firstImage(product),
      variant_id: matchedVariant?.id,
      variant_title: matchedVariant?.title,
      quantity: safeQty,
      min_quantity: minQuantity,
      unit_price_lkr: unitPrice,
      is_custom_quote: customQuote,
      responsible_brand: product.metadata?.responsible_brand || "Softwave Print",
      options: mergedOptions,
      personalisation_text: personalisationText.trim() || undefined,
      artwork_status: artworkStatus,
      artwork_notes: artworkNotes.trim() || undefined,
    }

    if (editingItem) {
      updateItem(editingItem.lineId, payload)
    } else {
      addItem(payload)
    }
    router.push("/cart")
  }

  return (
    <div className="container">
      <div style={{ paddingTop: 20 }}>
        <Link href="/" className="muted">
          &larr; Back to Catalog
        </Link>
      </div>

      <form onSubmit={handleSubmit} className="pdp">
        <div>
          <div className="media">
            {activeImage ? (
              <img src={activeImage} alt={product.title} />
            ) : (
              <div className="muted" style={{ padding: 40 }}>
                No product photo
              </div>
            )}
          </div>
          {images.length > 1 && (
            <div style={{ display: "flex", gap: 10, marginTop: 12 }}>
              {images.map((url, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveImage(url)}
                  style={{
                    width: 72,
                    height: 56,
                    padding: 0,
                    borderRadius: 8,
                    overflow: "hidden",
                    border:
                      activeImage === url
                        ? "2px solid var(--brand)"
                        : "1px solid var(--line)",
                  }}
                >
                  <img
                    src={url}
                    alt=""
                    style={{ width: "100%", height: "100%", objectFit: "cover" }}
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        <div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 8 }}>
            <span className="badge">
              {product.categories?.[0]?.name || "Print & Custom"}
            </span>
            <span className="badge">
              Team: {product.metadata?.responsible_brand || "Softwave Print"}
            </span>
            {customQuote ? (
              <span className="badge badge-quote">Quote required</span>
            ) : (
              <span className="badge badge-lkr">Standard LKR Pricing</span>
            )}
          </div>

          <h1 style={{ margin: "6px 0", fontSize: 30 }}>{product.title}</h1>
          {product.description && (
            <p className="muted" style={{ marginTop: 4, fontSize: 14 }}>
              {product.description}
            </p>
          )}

          <div
            className="panel"
            style={{ margin: "18px 0", display: "flex", justifyContent: "space-between", alignItems: "center" }}
          >
            <div>
              <div className="muted">
                {customQuote ? "Pricing Mode" : "Estimated Item Total"}
              </div>
              <div style={{ fontSize: 24, fontWeight: 800, color: customQuote ? "#fbbf24" : "var(--brand-2)" }}>
                {customQuote ? "Quote required" : formatLkr(lineTotal)}
              </div>
            </div>
            {!customQuote && (
              <div style={{ textAlign: "right" }}>
                <div className="muted">{formatLkr(unitPrice)} / unit</div>
                <div className="muted">Min qty: {minQuantity}</div>
              </div>
            )}
          </div>

          {/* Medusa Variant Options (Print Sides, Finish, Binding, etc.) */}
          {(product.options || []).map((opt) => (
            <div key={opt.id} className="option-group">
              <span className="option-label">{opt.title}</span>
              <div className="chip-row">
                {(opt.values || []).map((val) => (
                  <button
                    key={val.id}
                    type="button"
                    className={`chip ${
                      selectedOptions[opt.title] === val.value ? "active" : ""
                    }`}
                    onClick={() =>
                      setSelectedOptions((prev) => ({
                        ...prev,
                        [opt.title]: val.value,
                      }))
                    }
                  >
                    {val.value}
                  </button>
                ))}
              </div>
            </div>
          ))}

          {/* Size / Material / Colour from product metadata */}
          {product.metadata?.sizes?.length ? (
            <div className="option-group">
              <span className="option-label">Size</span>
              <div className="chip-row">
                {product.metadata.sizes.map((s) => (
                  <button
                    key={s}
                    type="button"
                    className={`chip ${size === s ? "active" : ""}`}
                    onClick={() => setSize(s)}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {product.metadata?.materials?.length ? (
            <div className="option-group">
              <span className="option-label">Material</span>
              <div className="chip-row">
                {product.metadata.materials.map((m) => (
                  <button
                    key={m}
                    type="button"
                    className={`chip ${material === m ? "active" : ""}`}
                    onClick={() => setMaterial(m)}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {product.metadata?.colours?.length ? (
            <div className="option-group">
              <span className="option-label">Colour</span>
              <div className="chip-row">
                {product.metadata.colours.map((c) => (
                  <button
                    key={c}
                    type="button"
                    className={`chip ${colour === c ? "active" : ""}`}
                    onClick={() => setColour(c)}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {/* Quantity */}
          <div className="option-group">
            <span className="option-label">
              Quantity (Minimum: {minQuantity})
            </span>
            <div className="chip-row" style={{ marginBottom: 8 }}>
              {tiers.map((t) => (
                <button
                  key={t}
                  type="button"
                  className={`chip ${quantity === t ? "active" : ""}`}
                  onClick={() => setQuantity(t)}
                >
                  {t}
                </button>
              ))}
            </div>
            <input
              type="number"
              className="input"
              min={minQuantity}
              value={quantity}
              onChange={(e) => setQuantity(Number(e.target.value))}
            />
          </div>

          {/* Personalisation Text */}
          <div className="form-field">
            <label>Personalisation Text (Optional — name, tagline, engraving)</label>
            <input
              type="text"
              className="input"
              placeholder="e.g. Dilan Perera — Creative Director"
              value={personalisationText}
              onChange={(e) => setPersonalisationText(e.target.value)}
            />
          </div>

          {/* Artwork vs Design Support */}
          <div className="option-group">
            <span className="option-label">Artwork &amp; Design Support</span>
            <div className="chip-row" style={{ marginBottom: 8 }}>
              <button
                type="button"
                className={`chip ${artworkStatus === "has_artwork" ? "active" : ""}`}
                onClick={() => setArtworkStatus("has_artwork")}
              >
                I have print-ready artwork
              </button>
              <button
                type="button"
                className={`chip ${
                  artworkStatus === "needs_design_support" ? "active" : ""
                }`}
                onClick={() => setArtworkStatus("needs_design_support")}
              >
                I need design support
              </button>
            </div>
            <input
              type="text"
              className="input"
              placeholder={
                artworkStatus === "has_artwork"
                  ? "Optional: note your file name or share on WhatsApp next"
                  : "Briefly describe what you'd like our design team to create"
              }
              value={artworkNotes}
              onChange={(e) => setArtworkNotes(e.target.value)}
            />
          </div>

          <button
            type="submit"
            disabled={!available}
            className="btn btn-primary btn-block"
            style={{ marginTop: 12, padding: "14px 20px", fontSize: 16 }}
          >
            {!available
              ? "Currently Unavailable"
              : editingItem
              ? "Update Cart Selections"
              : "Add to Cart"}
          </button>
        </div>
      </form>
    </div>
  )
}

export default function ProductConfiguratorPage() {
  return (
    <Suspense fallback={<div className="container" style={{ padding: 40 }}>Loading product...</div>}>
      <ProductConfiguratorContent />
    </Suspense>
  )
}
