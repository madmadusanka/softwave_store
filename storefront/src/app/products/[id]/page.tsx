"use client"

import { Suspense, useEffect, useMemo, useRef, useState } from "react"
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
import { useCart, type UploadedArtworkFile } from "../../../lib/cart-context"
import { useUserMode } from "../../../lib/user-mode-context"
import VisitBookingWidget from "../../../components/VisitBookingWidget"
import {
  BUDGET_LABELS,
  EXPERTISE_LABELS,
  QUALITY_LABELS,
  evaluateProductForUserMode,
  formatUserModeSummary,
  type EvaluatedOptionGroup,
} from "../../../lib/user-mode-rules"

function OptionGroupChips({
  group,
  selectedValue,
  onSelect,
  showBeginnerHints,
}: {
  group: EvaluatedOptionGroup
  selectedValue: string
  onSelect: (val: string) => void
  showBeginnerHints: boolean
}) {
  const activeItem = group.values.find((v) => v.value === selectedValue)
  return (
    <div className="option-group">
      <span className="option-label">{group.title}</span>
      <div className="chip-row">
        {group.values.map((val) => {
          const isSelected = selectedValue === val.value
          return (
            <button
              key={val.value}
              type="button"
              disabled={!val.enabled}
              title={val.reason || val.tooltip}
              className={`chip ${isSelected ? "active" : ""} ${
                !val.enabled ? "locked" : ""
              }`}
              onClick={() => {
                if (val.enabled) onSelect(val.value)
              }}
            >
              {val.value}
              {!val.enabled && (
                <svg
                  className="chip-lock-icon"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                  <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                </svg>
              )}
            </button>
          )
        })}
      </div>
      {group.fallbackApplied && (
        <div className="muted" style={{ marginTop: 6, fontSize: 12 }}>
          Closest available option enabled for your current mode.
        </div>
      )}
      {showBeginnerHints && activeItem?.tooltip && (
        <div className="beginner-tip">{activeItem.tooltip}</div>
      )}
    </div>
  )
}

