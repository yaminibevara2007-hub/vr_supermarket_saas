import { create } from "zustand";

/**
 * useAnnouncementStore
 * 
 * Manages the state of home page announcements.
 * Note: Data is fetched only when the Home page mounts, 
 * avoiding global overhead.
 */
export const useAnnouncementStore = create((set) => ({
  announcements: [],
  loading: false,
  error: null,
  hasFetched: false,

  setAnnouncements: (data) => set({ announcements: data, hasFetched: true }),
  
  fetchAnnouncements: async () => {
    // Prevent re-fetching if data already exists to save bandwidth
    // unless explicitly cleared.
    const { hasFetched } = useAnnouncementStore.getState();
    if (hasFetched) return;

    set({ loading: true, error: null });
    try {
      const response = await fetch("/api/admin/announcements", { cache: "no-store" });
      const json = await response.json();
      
      if (json.success) {
        // Filter only active announcements for the storefront
        const activeOnes = (json.data || []).filter(a => a.isActive);
        set({ announcements: activeOnes, loading: false, hasFetched: true });
      } else {
        throw new Error(json.error || "Failed to load announcements");
      }
    } catch (err) {
      console.error("[ANNOUNCEMENT_STORE_ERROR]", err);
      set({ error: err.message, loading: false });
    }
  },
}));
