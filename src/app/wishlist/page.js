"use client";

import Link from "next/link";
import { Heart, Search, Loader2, ShoppingCart, Trash2 } from "lucide-react";
import ErrorBoundary from "@/components/ErrorBoundary";
import SafeImage from "@/components/SafeImage";
import { useWishlistStore } from "@/store/useWishlistStore";
import { useCartStore } from "@/store/useCartStore";
import { useRouter } from "next/navigation";

function WishlistPage() {
  const router = useRouter();
  const items = useWishlistStore((state) => state.items);
  const hasHydrated = useWishlistStore((state) => state.hasHydrated);
  const removeItem = useWishlistStore((state) => state.removeItem);
  const addItem = useCartStore((state) => state.addItem);
  const safeItems = items || [];

  if (!hasHydrated) {
    return (
      <div className="bg-gray-50 min-h-screen flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="animate-spin text-[#1a6b3c] mx-auto mb-4" size={34} />
          <p className="text-gray-500">Loading your wishlist...</p>
        </div>
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <div className="bg-gray-50 min-h-screen py-12">
        <div className="container mx-auto px-4 lg:px-8 max-w-7xl">
          <div className="flex justify-between items-center mb-8 gap-4">
            <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
              <Heart className="text-red-500 fill-red-500" size={28} /> My Wishlist
            </h1>
            <span className="text-sm font-medium text-gray-500 bg-white px-3 py-1 rounded-full border border-gray-200">
              {safeItems.length} {safeItems.length === 1 ? "item" : "items"}
            </span>
          </div>

          {safeItems.length === 0 ? (
            <div className="bg-white border border-gray-200 rounded-xl py-24 px-4 flex flex-col items-center justify-center shadow-sm text-center">
              <div className="w-24 h-24 bg-gray-50 rounded-full flex items-center justify-center text-gray-300 mb-6 border border-gray-100">
                <Heart size={48} />
              </div>
              <h2 className="text-2xl font-bold text-gray-900 mb-3">Your wishlist is empty.</h2>
              <p className="text-gray-500 mb-8 max-w-md">
                Save items you love for later. Your favourites stay with you as a guest and sync to your account after sign-in.
              </p>
              <Link
                href="/search"
                className="bg-[#1a6b3c] hover:bg-[#14532d] text-white px-8 py-3.5 rounded-md font-bold transition-colors shadow-sm inline-flex items-center gap-2"
              >
                <Search size={18} /> Browse Products
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {safeItems.map((product) => (
                <div key={product.id} className="bg-white rounded-2xl border border-gray-200 shadow-sm p-4 md:p-5">
                  <div className="flex flex-col md:flex-row gap-5 md:items-center">
                    <button
                      type="button"
                      onClick={() => router.push(`/product/${product.slug || product.id}`)}
                      className="w-full md:w-28 h-28 relative rounded-xl overflow-hidden bg-gray-50 border border-gray-100 shrink-0"
                    >
                      <SafeImage src={product.image} alt={product.name} category={product.category} fill className="object-cover" />
                    </button>

                    <div className="flex-1 min-w-0">
                      <p className="text-[11px] uppercase tracking-wide text-gray-400 font-semibold mb-1">{product.category}</p>
                      <Link href={`/product/${product.slug || product.id}`} className="text-lg font-bold text-gray-900 hover:text-[#1a6b3c] transition-colors">
                        {product.name}
                      </Link>
                      <p className="text-sm text-gray-500 mt-1">{product.unit}</p>
                      <div className="flex items-center gap-3 mt-3">
                        <span className="text-2xl font-bold text-[#1a6b3c]">₹{product.price}</span>
                        {product.oldPrice && <span className="text-sm text-gray-400 line-through">₹{product.oldPrice}</span>}
                      </div>
                      <p className={`text-sm font-medium mt-2 ${product.inStock ? "text-green-600" : "text-red-500"}`}>
                        {product.inStock ? "Available to order" : "Currently out of stock"}
                      </p>
                    </div>

                    <div className="flex flex-col sm:flex-row md:flex-col gap-3 md:w-52">
                      <button
                        type="button"
                        onClick={() => addItem(product, 1)}
                        disabled={!product.inStock}
                        className={`px-4 py-3 rounded-xl font-semibold flex items-center justify-center gap-2 transition-colors ${
                          product.inStock
                            ? "bg-[#1a6b3c] text-white hover:bg-[#14532d]"
                            : "bg-gray-100 text-gray-400 cursor-not-allowed"
                        }`}
                      >
                        <ShoppingCart size={18} /> Move to cart
                      </button>
                      <button
                        type="button"
                        onClick={() => removeItem(product)}
                        className="px-4 py-3 rounded-xl font-semibold flex items-center justify-center gap-2 bg-white border border-gray-200 text-gray-700 hover:bg-gray-50 transition-colors"
                      >
                        <Trash2 size={18} /> Remove
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </ErrorBoundary>
  );
}

export default WishlistPage;
