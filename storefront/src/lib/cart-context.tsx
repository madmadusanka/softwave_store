"use client"

import React, { createContext, useContext, useEffect, useState } from "react"
import { AppliedPromotion, previewPromotions } from "./api"

export interface UploadedArtworkFile {
  name: string
  url: string
  size: number
  type?: string
}

export interface CartLineItem {
  lineId: string
  product_id: string
  product_title: string
  handle: string
  image?: string
  variant_id?: string
  variant_title?: string
  quantity: number
  min_quantity: number
  unit_price_lkr: number
  is_custom_quote: boolean
  responsible_brand: string
  options: Record<string, string>
  personalisation_text?: string
  artwork_status: "has_artwork" | "needs_design_support"
  artwork_notes?: string
  artwork_files?: UploadedArtworkFile[]
  reference_files?: UploadedArtworkFile[]
}

interface CartContextValue {
  items: CartLineItem[]
  addItem: (item: Omit<CartLineItem, "lineId">) => void
  updateItem: (lineId: string, item: Omit<CartLineItem, "lineId">) => void
  removeItem: (lineId: string) => void
  clearCart: () => void
  totalItemsCount: number
  standardSubtotalLkr: number
  hasCustomItems: boolean
  promoCode: string
  appliedPromotions: AppliedPromotion[]
  discountTotalLkr: number
  finalSubtotalLkr: number
  promoLoading: boolean
  promoError: string
  applyPromoCode: (code: string) => Promise<boolean>
  removePromoCode: () => void
}

const CartContext = createContext<CartContextValue | null>(null)
const STORAGE_KEY = "softwave_cart_v2"
const PROMO_STORAGE_KEY = "softwave_promo_v1"

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartLineItem[]>([])
  const [promoCode, setPromoCode] = useState<string>("")
  const [appliedPromotions, setAppliedPromotions] = useState<AppliedPromotion[]>([])
  const [discountTotalLkr, setDiscountTotalLkr] = useState<number>(0)
  const [promoLoading, setPromoLoading] = useState<boolean>(false)
  const [promoError, setPromoError] = useState<string>("")
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (raw) setItems(JSON.parse(raw))
      const savedPromo = localStorage.getItem(PROMO_STORAGE_KEY)
      if (savedPromo) setPromoCode(savedPromo)
    } catch {
      // ignore storage errors
    }
    setHydrated(true)
  }, [])

  useEffect(() => {
    if (!hydrated) return
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
    } catch {
      // ignore storage errors
    }
  }, [items, hydrated])

  useEffect(() => {
    if (!hydrated) return
    try {
      if (promoCode) {
        localStorage.setItem(PROMO_STORAGE_KEY, promoCode)
      } else {
        localStorage.removeItem(PROMO_STORAGE_KEY)
      }
    } catch {
      // ignore storage errors
    }
  }, [promoCode, hydrated])

  const totalItemsCount = items.length
  const standardSubtotalLkr = items.reduce(
    (sum, i) => sum + (i.is_custom_quote ? 0 : i.unit_price_lkr * i.quantity),
    0
  )
  const hasCustomItems = items.some((i) => i.is_custom_quote)

  // Re-evaluate automatic & entered promotions whenever items or promoCode change
  useEffect(() => {
    if (!hydrated) return

    const standardItems = items.filter(
      (i) => !i.is_custom_quote && i.unit_price_lkr > 0
    )

    if (standardItems.length === 0) {
      setAppliedPromotions([])
      setDiscountTotalLkr(0)
      setPromoError(
        promoCode
          ? "Add a standard LKR priced item to apply a promo code."
          : ""
      )
      return
    }

    let cancelled = false
    setPromoLoading(true)

    previewPromotions({
      items: items.map((i) => ({
        line_id: i.lineId,
        product_id: i.product_id,
        variant_id: i.variant_id,
        quantity: i.quantity,
        unit_price_lkr: i.unit_price_lkr,
        is_custom_quote: i.is_custom_quote,
      })),
      promo_codes: promoCode ? [promoCode] : [],
    })
      .then((res) => {
        if (cancelled) return
        setAppliedPromotions(res.applied_promotions || [])
        setDiscountTotalLkr(res.discount_total_lkr || 0)
        if (res.rejected_codes && res.rejected_codes.length > 0) {
          setPromoError(res.rejected_codes[0].reason)
        } else {
          setPromoError("")
        }
      })
      .catch(() => {
        if (cancelled) return
        setAppliedPromotions([])
        setDiscountTotalLkr(0)
        if (promoCode) {
          setPromoError("Could not verify promo code right now.")
        }
      })
      .finally(() => {
        if (!cancelled) setPromoLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [items, promoCode, hydrated])

  const addItem = (item: Omit<CartLineItem, "lineId">) => {
    const lineId = `line_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`
    setItems((prev) => [...prev, { ...item, lineId }])
  }

  const updateItem = (lineId: string, item: Omit<CartLineItem, "lineId">) => {
    setItems((prev) =>
      prev.map((existing) =>
        existing.lineId === lineId ? { ...item, lineId } : existing
      )
    )
  }

  const removeItem = (lineId: string) => {
    setItems((prev) => prev.filter((i) => i.lineId !== lineId))
  }

  const clearCart = () => {
    setItems([])
    setPromoCode("")
    setAppliedPromotions([])
    setDiscountTotalLkr(0)
    setPromoError("")
  }

  const applyPromoCode = async (rawCode: string): Promise<boolean> => {
    const cleaned = rawCode.trim()
    if (!cleaned) {
      setPromoError("Please enter a promo code.")
      return false
    }

    setPromoLoading(true)
    setPromoError("")
    try {
      const res = await previewPromotions({
        items: items.map((i) => ({
          line_id: i.lineId,
          product_id: i.product_id,
          variant_id: i.variant_id,
          quantity: i.quantity,
          unit_price_lkr: i.unit_price_lkr,
          is_custom_quote: i.is_custom_quote,
        })),
        promo_codes: [cleaned],
      })

      if (res.rejected_codes && res.rejected_codes.length > 0) {
        setPromoError(res.rejected_codes[0].reason)
        return false
      }

      setPromoCode(cleaned)
      setAppliedPromotions(res.applied_promotions || [])
      setDiscountTotalLkr(res.discount_total_lkr || 0)
      return true
    } catch (err) {
      setPromoError(
        err instanceof Error ? err.message : "Could not apply promo code."
      )
      return false
    } finally {
      setPromoLoading(false)
    }
  }

  const removePromoCode = () => {
    setPromoCode("")
    setPromoError("")
  }

  const finalSubtotalLkr = Math.max(0, standardSubtotalLkr - discountTotalLkr)

  return (
    <CartContext.Provider
      value={{
        items,
        addItem,
        updateItem,
        removeItem,
        clearCart,
        totalItemsCount,
        standardSubtotalLkr,
        hasCustomItems,
        promoCode,
        appliedPromotions,
        discountTotalLkr,
        finalSubtotalLkr,
        promoLoading,
        promoError,
        applyPromoCode,
        removePromoCode,
      }}
    >
      {children}
    </CartContext.Provider>
  )
}

export function useCart() {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error("useCart must be used within CartProvider")
  return ctx
}
