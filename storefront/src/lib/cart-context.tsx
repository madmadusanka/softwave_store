"use client"

import React, { createContext, useContext, useEffect, useState } from "react"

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
}

const CartContext = createContext<CartContextValue | null>(null)
const STORAGE_KEY = "softwave_cart_v2"

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartLineItem[]>([])
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (raw) setItems(JSON.parse(raw))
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

  const clearCart = () => setItems([])

  const totalItemsCount = items.length
  const standardSubtotalLkr = items.reduce(
    (sum, i) => sum + (i.is_custom_quote ? 0 : i.unit_price_lkr * i.quantity),
    0
  )
  const hasCustomItems = items.some((i) => i.is_custom_quote)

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
