"use client";

import { use, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ChevronLeft,
  ShoppingCart,
  Heart,
  Star,
  ShieldCheck,
  Truck,
  AlertCircle,
  CheckCircle2,
  Minus,
  Plus,
  Zap,
  Share2,
  Copy,
  Mail,
  MessageCircle,
  Check,
  ChevronRight,
} from "lucide-react";
import SafeImage from "@/components/SafeImage";
import ErrorBoundary from "@/components/ErrorBoundary";
import ProductCard from "@/components/ProductCard";
import { useCartStore } from "@/store/useCartStore";
import { useInstantCheckoutStore } from "@/store/useInstantCheckoutStore";
import { useWishlistStore } from "@/store/useWishlistStore";
import { dedupeProducts, normalizeProduct } from "@/lib/models";

export default function ProductDetailPage({ params }) {
  const { slug } = use(params);
  const router = useRouter();
  const [product, setProduct] = useState(null);
  const [relatedProducts, setRelatedProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);
  const [selectedUnit, setSelectedUnit] = useState("");
  const [showShareMenu, setShowShareMenu] = useState(false);
  const [copyDone, setCopyDone] = useState(false);
  const shareMenuRef = useRef(null);

  const addItem = useCartStore((state) => state.addItem);
  const setInstantCheckoutItem = useInstantCheckoutStore((state) => state.setInstantCheckoutItem);
  const { toggleWishlist, isInWishlist } = useWishlistStore();

  useEffect(() => {
    function handleClickOutside(event) {
      if (shareMenuRef.current && !shareMenuRef.current.contains(event.target)) {
        setShowShareMenu(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    let active = true;

    async function loadProduct() {
      try {
        setLoading(true);

        const response = await fetch(`/api/products/${slug}`, { cache: "no-store" });
        const json = await response.json().catch(() => ({}));

        if (!response.ok) {
          throw new Error(json.message || json.error || "Failed to load product");
        }

        if (active) {
          setProduct(normalizeProduct(json.data));
        }
      } catch (error) {
        console.error("[PRODUCT_PAGE_ERROR]", error);
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadProduct();

    return () => {
      active = false;
    };
  }, [slug]);

  useEffect(() => {
    let active = true;

    async function loadRelatedProducts() {
      if (!product?.category) return;

      try {
        const response = await fetch(
          `/api/products?category=${encodeURIComponent(product.category)}&relatedTo=${encodeURIComponent(product.slug || product.id)}&limit=4`,
          { cache: "no-store" }
        );
        const json = await response.json().catch(() => ({}));
        const items = Array.isArray(json.data) ? json.data : [];

        if (active) {
          setRelatedProducts(dedupeProducts(items).slice(0, 4));
        }
      } catch (error) {
        console.error("[RELATED_PRODUCTS_ERROR]", error);
      }
    }

    loadRelatedProducts();

    return () => {
      active = false;
    };
  }, [product?.category, product?.slug, product?.id]);

  useEffect(() => {
    if (product && !selectedUnit) {
      setSelectedUnit(product.unit);
    }
  }, [product, selectedUnit]);

  // Price calculation helper
  const calculateDisplayPrice = (basePrice, baseUnit, targetUnit) => {
    if (!baseUnit || !targetUnit || baseUnit === targetUnit) return basePrice;

    const parse = (u) => {
      const match = u.match(/(\d+)\s*(kg|g|pcs|unit|l|ml)/i);
      if (!match) return { val: 1, type: u.toLowerCase() };
      return { val: parseFloat(match[1]), type: match[2].toLowerCase() };
    };

    const b = parse(baseUnit);
    const t = parse(targetUnit);

    if (b.type === t.type) {
      return (basePrice / b.val) * t.val;
    }

    // Handle kg/g conversion
    if (b.type === "kg" && t.type === "g") {
      return (basePrice / (b.val * 1000)) * t.val;
    }
    if (b.type === "g" && t.type === "kg") {
      return (basePrice / b.val) * (t.val * 1000);
    }

    // Handle l/ml conversion
    if (b.type === "l" && t.type === "ml") {
      return (basePrice / (b.val * 1000)) * t.val;
    }
    if (b.type === "ml" && t.type === "l") {
      return (basePrice / b.val) * (t.val * 1000);
    }

    return basePrice;
  };

  const currentPrice = useMemo(() => {
    if (!product) return 0;
    return Math.round(calculateDisplayPrice(product.price, product.unit, selectedUnit));
  }, [product, selectedUnit]);

  const currentOldPrice = useMemo(() => {
    if (!product || !product.oldPrice) return null;
    return Math.round(calculateDisplayPrice(product.oldPrice, product.unit, selectedUnit));
  }, [product, selectedUnit]);

  const isFavourite = product ? isInWishlist(product) : false;
  const discount = product?.offerPercentage > 0 ? product.offerPercentage : null;
  const stockLabel = product?.inStock
    ? product.stock > 0
      ? `${product.stock} in stock`
      : "Available now"
    : "Out of stock";

  const description = useMemo(() => {
    if (product?.description) return product.description;
    if (!product?.name) return "";
    return `Premium ${product.name.toLowerCase()} sourced for everyday freshness, dependable quality, and quick doorstep delivery.`;
  }, [product]);

  const handleBuyNow = () => {
    if (!product?.inStock) return;
    setInstantCheckoutItem({
      ...product,
      unit: selectedUnit,
      price: currentPrice,
      oldPrice: currentOldPrice,
      quantity,
    });
    router.push("/checkout?mode=buy-now");
  };

  const handleAddToCart = () => {
    if (!product?.inStock) return;
    addItem(
      {
        ...product,
        unit: selectedUnit,
        price: currentPrice,
        oldPrice: currentOldPrice,
      },
      quantity
    );
  };

  const handleShare = async () => {
    const productUrl = `${window.location.origin}/product/${product.slug || product.id}`;

    if (navigator.share) {
      try {
        await navigator.share({
          title: product.name,
          text: `${product.name} • ₹${currentPrice}`,
          url: productUrl,
        });
        return;
      } catch (error) {
        if (error?.name === "AbortError") return;
      }
    }

    setShowShareMenu((current) => !current);
  };

  const handleCopyLink = async () => {
    const productUrl = `${window.location.origin}/product/${product.slug || product.id}`;
    await navigator.clipboard.writeText(productUrl);
    setCopyDone(true);
    setTimeout(() => setCopyDone(false), 1800);
    setShowShareMenu(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-white">
        <div className="w-10 h-10 border-4 border-[#1a6b3c] border-t-transparent rounded-full animate-spin"></div>
        <p className="mt-4 text-xs font-bold text-gray-400 uppercase tracking-widest">Loading Product</p>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 px-6 text-center">
        <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center text-gray-300 mb-6">
          <AlertCircle size={40} />
        </div>
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Item not found</h1>
        <p className="text-gray-500 mb-8 max-w-xs">We could not find the product you were looking for.</p>
        <Link href="/search" className="bg-[#1a6b3c] text-white px-10 py-3.5 rounded-xl font-bold shadow-lg">
          Browse Products
        </Link>
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <div className="bg-white min-h-screen pb-20">
        <nav className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-gray-100">
          <div className="container mx-auto px-4 lg:px-8 h-16 flex items-center justify-between">
            <button
              type="button"
              onClick={() => router.back()}
              className="flex items-center gap-2 text-gray-500 hover:text-[#1a6b3c] font-semibold transition-colors"
            >
              <ChevronLeft size={20} />
              <span className="hidden sm:inline">Back</span>
            </button>
            <div className="flex items-center gap-5">
              <div className="relative" ref={shareMenuRef}>
                <button type="button" onClick={handleShare} className="text-gray-400 hover:text-[#1a6b3c] transition-colors" aria-label="Share product">
                  <Share2 size={20} />
                </button>

                {showShareMenu && (
                  <div className="absolute right-0 top-10 w-52 bg-white border border-gray-200 rounded-xl shadow-xl z-50 overflow-hidden">
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest px-4 py-2 border-b border-gray-100">Share via</p>
                    <button
                      type="button"
                      onClick={() => {
                        const productUrl = `${window.location.origin}/product/${product.slug || product.id}`;
                        const text = encodeURIComponent(`Check out ${product.name} • ₹${currentPrice}\n${productUrl}`);
                        window.open(`https://wa.me/?text=${text}`, "_blank", "noopener,noreferrer");
                        setShowShareMenu(false);
                      }}
                      className="w-full flex items-center gap-3 px-4 py-3 text-sm text-gray-700 hover:bg-green-50 hover:text-green-700 transition-colors"
                    >
                      <MessageCircle size={16} className="text-green-500" /> WhatsApp
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const productUrl = `${window.location.origin}/product/${product.slug || product.id}`;
                        const subject = encodeURIComponent(`Check out ${product.name} on VR Supermarket`);
                        const body = encodeURIComponent(`I found this product:\n\n${product.name} • ₹${currentPrice}\n${productUrl}`);
                        window.open(`mailto:?subject=${subject}&body=${body}`, "_self");
                        setShowShareMenu(false);
                      }}
                      className="w-full flex items-center gap-3 px-4 py-3 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-700 transition-colors"
                    >
                      <Mail size={16} className="text-blue-500" /> Email
                    </button>
                    <button
                      type="button"
                      onClick={handleCopyLink}
                      className="w-full flex items-center gap-3 px-4 py-3 text-sm text-gray-700 hover:bg-gray-50 transition-colors border-t border-gray-100"
                    >
                      {copyDone ? <><Check size={16} className="text-green-500" /> Copied</> : <><Copy size={16} className="text-gray-400" /> Copy Link</>}
                    </button>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => toggleWishlist(product)}
                className={`transition-all active:scale-125 ${isFavourite ? "text-red-500" : "text-gray-300 hover:text-red-500"}`}
                aria-label={isFavourite ? "Remove from wishlist" : "Add to wishlist"}
              >
                <Heart size={22} fill={isFavourite ? "currentColor" : "none"} />
              </button>
            </div>
          </div>
        </nav>

        <main className="container mx-auto px-4 lg:px-8 py-8 lg:py-14">
          <div className="flex items-center gap-2 text-sm text-gray-500 mb-6 overflow-x-auto">
            <Link href="/" className="hover:text-[#1a6b3c] transition-colors">Home</Link>
            <ChevronRight size={14} />
            <Link href={`/search?q=${encodeURIComponent(product.category)}`} className="capitalize hover:text-[#1a6b3c] transition-colors">
              {product.category}
            </Link>
            <ChevronRight size={14} />
            <span className="text-gray-900 font-medium whitespace-nowrap">{product.name}</span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-[1.05fr_0.95fr] gap-12 lg:gap-16">
            <div>
              <div className="relative w-full aspect-square bg-gray-50 rounded-[2rem] overflow-hidden border border-gray-100 shadow-sm">
                <SafeImage
                  src={product.image}
                  alt={product.name}
                  category={product.category}
                  fill
                  className="object-contain p-8 lg:p-12"
                  priority
                />
                {discount && (
                  <div className="absolute top-6 left-6 bg-orange-500 text-white font-black text-xs px-3 py-1.5 rounded-lg shadow-lg">
                    {discount}% OFF
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-col">
              <div className="mb-8">
                <span className="inline-block bg-green-50 text-[#1a6b3c] text-[10px] font-black uppercase tracking-[0.2em] px-3 py-1.5 rounded-md mb-5">
                  {product.category}
                </span>

                <h1 className="text-3xl md:text-5xl font-black text-gray-900 leading-tight mb-4">{product.name}</h1>

                <div className="flex items-center gap-4 mb-6">
                  <div className="flex text-yellow-400">
                    {[...Array(5)].map((_, index) => (
                      <Star key={index} size={16} fill="currentColor" />
                    ))}
                  </div>
                  <span className="text-xs font-bold text-gray-400 border-l border-gray-200 pl-4 uppercase tracking-widest">
                    {product.reviews || 240}+ reviews
                  </span>
                </div>

                <div className="flex items-end gap-4 mb-6">
                  <span className="text-5xl font-black text-[#1a6b3c]">₹{currentPrice}</span>
                  {currentOldPrice && <span className="text-2xl text-gray-300 line-through font-bold">₹{currentOldPrice}</span>}
                  <span className="text-sm font-bold text-gray-400 mb-1">{selectedUnit}</span>
                </div>

                {/* Unit Selection */}
                {product.unitOptions && product.unitOptions.length > 0 && (
                  <div className="mb-8">
                    <h3 className="text-xs font-black text-gray-400 uppercase tracking-widest mb-4">Select Quantity</h3>
                    <div className="flex flex-wrap gap-3">
                      {product.unitOptions.map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => setSelectedUnit(opt)}
                          className={`px-6 py-3 rounded-xl font-bold text-sm transition-all border-2 ${
                            selectedUnit === opt
                              ? "bg-[#1a6b3c] text-white border-[#1a6b3c] shadow-md scale-105"
                              : "bg-white text-gray-600 border-gray-100 hover:border-[#1a6b3c] hover:text-[#1a6b3c]"
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-3 mb-8">
                  <span className={`px-3 py-1.5 rounded-full text-xs font-semibold ${product.inStock ? "bg-green-50 text-green-700" : "bg-red-50 text-red-600"}`}>
                    {stockLabel}
                  </span>
                  <span className="px-3 py-1.5 rounded-full bg-gray-100 text-gray-600 text-xs font-semibold">
                    Fast delivery eligible
                  </span>
                </div>

                <div className="bg-gray-50 border border-gray-100 rounded-3xl p-6 mb-6">
                  <h2 className="text-sm font-black text-gray-900 uppercase tracking-widest mb-3">Description</h2>
                  <p className="text-gray-600 leading-relaxed text-sm md:text-base">{description}</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="flex items-center gap-3 text-sm font-semibold text-gray-600 bg-white border border-gray-100 rounded-2xl px-4 py-3">
                    <Truck size={18} className="text-[#1a6b3c]" />
                    Express delivery
                  </div>
                  <div className="flex items-center gap-3 text-sm font-semibold text-gray-600 bg-white border border-gray-100 rounded-2xl px-4 py-3">
                    <ShieldCheck size={18} className="text-[#1a6b3c]" />
                    Verified quality
                  </div>
                  <div className="flex items-center gap-3 text-sm font-semibold text-gray-600 bg-white border border-gray-100 rounded-2xl px-4 py-3">
                    <CheckCircle2 size={18} className="text-[#1a6b3c]" />
                    Secure checkout
                  </div>
                </div>
              </div>

              <div className="mt-auto pt-8 border-t border-gray-100 space-y-6">
                <div className="flex flex-col sm:flex-row gap-5">
                  <div className="flex items-center justify-between bg-white border-2 border-gray-100 rounded-2xl px-6 py-4 sm:w-40 shadow-sm">
                    <button type="button" onClick={() => setQuantity((current) => Math.max(1, current - 1))} className="text-gray-300 hover:text-[#1a6b3c] transition-colors">
                      <Minus size={24} />
                    </button>
                    <span className="font-black text-xl text-gray-900">{quantity}</span>
                    <button type="button" onClick={() => setQuantity((current) => current + 1)} className="text-gray-300 hover:text-[#1a6b3c] transition-colors">
                      <Plus size={24} />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={handleAddToCart}
                    disabled={!product.inStock}
                    className={`flex-1 py-5 rounded-2xl font-black text-lg shadow-xl transition-all active:scale-[0.98] flex items-center justify-center gap-3 ${
                      product.inStock ? "bg-[#1a6b3c] text-white hover:bg-[#14532d]" : "bg-gray-100 text-gray-400 cursor-not-allowed"
                    }`}
                  >
                    <ShoppingCart size={24} /> {product.inStock ? "Add to cart" : "Out of stock"}
                  </button>
                  <button
                    type="button"
                    onClick={handleBuyNow}
                    disabled={!product.inStock}
                    className={`flex-1 py-5 rounded-2xl font-black text-lg shadow-xl transition-all active:scale-[0.98] flex items-center justify-center gap-3 ${
                      product.inStock ? "bg-orange-500 text-white hover:bg-orange-600" : "bg-gray-100 text-gray-400 cursor-not-allowed"
                    }`}
                  >
                    <Zap size={22} /> Buy now
                  </button>
                </div>

                <p className="text-[10px] text-center text-gray-400 font-bold uppercase tracking-[0.2em]">
                  <CheckCircle2 size={12} className="inline mr-1 text-green-500 mb-0.5" />
                  Secure checkout with encrypted payment protection
                </p>
              </div>
            </div>
          </div>

          {relatedProducts.length > 0 && (
            <section className="mt-16">
              <div className="flex items-end justify-between gap-4 mb-6">
                <div>
                  <p className="text-xs uppercase tracking-[0.25em] text-gray-400 font-bold mb-2">Related Products</p>
                  <h2 className="text-2xl font-bold text-gray-900">More in {product.category}</h2>
                </div>
                <Link href={`/search?q=${encodeURIComponent(product.category)}`} className="text-sm font-semibold text-[#1a6b3c] hover:underline">
                  View all
                </Link>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4 lg:gap-6">
                {relatedProducts.map((relatedProduct) => (
                  <ProductCard key={relatedProduct.id} product={relatedProduct} />
                ))}
              </div>
            </section>
          )}
        </main>
      </div>
    </ErrorBoundary>
  );
}
