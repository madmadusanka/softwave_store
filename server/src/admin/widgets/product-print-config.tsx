import { defineWidgetConfig } from "@medusajs/admin-sdk"
import { useState, useEffect } from "react"

type ProductWidgetProps = {
  data: {
    id: string
    title: string
    status: string
    metadata?: Record<string, any> | null
  }
}

const ProductPrintConfigWidget = ({ data }: ProductWidgetProps) => {
  const meta = data.metadata || {}
  const [minQuantity, setMinQuantity] = useState<string>(
    String(meta.min_quantity ?? 1)
  )
  const [isCustomQuote, setIsCustomQuote] = useState<boolean>(
    Boolean(meta.is_custom_quote)
  )
  const [responsibleBrand, setResponsibleBrand] = useState<string>(
    String(meta.responsible_brand ?? "Softwave Print")
  )
  const [available, setAvailable] = useState<boolean>(
    meta.available !== false
  )
  const [quantityTiers, setQuantityTiers] = useState<string>(
    Array.isArray(meta.quantity_tiers)
      ? meta.quantity_tiers.join(", ")
      : String(meta.quantity_tiers ?? "")
  )
  const propRules = meta.user_mode_rules?.properties || {}
  const [sizeMinExpertise, setSizeMinExpertise] = useState<string>(
    propRules.size?.min_expertise ?? "intermediate"
  )
  const [materialMinExpertise, setMaterialMinExpertise] = useState<string>(
    propRules.material?.min_expertise ?? "intermediate"
  )
  const [colourMinExpertise, setColourMinExpertise] = useState<string>(
    propRules.colour?.min_expertise ?? "intermediate"
  )
  const [customQtyMinExpertise, setCustomQtyMinExpertise] = useState<string>(
    propRules.custom_quantity?.min_expertise ?? "intermediate"
  )
  const [saving, setSaving] = useState(false)
  const [savedMsg, setSavedMsg] = useState("")

  useEffect(() => {
    const m = data.metadata || {}
    const pr = m.user_mode_rules?.properties || {}
    setMinQuantity(String(m.min_quantity ?? 1))
    setIsCustomQuote(Boolean(m.is_custom_quote))
    setResponsibleBrand(String(m.responsible_brand ?? "Softwave Print"))
    setAvailable(m.available !== false)
    setQuantityTiers(
      Array.isArray(m.quantity_tiers)
        ? m.quantity_tiers.join(", ")
        : String(m.quantity_tiers ?? "")
    )
    setSizeMinExpertise(pr.size?.min_expertise ?? "intermediate")
    setMaterialMinExpertise(pr.material?.min_expertise ?? "intermediate")
    setColourMinExpertise(pr.colour?.min_expertise ?? "intermediate")
    setCustomQtyMinExpertise(pr.custom_quantity?.min_expertise ?? "intermediate")
  }, [data.id, data.metadata])

  const handleSave = async () => {
    setSaving(true)
    setSavedMsg("")
    try {
      const tiers = quantityTiers
        .split(",")
        .map((s) => Number(s.trim()))
        .filter((n) => !Number.isNaN(n) && n > 0)

      const res = await fetch(`/admin/products/${data.id}`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          metadata: {
            ...(data.metadata || {}),
            min_quantity: Math.max(1, Number(minQuantity) || 1),
            is_custom_quote: isCustomQuote,
            responsible_brand: responsibleBrand,
            available,
            quantity_tiers: tiers.length ? tiers : undefined,
            user_mode_rules: {
              ...(data.metadata?.user_mode_rules || {}),
              properties: {
                ...(data.metadata?.user_mode_rules?.properties || {}),
                size: { min_expertise: sizeMinExpertise },
                material: { min_expertise: materialMinExpertise },
                colour: { min_expertise: colourMinExpertise },
                custom_quantity: { min_expertise: customQtyMinExpertise },
              },
            },
          },
        }),
      })
      if (!res.ok) throw new Error("Failed to save product settings")
      setSavedMsg("Saved Softwave print settings.")
    } catch (err: any) {
      setSavedMsg(err.message || "Error saving settings")
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="rounded-lg border border-ui-border-base bg-ui-bg-base p-6 shadow-elevation-card-rest">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold text-ui-fg-base">
            Softwave Print & Custom Order Settings
          </h2>
          <p className="text-xs text-ui-fg-subtle">
            Configure minimum quantities, quote-only mode, responsible brand, and availability.
          </p>
        </div>
        <span className="rounded-md bg-ui-bg-subtle px-2 py-1 text-xs font-medium text-ui-fg-muted">
          {available ? "Available" : "Unavailable"}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-medium text-ui-fg-subtle">
            Minimum Order Quantity
          </label>
          <input
            type="number"
            min={1}
            value={minQuantity}
            onChange={(e) => setMinQuantity(e.target.value)}
            className="w-full rounded-md border border-ui-border-base bg-ui-bg-field px-3 py-2 text-sm text-ui-fg-base"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-ui-fg-subtle">
            Responsible Brand / Team
          </label>
          <select
            value={responsibleBrand}
            onChange={(e) => setResponsibleBrand(e.target.value)}
            className="w-full rounded-md border border-ui-border-base bg-ui-bg-field px-3 py-2 text-sm text-ui-fg-base"
          >
            <option value="Softwave Print">Softwave Print</option>
            <option value="Softwave Marketing">Softwave Marketing</option>
            <option value="Softwave Publishing">Softwave Publishing</option>
            <option value="Softwave Packaging">Softwave Packaging</option>
            <option value="Softwave Signage">Softwave Signage</option>
            <option value="Softwave Gifts">Softwave Gifts</option>
          </select>
        </div>

        <div className="md:col-span-2">
          <label className="mb-1 block text-xs font-medium text-ui-fg-subtle">
            Suggested Quantity Tiers (comma-separated, e.g. 100, 250, 500, 1000)
          </label>
          <input
            type="text"
            value={quantityTiers}
            onChange={(e) => setQuantityTiers(e.target.value)}
            placeholder="100, 250, 500, 1000"
            className="w-full rounded-md border border-ui-border-base bg-ui-bg-field px-3 py-2 text-sm text-ui-fg-base"
          />
        </div>

        <label className="flex items-center gap-2 text-sm text-ui-fg-base">
          <input
            type="checkbox"
            checked={isCustomQuote}
            onChange={(e) => setIsCustomQuote(e.target.checked)}
          />
          Custom job (mark as &ldquo;Quote required&rdquo; instead of standard LKR total)
        </label>

        <label className="flex items-center gap-2 text-sm text-ui-fg-base">
          <input
            type="checkbox"
            checked={available}
            onChange={(e) => setAvailable(e.target.checked)}
          />
          Available for customer ordering
        </label>

        <div className="md:col-span-2 mt-2 border-t border-ui-border-base pt-4">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-ui-fg-subtle mb-3">
            User Level Mode — Minimum Expertise to Show Property Directly
          </h3>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {[
              { label: "Size", value: sizeMinExpertise, setter: setSizeMinExpertise },
              { label: "Material", value: materialMinExpertise, setter: setMaterialMinExpertise },
              { label: "Colour", value: colourMinExpertise, setter: setColourMinExpertise },
              { label: "Custom Qty", value: customQtyMinExpertise, setter: setCustomQtyMinExpertise },
            ].map((field) => (
              <div key={field.label}>
                <label className="mb-1 block text-xs font-medium text-ui-fg-subtle">
                  {field.label}
                </label>
                <select
                  value={field.value}
                  onChange={(e) => field.setter(e.target.value)}
                  className="w-full rounded-md border border-ui-border-base bg-ui-bg-field px-2.5 py-1.5 text-xs text-ui-fg-base"
                >
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="pro">Print Pro</option>
                </select>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-4 flex items-center gap-3">
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="rounded-md bg-ui-button-inverted px-4 py-2 text-xs font-medium text-ui-fg-on-inverted hover:opacity-90 disabled:opacity-50"
        >
          {saving ? "Saving..." : "Save Print Settings"}
        </button>
        {savedMsg && <span className="text-xs text-ui-fg-subtle">{savedMsg}</span>}
      </div>
    </div>
  )
}

export const config = defineWidgetConfig({
  zone: "product.details.after",
})

export default ProductPrintConfigWidget
