import { create } from "zustand";
import { persist } from "zustand/middleware";
import { getCoordinates, fetchAddress } from "@/services/locationService";

/**
 * useLocationStore
 * 
 * Global state for user's delivery address and GPS coordinates.
 * Includes persistence to localStorage for better UX on revisit.
 */
export const useLocationStore = create(
  persist(
    (set, get) => ({
      // State
      address: "",
      city: "",
      state: "",
      postcode: "",
      coords: null, // { lat, lon }
      loading: false,
      error: null,

      // Actions
      setAddress: (address) => set({ address }),
      
      clearError: () => set({ error: null }),

      detectLocation: async () => {
        set({ loading: true, error: null });
        
        try {
          // 1. Get GPS Coords
          const coordinates = await getCoordinates();
          
          // 2. Reverse Geocode
          const locationData = await fetchAddress(coordinates.lat, coordinates.lon);
          
          // 3. Update State
          set({
            address: locationData.fullAddress,
            city: locationData.city,
            state: locationData.state,
            postcode: locationData.postcode,
            coords: { lat: coordinates.lat, lon: coordinates.lon },
            loading: false,
            error: null
          });
          
          return locationData;
        } catch (err) {
          let errorMessage = "Unable to fetch address. Please try manual entry.";
          
          if (err.message === "PERMISSION_DENIED") {
            errorMessage = "Location access denied. Please enable it in browser settings.";
          } else if (err.message === "SECURE_CONTEXT_REQUIRED") {
            errorMessage = "Location features require a secure HTTPS connection.";
          } else if (err.message === "TIMEOUT") {
            errorMessage = "Location request timed out. Please try again.";
          }
          
          set({ error: errorMessage, loading: false });
          throw new Error(errorMessage);
        }
      },

      resetLocation: () => set({
        address: "",
        city: "",
        state: "",
        postcode: "",
        coords: null,
        error: null
      })
    }),
    {
      name: "vr-location-storage", // localStorage key
      partialize: (state) => ({ 
        address: state.address, 
        city: state.city, 
        state: state.state, 
        postcode: state.postcode 
      }),
    }
  )
);