function ProductConfiguratorContent() {
  const params = useParams<{ id: string }>()
  const searchParams = useSearchParams()
  const router = useRouter()
  const { items, addItem, updateItem } = useCart()
  const { mode, openModal } = useUserMode()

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
  const [artworkFiles, setArtworkFiles] = useState<UploadedArtworkFile[]>([])
  const [referenceFiles, setReferenceFiles] = useState<UploadedArtworkFile[]>([])
  const [uploadingFiles, setUploadingFiles] = useState(false)
  const [uploadError, setUploadError] = useState("")

  const [forceShowAll, setForceShowAll] = useState(false)
  const [showAdvancedSpecs, setShowAdvancedSpecs] = useState(false)
  const [visitModalOpen, setVisitModalOpen] = useState(false)
  const userTouchedArtwork = useRef(false)

  useEffect(() => {
    setLoading(true)
    userTouchedArtwork.current = false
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
          setArtworkFiles(editingItem.artwork_files || [])
          setReferenceFiles(editingItem.reference_files || [])
          userTouchedArtwork.current = true
        } else {
          const evalInit = evaluateProductForUserMode(p, mode)
          const defaults: Record<string, string> = {}
          p.options?.forEach((opt) => {
            const rec = evalInit.variantOptions[opt.title]?.recommendedValue
            if (rec) {
              defaults[opt.title] = rec
            } else if (opt.values?.[0]?.value) {
              defaults[opt.title] = opt.values[0].value
            }
          })
          setSelectedOptions(defaults)
          setSize(evalInit.sizes?.recommendedValue || p.metadata?.sizes?.[0] || "")
          setMaterial(
            evalInit.materials?.recommendedValue || p.metadata?.materials?.[0] || ""
          )
          setColour(
            evalInit.colours?.recommendedValue || p.metadata?.colours?.[0] || ""
          )
          const allowedTiers = evalInit.allowedQuantityTiers
          setQuantity(
            allowedTiers.includes(500) ? 500 : allowedTiers[0] || tiers[0] || minQ
          )
          setArtworkStatus(evalInit.defaultArtworkStatus)
        }
      })
      .catch((err) => setError(err?.message || "Failed to load product"))
      .finally(() => setLoading(false))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.id, editingItem])

  const modeEval = useMemo(() => {
    if (!product) return null
    return evaluateProductForUserMode(product, mode, {
      forceShowAll,
      preservedOptions: editingItem?.options,
    })
  }, [product, mode, forceShowAll, editingItem])

  // Keep selections valid whenever User Level Mode changes dynamically
  useEffect(() => {
    if (!product || !modeEval) return

    setSelectedOptions((prev) => {
      let changed = false
      const next = { ...prev }
      for (const opt of product.options || []) {
        const group = modeEval.variantOptions[opt.title]
        if (!group) continue
        const current = next[opt.title]
        const currentItem = group.values.find((v) => v.value === current)
        if (!currentItem || !currentItem.enabled) {
          next[opt.title] = group.recommendedValue
          changed = true
        }
      }
      return changed ? next : prev
    })

    if (modeEval.sizes) {
      const curr = modeEval.sizes.values.find((v) => v.value === size)
      if (!curr || !curr.enabled) {
        setSize(modeEval.sizes.recommendedValue)
      }
    }

    if (modeEval.materials) {
      const curr = modeEval.materials.values.find((v) => v.value === material)
      if (!curr || !curr.enabled) {
        setMaterial(modeEval.materials.recommendedValue)
      }
    }

    if (modeEval.colours) {
      const curr = modeEval.colours.values.find((v) => v.value === colour)
      if (!curr || !curr.enabled) {
        setColour(modeEval.colours.recommendedValue)
      }
    }

    if (!userTouchedArtwork.current) {
      setArtworkStatus(modeEval.defaultArtworkStatus)
    }
  }, [product, modeEval, size, material, colour])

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

  if (error || !product || !modeEval) {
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
  const tiers = modeEval.allowedQuantityTiers
  const images = product.images?.length
    ? product.images.map((i) => i.url)
    : activeImage
    ? [activeImage]
    : []

  const hasCollapsedSpecs =
    !forceShowAll &&
    ((modeEval.sizes && modeEval.properties.size.collapsed) ||
      (modeEval.materials && modeEval.properties.material.collapsed) ||
      (modeEval.colours && modeEval.properties.colour.collapsed))

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  }

  const handleFileUpload = async (
    fileList: FileList | null,
    target: "artwork" | "reference"
  ) => {
    if (!fileList || fileList.length === 0) return
    setUploadError("")
    setUploadingFiles(true)
    try {
      const formData = new FormData()
      Array.from(fileList).forEach((file) => formData.append("files", file))
      const res = await fetch("/api/artwork-upload", {
        method: "POST",
        body: formData,
      })
      const data = await res.json()
      if (!res.ok) {
        throw new Error(data.message || "File upload failed.")
      }
      const newFiles: UploadedArtworkFile[] = data.files || []
      if (target === "artwork") {
        setArtworkFiles((prev) => [...prev, ...newFiles])
      } else {
        setReferenceFiles((prev) => [...prev, ...newFiles])
      }
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : "Could not upload file(s)."
      )
    } finally {
      setUploadingFiles(false)
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!available || uploadingFiles) return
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
      artwork_files:
        artworkStatus === "has_artwork" && artworkFiles.length
          ? artworkFiles
          : undefined,
      reference_files:
        artworkStatus === "needs_design_support" && referenceFiles.length
          ? referenceFiles
          : undefined,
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
        <div className="pdp-media-col">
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

          {/* Creative Showroom Visit & Car Pass Card */}
          <div className="pdp-visit-card">
            <div className="pdp-visit-head">
              <span className="badge badge-store">COLOMBO 05 SHOWROOM</span>
              <span className="badge badge-wa">Free Customer Parking</span>
            </div>
            <strong>Want to feel {product.title} samples in person?</strong>
            <p className="muted" style={{ margin: 0 }}>
              Book a quick visit to 107D or 184 Havelock Road to inspect paper stocks &amp; finishes—and request a reserved Car Parking Pass before you arrive.
            </p>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 4 }}>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                style={{ flex: "1 1 180px" }}
                onClick={() => setVisitModalOpen(true)}
              >
                Book Visit &amp; Car Pass Here
              </button>
              <Link
                href={`/visit?product=${encodeURIComponent(product.title)}&handle=${encodeURIComponent(product.handle || product.id)}`}
                className="btn btn-sm"
              >
                Full Page &rarr;
              </Link>
            </div>
          </div>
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

          {/* User Level Mode Bar */}
          <div className="mode-pdp-bar">
            <div>
              <div style={{ fontSize: 13, fontWeight: 700, color: "var(--brand)" }}>
                User Level Mode: {formatUserModeSummary(mode)}
              </div>
              <div className="muted" style={{ fontSize: 12 }}>
                {mode.enabled && !forceShowAll
                  ? `${BUDGET_LABELS[mode.budget].label} budget · ${
                      EXPERTISE_LABELS[mode.expertise].label
                    } expertise · ${QUALITY_LABELS[mode.quality].label} quality`
                  : forceShowAll
                  ? "Temporarily showing all options for this product."
                  : "Showing all product options and specifications."}
              </div>
            </div>
            <div className="mode-pdp-bar-actions">
              <button
                type="button"
                className="btn btn-sm"
                onClick={openModal}
              >
                Change Mode
              </button>
              {mode.enabled &&
                (modeEval.restrictedCount > 0 ||
                  modeEval.collapsedAdvancedCount > 0 ||
                  forceShowAll) && (
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => setForceShowAll((v) => !v)}
                  >
                    {forceShowAll ? "Use Tailored View" : "Show All Options"}
                  </button>
                )}
            </div>
          </div>

          <div
            className="panel"
            style={{
              margin: "16px 0 18px",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <div>
              <div className="muted">
                {customQuote ? "Pricing Mode" : "Estimated Item Total"}
              </div>
              <div
                className={customQuote ? "price-quote" : "price-lkr"}
                style={{ fontSize: 24, fontWeight: 800 }}
              >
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
          {(product.options || []).map((opt) => {
            const group = modeEval.variantOptions[opt.title]
            if (!group) return null
            return (
              <OptionGroupChips
                key={opt.id}
                group={group}
                selectedValue={selectedOptions[opt.title] || ""}
                showBeginnerHints={modeEval.showBeginnerHints}
                onSelect={(val) =>
                  setSelectedOptions((prev) => ({
                    ...prev,
                    [opt.title]: val,
                  }))
                }
              />
            )
          })}

          {/* Size / Material / Colour — Visible directly for Intermediate/Pro */}
          {modeEval.sizes && (!modeEval.properties.size.collapsed || forceShowAll) && (
            <OptionGroupChips
              group={modeEval.sizes}
              selectedValue={size}
              showBeginnerHints={modeEval.showBeginnerHints}
              onSelect={setSize}
            />
          )}

          {modeEval.materials &&
            (!modeEval.properties.material.collapsed || forceShowAll) && (
              <OptionGroupChips
                group={modeEval.materials}
                selectedValue={material}
                showBeginnerHints={modeEval.showBeginnerHints}
                onSelect={setMaterial}
              />
            )}

          {modeEval.colours &&
            (!modeEval.properties.colour.collapsed || forceShowAll) && (
              <OptionGroupChips
                group={modeEval.colours}
                selectedValue={colour}
                showBeginnerHints={modeEval.showBeginnerHints}
                onSelect={setColour}
              />
            )}

          {/* Collapsed Technical Specs Summary for Beginner Mode */}
          {hasCollapsedSpecs && (
            <div className="advanced-specs-box">
              <div className="advanced-specs-header">
                <div>
                  <strong style={{ fontSize: 13 }}>
                    Print Specs Auto-Selected for {EXPERTISE_LABELS[mode.expertise].label} Mode
                  </strong>
                  <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>
                    {[
                      size ? `Size: ${size}` : null,
                      material ? `Material: ${material}` : null,
                      colour ? `Colour: ${colour}` : null,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => setShowAdvancedSpecs((v) => !v)}
                >
                  {showAdvancedSpecs ? "Hide specs" : "Customize specs"}
                </button>
              </div>

              {showAdvancedSpecs && (
                <div style={{ marginTop: 14 }}>
                  {modeEval.sizes && modeEval.properties.size.collapsed && (
                    <OptionGroupChips
                      group={modeEval.sizes}
                      selectedValue={size}
                      showBeginnerHints={modeEval.showBeginnerHints}
                      onSelect={setSize}
                    />
                  )}
                  {modeEval.materials && modeEval.properties.material.collapsed && (
                    <OptionGroupChips
                      group={modeEval.materials}
                      selectedValue={material}
                      showBeginnerHints={modeEval.showBeginnerHints}
                      onSelect={setMaterial}
                    />
                  )}
                  {modeEval.colours && modeEval.properties.colour.collapsed && (
                    <OptionGroupChips
                      group={modeEval.colours}
                      selectedValue={colour}
                      showBeginnerHints={modeEval.showBeginnerHints}
                      onSelect={setColour}
                    />
                  )}
                </div>
              )}
            </div>
          )}

          {/* Quantity */}
          <div className="option-group">
            <span className="option-label">
              Quantity (Minimum: {minQuantity})
            </span>
            {(tiers.length > 1 ||
              (!modeEval.properties.custom_quantity.visible &&
                !showAdvancedSpecs &&
                !forceShowAll)) && (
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
            )}
            {(modeEval.properties.custom_quantity.visible ||
              showAdvancedSpecs ||
              forceShowAll) && (
              <input
                type="number"
                className="input"
                min={minQuantity}
                value={quantity}
                onChange={(e) => setQuantity(Number(e.target.value))}
              />
            )}
          </div>

          {/* Personalisation Text */}
          {product.metadata?.allow_personalisation !== false && (
            <div className="form-field">
              <label>
                Personalisation Text (Optional — name, tagline, engraving)
              </label>
              <input
                type="text"
                className="input"
                placeholder="e.g. Dilan Perera — Creative Director"
                value={personalisationText}
                onChange={(e) => setPersonalisationText(e.target.value)}
              />
            </div>
          )}

          {/* Artwork vs Design Support */}
          <div className="option-group">
            <span className="option-label">Artwork &amp; Design Support</span>
            <div className="chip-row" style={{ marginBottom: 12 }}>
              <button
                type="button"
                className={`chip ${
                  artworkStatus === "has_artwork" ? "active" : ""
                }`}
                onClick={() => {
                  userTouchedArtwork.current = true
                  setUploadError("")
                  setArtworkStatus("has_artwork")
                }}
              >
                I have print-ready artwork
              </button>
              <button
                type="button"
                className={`chip ${
                  artworkStatus === "needs_design_support" ? "active" : ""
                }`}
                onClick={() => {
                  userTouchedArtwork.current = true
                  setUploadError("")
                  setArtworkStatus("needs_design_support")
                }}
              >
                I need design support
              </button>
            </div>

            {artworkStatus === "has_artwork" ? (
              <div className="artwork-panel">
                <label className="upload-dropzone">
                  <input
                    type="file"
                    multiple
                    accept=".pdf,.ai,.eps,.psd,.png,.jpg,.jpeg,.webp,.svg,.zip,.cdr"
                    disabled={uploadingFiles}
                    onChange={(e) => {
                      handleFileUpload(e.target.files, "artwork")
                      e.target.value = ""
                    }}
                  />
                  <strong>
                    {uploadingFiles
                      ? "Uploading print-ready artwork..."
                      : "Upload Print-Ready Artwork"}
                  </strong>
                  <span className="muted">
                    PDF, AI, EPS, PSD, PNG, JPG, SVG, CDR, or ZIP (max 25 MB per file)
                  </span>
                </label>

                {artworkFiles.length > 0 && (
                  <div className="uploaded-file-list">
                    {artworkFiles.map((file, idx) => (
                      <div key={`${file.url}-${idx}`} className="uploaded-file-chip">
                        <a
                          href={file.url}
                          target="_blank"
                          rel="noreferrer"
                          className="uploaded-file-name"
                        >
                          {file.name} ({formatFileSize(file.size)})
                        </a>
                        <button
                          type="button"
                          className="uploaded-file-remove"
                          aria-label={`Remove ${file.name}`}
                          onClick={() =>
                            setArtworkFiles((prev) =>
                              prev.filter((_, i) => i !== idx)
                            )
                          }
                        >
                          &times;
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <div className="form-field" style={{ marginTop: 10, marginBottom: 0 }}>
                  <label>Artwork Notes (Optional)</label>
                  <input
                    type="text"
                    className="input"
                    placeholder={
                      mode.expertise === "pro"
                        ? "Optional: note bleed (3mm), Pantone/CMYK profile, or dieline ref"
                        : "Optional: add any print notes or share files on WhatsApp next"
                    }
                    value={artworkNotes}
                    onChange={(e) => setArtworkNotes(e.target.value)}
                  />
                </div>
              </div>
            ) : (
              <div className="artwork-panel">
                <div className="form-field" style={{ marginBottom: 12 }}>
                  <label>Describe What You Want Designed</label>
                  <textarea
                    className="input"
                    rows={3}
                    placeholder="Describe your layout, colours, text/contact details, logo style, or any ideas for our design team..."
                    value={artworkNotes}
                    onChange={(e) => setArtworkNotes(e.target.value)}
                  />
                </div>

                <label className="upload-dropzone">
                  <input
                    type="file"
                    multiple
                    accept=".pdf,.ai,.eps,.psd,.png,.jpg,.jpeg,.webp,.svg,.zip,.cdr"
                    disabled={uploadingFiles}
                    onChange={(e) => {
                      handleFileUpload(e.target.files, "reference")
                      e.target.value = ""
                    }}
                  />
                  <strong>
                    {uploadingFiles
                      ? "Uploading example artwork..."
                      : "Upload Example / Reference Artworks (Optional)"}
                  </strong>
                  <span className="muted">
                    Share sample designs, logos, or inspiration files (PDF, PNG, JPG, AI, etc.)
                  </span>
                </label>

                {referenceFiles.length > 0 && (
                  <div className="uploaded-file-list">
                    {referenceFiles.map((file, idx) => (
                      <div key={`${file.url}-${idx}`} className="uploaded-file-chip">
                        <a
                          href={file.url}
                          target="_blank"
                          rel="noreferrer"
                          className="uploaded-file-name"
                        >
                          {file.name} ({formatFileSize(file.size)})
                        </a>
                        <button
                          type="button"
                          className="uploaded-file-remove"
                          aria-label={`Remove ${file.name}`}
                          onClick={() =>
                            setReferenceFiles((prev) =>
                              prev.filter((_, i) => i !== idx)
                            )
                          }
                        >
                          &times;
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {modeEval.showBeginnerHints && (
                  <div className="beginner-tip" style={{ marginTop: 10 }}>
                    Recommended for Beginner mode — our Colombo design team will prepare a print-ready proof on WhatsApp before printing.
                  </div>
                )}
              </div>
            )}

            {uploadError && (
              <div className="promo-error" style={{ marginTop: 8 }}>
                {uploadError}
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={!available || uploadingFiles}
            className="btn btn-primary btn-block"
            style={{ marginTop: 12, padding: "14px 20px", fontSize: 16 }}
          >
            {!available
              ? "Currently Unavailable"
              : uploadingFiles
              ? "Uploading Artwork..."
              : editingItem
              ? "Update Cart Selections"
              : "Add to Cart"}
          </button>
        </div>
      </form>

      {visitModalOpen && (
        <div
          className="mode-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pdp-visit-modal-title"
          onClick={() => setVisitModalOpen(false)}
        >
          <div
            className="mode-modal visit-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mode-modal-header">
              <div>
                <span className="eyebrow">COLOMBO 05 SHOWROOM · CAR PASS</span>
                <h2
                  id="pdp-visit-modal-title"
                  style={{ margin: "4px 0 2px", fontSize: 22 }}
                >
                  Book Visit &amp; Parking for {product.title}
                </h2>
                <p className="muted" style={{ margin: 0 }}>
                  Pick a date on the calendar, reserve a parking bay, and get your Digital Car Pass without leaving this product.
                </p>
              </div>
              <button
                type="button"
                className="mode-close-btn"
                onClick={() => setVisitModalOpen(false)}
                aria-label="Close showroom booking"
              >
                &times;
              </button>
            </div>

            <VisitBookingWidget
              productTitle={product.title}
              productHandle={product.handle || product.id}
              compact
            />
          </div>
        </div>
      )}
    </div>
  )
}

export default function ProductConfiguratorPage() {
  return (
    <Suspense
      fallback={
        <div className="container" style={{ padding: 40 }}>
          Loading product...
        </div>
      }
    >
      <ProductConfiguratorContent />
    </Suspense>
  )
}
