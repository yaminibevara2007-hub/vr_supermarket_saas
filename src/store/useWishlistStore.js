import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { dedupeProducts, getProductIdentity, normalizeProduct } from "@/lib/models";

function normalizeWishlistItems(items) {
  return dedupeProducts(Array.isArray(items) ? items : []);
}

export const useWishlistStore = create(
  persist(
    (set, get) => ({
      items: [],
      hasHydrated: false,
      syncReady: false,

      setHydrated: (value) => set({ hasHydrated: value }),
      setSyncReady: (value) => set({ syncReady: value }),

      setItems: (items) => set({ items: normalizeWishlistItems(items) }),

      addItem: (product) => {
        const normalizedProduct = normalizeProduct(product);
        if (!normalizedProduct) return;

        const items = get().items;
        const identity = getProductIdentity(normalizedProduct);
        const exists = items.some((item) => getProductIdentity(item) === identity);
        if (exists) return;

        set({ items: [...items, normalizedProduct] });
      },

      removeItem: (productOrId) => {
        const identity = getProductIdentity(
          typeof productOrId === "object" ? productOrId : { id: productOrId, slug: productOrId }
        );

        set({
          items: get().items.filter((item) => getProductIdentity(item) !== identity),
        });
      },

      toggleWishlist: (product) => {
        const normalizedProduct = normalizeProduct(product);
        if (!normalizedProduct) return;

        const identity = getProductIdentity(normalizedProduct);
        const exists = get().items.some((item) => getProductIdentity(item) === identity);

        if (exists) {
          get().removeItem(normalizedProduct);
        } else {
          get().addItem(normalizedProduct);
        }
      },

      mergeItems: (items) => {
        set({
          items: normalizeWishlistItems([...get().items, ...(Array.isArray(items) ? items : [])]),
        });
      },

      isInWishlist: (productOrId) => {
        const identity = getProductIdentity(
          typeof productOrId === "object" ? productOrId : { id: productOrId, slug: productOrId }
        );

        return get().items.some((item) => getProductIdentity(item) === identity);
      },

      clearWishlist: () => set({ items: [] }),
    }),
    {
      name: "vr-wishlist-storage",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ items: state.items }),
      onRehydrateStorage: () => (state) => {
        state?.setHydrated(true);
      },
    }
  )
);
