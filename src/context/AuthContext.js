"use client";

import { createContext, useContext, useEffect, Suspense, useRef } from "react";
import { useSession, signOut as nextAuthSignOut, SessionProvider } from "next-auth/react";
import { useRouter, usePathname } from "next/navigation";
import { useWishlistStore } from "@/store/useWishlistStore";
import { useCartStore } from "@/store/useCartStore";
import { dedupeProducts } from "@/lib/models";

const AuthContext = createContext({
  user: null,
  session: null,
  isLoading: true,
  signOut: async () => {},
});

/**
 * Internal Auth Provider Logic
 */
const AuthProviderInner = ({ children }) => {
  const { data: session, status } = useSession();
  const user = session?.user || null;
  const isLoading = status === "loading";
  const router = useRouter();

  const signOut = async () => {
    useWishlistStore.getState().clearWishlist();
    useCartStore.getState().clearCart();
    localStorage.removeItem("vr-cart-storage");
    localStorage.removeItem("vr-wishlist-storage");
    sessionStorage.clear();

    await nextAuthSignOut({ redirect: false });
    router.push("/");
    router.refresh();
  };

  return (
    <AuthContext.Provider value={{ user, session, isLoading, signOut }}>
      <WishlistSync user={user} />
      {children}
    </AuthContext.Provider>
  );
};

const WishlistSync = ({ user }) => {
  const items = useWishlistStore((state) => state.items);
  const hasHydrated = useWishlistStore((state) => state.hasHydrated);
  const syncReady = useWishlistStore((state) => state.syncReady);
  const setItems = useWishlistStore((state) => state.setItems);
  const setSyncReady = useWishlistStore((state) => state.setSyncReady);
  const initialSyncRef = useRef(false);
  const saveTimerRef = useRef(null);

  useEffect(() => {
    if (!hasHydrated) return;

    if (!user?.email) {
      initialSyncRef.current = false;
      setSyncReady(false);
      return;
    }

    let active = true;

    async function bootstrapWishlist() {
      try {
        const response = await fetch("/api/user/wishlist", { cache: "no-store" });
        const json = await response.json().catch(() => ({}));

        if (!response.ok) {
          throw new Error(json.message || json.error || "Failed to load wishlist");
        }

        const remoteItems = Array.isArray(json.data) ? json.data : [];
        const mergedItems = dedupeProducts([...remoteItems, ...items]);

        if (!active) return;
        setItems(mergedItems);

        if (JSON.stringify(mergedItems) !== JSON.stringify(remoteItems)) {
          await fetch("/api/user/wishlist", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ items: mergedItems }),
          });
        }
      } catch (error) {
        console.error("[WISHLIST_BOOTSTRAP_ERROR]", error);
      } finally {
        if (active) {
          initialSyncRef.current = true;
          setSyncReady(true);
        }
      }
    }

    bootstrapWishlist();

    return () => {
      active = false;
    };
  }, [hasHydrated, user?.email]);

  useEffect(() => {
    if (!hasHydrated || !user?.email || !syncReady || !initialSyncRef.current) {
      return;
    }

    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
    }

    saveTimerRef.current = setTimeout(async () => {
      try {
        await fetch("/api/user/wishlist", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ items }),
        });
      } catch (error) {
        console.error("[WISHLIST_SAVE_ERROR]", error);
      }
    }, 250);

    return () => {
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
      }
    };
  }, [items, hasHydrated, user?.email, syncReady]);

  return null;
};

/**
 * Global Auth Provider
 * 
 * Replaces legacy Auth with NextAuth + MongoDB.
 */
export const AuthProvider = ({ children }) => {
  return (
    <SessionProvider>
      <AuthProviderInner>
        {children}
      </AuthProviderInner>
    </SessionProvider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};

/**
 * Higher-Order Component for Route Protection
 */
export const withAuth = (Component, options = { adminOnly: false }) => {
  return function ProtectedComponent(props) {
    return (
      <Suspense fallback={
        <div className="min-h-screen flex flex-col items-center justify-center bg-white">
          <div className="w-10 h-10 border-4 border-[#1a6b3c] border-t-transparent rounded-full animate-spin"></div>
          <p className="mt-4 text-xs font-bold text-gray-400 uppercase tracking-widest">Verifying Session</p>
        </div>
      }>
        <ProtectedComponentInner {...props} options={options} Component={Component} />
      </Suspense>
    );
  };
};

/**
 * Internal component that uses useSearchParams
 */
const ProtectedComponentInner = ({ options, Component, ...props }) => {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!isLoading) {
      if (!user) {
        const currentQuery = typeof window !== "undefined" ? window.location.search.replace("?", "") : "";
        const redirectUrl = encodeURIComponent(`${pathname}${currentQuery ? `?${currentQuery}` : ""}`);
        router.push(`/login?next=${redirectUrl}`);
      } else if (options.adminOnly && user.role !== 'admin') {
        router.push("/");
      }
    }
  }, [user, isLoading, router, pathname, options.adminOnly]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-white">
        <div className="w-10 h-10 border-4 border-[#1a6b3c] border-t-transparent rounded-full animate-spin"></div>
        <p className="mt-4 text-xs font-bold text-gray-400 uppercase tracking-widest">Verifying Session</p>
      </div>
    );
  }

  if (!user) return null;

  return <Component {...props} />;
};
