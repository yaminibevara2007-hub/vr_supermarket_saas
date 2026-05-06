"use client";

import Image from "next/image";
import { useState } from "react";
import { ShoppingBasket } from "lucide-react";

/**
 * SafeImage - Product Image Component
 *
 * Displays product images from any source:
 * - Local uploads (/uploads/...)
 * - External URLs (any https/http domain)
 * - Falls back to a category-specific placeholder on error
 */
export default function SafeImage({
  src,
  alt,
  category = "groceries",
  fill,
  sizes,
  className,
  priority = false,
  ...props
}) {
  const [imgSrc, setImgSrc] = useState(src || null);
  const [isError, setIsError] = useState(false);

  // Category-specific fallback images (Unsplash, always available)
  const categoryFallbacks = {
    fruits:          "https://images.unsplash.com/photo-1610832958506-aa56368176cf?auto=format&fit=crop&q=80&w=800",
    vegetables:      "https://images.unsplash.com/photo-1566385101042-1a0aa0c12e8c?auto=format&fit=crop&q=80&w=800",
    dairy:           "https://images.unsplash.com/photo-1628088062854-d1870b4553da?auto=format&fit=crop&q=80&w=800",
    bakery:          "https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&q=80&w=800",
    snacks:          "https://images.unsplash.com/photo-1599490659213-e2b9527bd087?auto=format&fit=crop&q=80&w=800",
    beverages:       "https://images.unsplash.com/photo-1544787210-2211d247156e?auto=format&fit=crop&q=80&w=800",
    groceries:       "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&q=80&w=800",
    chocolates:      "https://images.unsplash.com/photo-1481391319762-47dff72954d9?auto=format&fit=crop&q=80&w=800",
    "personal-care": "https://images.unsplash.com/photo-1556228578-8c89e6adf883?auto=format&fit=crop&q=80&w=800",
    household:       "https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&q=80&w=800",
  };

  const fallback = categoryFallbacks[category] || categoryFallbacks.groceries;

  const handleError = () => {
    if (imgSrc !== fallback) {
      setImgSrc(fallback);
    } else {
      setIsError(true);
    }
  };

  const finalSizes = fill && !sizes
    ? "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
    : sizes;

  // Show placeholder if no src or permanent error
  if (isError || !imgSrc) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gray-50 border border-gray-100 ${className} ${
          fill ? "absolute inset-0" : "w-full h-full min-h-[160px] rounded-2xl"
        }`}
      >
        <ShoppingBasket size={32} className="text-[#1a6b3c] opacity-20 mb-2" />
        <span className="text-[10px] font-black text-[#1a6b3c] opacity-40 uppercase tracking-widest px-4 text-center">
          {alt || category}
        </span>
      </div>
    );
  }

  return (
    <Image
      key={imgSrc}
      src={imgSrc}
      alt={alt || "Product"}
      fill={fill}
      sizes={finalSizes}
      className={`${className} transition-opacity duration-300`}
      priority={priority}
      onError={handleError}
      loading={priority ? undefined : "lazy"}
      // Always unoptimized — allows any URL (local uploads, external, etc.)
      // This is safe because only the admin can add/change product images
      unoptimized={true}
      {...props}
    />
  );
}
