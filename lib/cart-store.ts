"use client";

import { useEffect, useSyncExternalStore } from "react";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export type CartItem = {
  variantId: string;
  productId: string;
  slug: string;
  title: string;
  colorwayName: string;
  colorwayHex: string;
  imageUrl: string;
  size: number;
  priceIrt: number;
  quantity: number;
  maxStock: number;
};

type CartState = {
  items: CartItem[];
  isDrawerOpen: boolean;
  _hasHydrated: boolean;
  addItem: (item: Omit<CartItem, "quantity">, quantity?: number) => void;
  updateQuantity: (variantId: string, quantity: number) => void;
  removeItem: (variantId: string) => void;
  clearCart: () => void;
  openDrawer: () => void;
  closeDrawer: () => void;
  setHasHydrated: (value: boolean) => void;
  getSubtotalIrt: () => number;
  getTotalItems: () => number;
};

function clampQuantity(quantity: number, maxStock: number): number {
  return Math.min(Math.max(1, Math.floor(quantity)), Math.max(0, Math.floor(maxStock)));
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      isDrawerOpen: false,
      _hasHydrated: false,
      addItem: (item, quantity = 1) =>
        set((state) => {
          const maxStock = Math.max(0, Math.floor(item.maxStock));
          if (maxStock <= 0) return state;

          const existing = state.items.find((entry) => entry.variantId === item.variantId);
          if (existing) {
            const nextQty = clampQuantity(existing.quantity + Math.max(1, Math.floor(quantity)), maxStock);
            return {
              items: state.items.map((entry) =>
                entry.variantId === item.variantId
                  ? { ...entry, ...item, maxStock, quantity: nextQty }
                  : entry,
              ),
            };
          }

          return {
            items: [...state.items, { ...item, maxStock, quantity: clampQuantity(quantity, maxStock) }],
          };
        }),
      updateQuantity: (variantId, quantity) =>
        set((state) => {
          const item = state.items.find((entry) => entry.variantId === variantId);
          if (!item) return state;
          if (quantity <= 0) {
            return { items: state.items.filter((entry) => entry.variantId !== variantId) };
          }
          return {
            items: state.items.map((entry) =>
              entry.variantId === variantId
                ? { ...entry, quantity: clampQuantity(quantity, entry.maxStock) }
                : entry,
            ),
          };
        }),
      removeItem: (variantId) =>
        set((state) => ({ items: state.items.filter((entry) => entry.variantId !== variantId) })),
      clearCart: () => set({ items: [] }),
      openDrawer: () => set({ isDrawerOpen: true }),
      closeDrawer: () => set({ isDrawerOpen: false }),
      setHasHydrated: (value) => set({ _hasHydrated: value }),
      getSubtotalIrt: () =>
        get().items.reduce((sum, item) => sum + item.priceIrt * item.quantity, 0),
      getTotalItems: () => get().items.reduce((sum, item) => sum + item.quantity, 0),
    }),
    {
      name: "kafsh-tabriz-cart",
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      partialize: (state) => ({ items: state.items }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    },
  ),
);

const emptySubscribe = () => () => {};
let hydrationStarted = false;

function ensureCartHydration() {
  if (hydrationStarted || typeof window === "undefined") return;
  hydrationStarted = true;
  useCartStore.persist.onFinishHydration(() => {
    useCartStore.getState().setHasHydrated(true);
  });
  if (useCartStore.persist.hasHydrated()) {
    useCartStore.getState().setHasHydrated(true);
  } else {
    void useCartStore.persist.rehydrate();
  }
}

export function useCartHydration(): boolean {
  const hasHydrated = useCartStore((state) => state._hasHydrated);
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

  useEffect(() => {
    ensureCartHydration();
  }, []);

  return mounted && hasHydrated;
}
