"use client";

import { ShoppingCart, Star, Heart, CheckCircle2, AlertCircle, Zap } from "lucide-react";
import { useCartStore } from "@/store/useCartStore";
import { useInstantCheckoutStore } from "@/store/useInstantCheckoutStore";
import { useWishlistStore } from "@/store/useWishlistStore";
import SafeImage from "./SafeImage";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function ProductCard({ product }) {
  const router = useRouter();
  const addItem = useCartStore((state) => state.addItem);
  const setInstantCheckoutItem = useInstantCheckoutStore((state) => state.setInstantCheckoutItem);
  const { toggleWishlist, isInWishlist } = useWishlistStore();

  if (!product) return null;

  const { id, name, price, unit, image, inStock, oldPrice, slug, category, offerPercentage } = product;
  const isFavourite = isInWishlist(product);
  const productUrl = `/product/${slug || id}`;
 
  const handleAddToCart = (e) => {
    e.preventDefault();
    e.stopPropagation();
    addItem(product, 1);
  };
 
  const handleToggleWishlist = (e) => {
    e.preventDefault();
    e.stopPropagation();
    toggleWishlist(product);
  };
 
  const handleBuyNow = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!inStock) return;
    setInstantCheckoutItem({ ...product, quantity: 1 });
    router.push("/checkout?mode=buy-now");
  };
 
  const discount = offerPercentage > 0 ? offerPercentage : null;
 
  return (
    <Link
      href={productUrl}
      className="group bg-white border border-gray-200 rounded-xl overflow-hidden hover:shadow-xl transition-all duration-300 flex flex-col h-full relative cursor-pointer active:scale-[0.98]"
    >
      <button
        type="button"
        onClick={handleToggleWishlist}
        className={`absolute top-3 right-3 z-10 w-8 h-8 rounded-full flex items-center justify-center transition-all shadow-sm ${
          isFavourite
            ? "bg-red-50 text-red-500 scale-110"
            : "bg-white/80 backdrop-blur-sm text-gray-400 hover:text-red-500"
        }`}
        aria-label={isFavourite ? "Remove from wishlist" : "Add to wishlist"}
      >
        <Heart size={18} fill={isFavourite ? "currentColor" : "none"} />
      </button>
 
      {discount && (
        <div className="absolute top-3 left-3 z-10 bg-orange-500 text-white text-[10px] font-bold px-2 py-1 rounded shadow-sm">
          {discount}% OFF
        </div>
      )}

      <div className="relative aspect-square overflow-hidden bg-gray-50">
        <SafeImage
          src={image}
          alt={name}
          category={category}
          fill
          className="object-cover group-hover:scale-105 transition-transform duration-500"
          priority={false}
        />
        {!inStock && (
          <div className="absolute inset-0 bg-white/60 backdrop-blur-[1px] flex items-center justify-center p-4">
            <span className="bg-gray-800 text-white text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1.5 shadow-md">
              <AlertCircle size={12} /> Out of Stock
            </span>
          </div>
        )}
      </div>

      <div className="p-4 flex flex-col flex-grow">
        <div className="flex items-center gap-1 mb-1.5">
          {[...Array(5)].map((_, i) => (
            <Star key={i} size={12} className={i < 4 ? "text-yellow-400 fill-yellow-400" : "text-gray-200 fill-gray-200"} />
          ))}
          <span className="text-[10px] text-gray-400 font-medium ml-1">(120)</span>
        </div>

        <p className="text-[11px] uppercase tracking-wide text-gray-400 font-semibold mb-1">{category}</p>
        <h3 className="font-bold text-gray-900 text-sm mb-1 line-clamp-1 group-hover:text-[#1a6b3c] transition-colors">{name}</h3>
        <p className="text-xs text-gray-500 mb-3">{unit}</p>

        <div className="mt-auto">
          <div className="flex items-center gap-2 mb-3">
            <span className="text-lg font-bold text-gray-900">₹{price}</span>
            {oldPrice && (
              <span className="text-sm text-gray-400 line-through">₹{oldPrice}</span>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleAddToCart}
              disabled={!inStock}
              className={`py-2.5 rounded-lg flex items-center justify-center gap-2 text-sm font-bold transition-all ${
                inStock
                  ? "bg-[#1a6b3c] text-white hover:bg-[#14532d] shadow-sm active:scale-[0.98]"
                  : "bg-gray-100 text-gray-400 cursor-not-allowed"
              }`}
            >
              {inStock ? (
                <>
                  <ShoppingCart size={16} /> Add
                </>
              ) : (
                "Sold Out"
              )}
            </button>
            <button
              type="button"
              onClick={handleBuyNow}
              disabled={!inStock}
              className={`py-2.5 rounded-lg flex items-center justify-center gap-2 text-sm font-bold transition-all ${
                inStock
                  ? "bg-orange-500 text-white hover:bg-orange-600 shadow-sm active:scale-[0.98]"
                  : "bg-gray-100 text-gray-400 cursor-not-allowed"
              }`}
            >
              <Zap size={16} /> Buy Now
            </button>
          </div>
        </div>
      </div>

      <div className="absolute bottom-20 left-4 right-4 translate-y-10 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-300 pointer-events-none">
        <div className="bg-white/95 backdrop-blur shadow-xl border border-gray-100 rounded-lg p-2 text-[10px] font-bold text-[#1a6b3c] flex items-center justify-center gap-1">
          <CheckCircle2 size={12} /> EXPRESS DELIVERY
        </div>
      </div>
    </Link>
  );
}
