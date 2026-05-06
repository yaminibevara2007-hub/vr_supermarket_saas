import { create } from "zustand";
import { persist } from "zustand/middleware";

export const useInstantCheckoutStore = create(
  persist(
    (set) => ({
      instantCheckoutItem: null,
      setInstantCheckoutItem: (item) => set({ instantCheckoutItem: item }),
      clearInstantCheckoutItem: () => set({ instantCheckoutItem: null }),
    }),
    {
      name: "vr-instant-checkout-storage",
    }
  )
);
