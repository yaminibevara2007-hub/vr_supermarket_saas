"use client";

import { useState, useMemo, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import ProductCard from "@/components/ProductCard";
import SafeImage from "@/components/SafeImage";
import ErrorBoundary from "@/components/ErrorBoundary";
import { Truck, ShieldCheck, Clock, LayoutGrid, Loader2, RefreshCw, AlertCircle, Megaphone, Tag, X, ChevronRight } from "lucide-react";
import { categories as localCategories, offers } from "@/lib/data";
import { normalizeProductList } from "@/lib/models";
import { useAuth } from "@/context/AuthContext";
import dynamic from "next/dynamic";

// Isolated and Lazy-loaded for performance
const BannerSlider = dynamic(() => import("@/components/BannerSlider"), { 
  ssr: false,
  loading: () => <div className="h-16 bg-gray-50 animate-pulse border-b" />
});

function HomeContent() {
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showOffers, setShowOffers] = useState(false);
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, isLoading: authLoading } = useAuth();

  useEffect(() => {
    const query = searchParams?.get("q") || "";
    if (query.trim()) {
      router.replace(`/search?q=${encodeURIComponent(query.trim())}`);
      return;
    }

    async function fetchData() {
      try {
        setLoading(true);
        setError(null);

        const prodRes = await fetch("/api/products", { cache: "no-store" });
        const prodJson = await prodRes.json().catch(() => ({ success: false }));
 
        if (prodJson.success) {
          setProducts(normalizeProductList(prodJson.data || []));
        } else {
          setError("Unable to load latest products. Please refresh.");
        }
      } catch (err) {
        console.error("Home Fetch Error:", err);
        setError("Network error. Please check your connection.");
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, [searchParams, router]);

  const filteredProducts = useMemo(() => {
    const base = Array.isArray(products) ? products : [];
    return selectedCategory === "all"
      ? base
      : base.filter((product) => product?.category?.toLowerCase() === selectedCategory.toLowerCase());
  }, [selectedCategory, products]);

  const categories = localCategories || [];

  return (
    <ErrorBoundary>
      <div className="bg-white">
        <BannerSlider />
        {/* Hero Section */}
        <section className="bg-green-50 py-12 lg:py-20 relative overflow-hidden">
          <div className="container mx-auto px-4 lg:px-8 relative z-10">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
              <div className="max-w-2xl">
                <span className="inline-block py-1 px-3 rounded-full bg-green-100 text-[#1a6b3c] text-sm font-bold mb-6">
                  100% Secure Delivery
                </span>
                <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-gray-900 leading-tight mb-6">
                  Fresh Groceries, <br />
                  <span className="text-[#1a6b3c]">Delivered Safely.</span>
                </h1>
                <p className="text-lg text-gray-600 mb-8 leading-relaxed">
                  Experience premium grocery shopping with VR Supermarket. Get farm-fresh produce, daily essentials, and exclusive brands delivered straight to your doorstep.
                </p>
                <div className="flex flex-col sm:flex-row gap-4">
                  <button
                    onClick={() => document.getElementById("shop-section")?.scrollIntoView({ behavior: "smooth" })}
                    className="bg-[#1a6b3c] hover:bg-[#14532d] text-white px-8 py-3.5 rounded-md font-semibold text-center transition-colors shadow-sm"
                  >
                    Shop Now
                  </button>
                  <button
                    onClick={() => setShowOffers(true)}
                    className="bg-white hover:bg-gray-50 text-gray-800 border border-gray-200 px-8 py-3.5 rounded-md font-semibold text-center transition-colors shadow-sm flex items-center justify-center gap-2"
                  >
                    <Tag size={16} /> View Offers
                  </button>
                </div>
              </div>

              <div className="hidden lg:block relative h-[500px] rounded-2xl overflow-hidden shadow-2xl bg-gray-200">
                <SafeImage
                  src="https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&q=80&w=1200"
                  alt="Fresh grocery store aisle"
                  fill
                  className="object-cover"
                  priority
                />
              </div>
            </div>
          </div>
        </section>

        {/* Offers Modal */}
        {showOffers && (
          <div className="fixed inset-0 bg-black/60 z-[200] flex items-center justify-center p-4" onClick={() => setShowOffers(false)}>
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[85vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
              <div className="flex justify-between items-center p-5 border-b border-gray-100 sticky top-0 bg-white z-10">
                <div>
                  <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2"><Tag size={18} className="text-[#1a6b3c]" /> Current Offers</h2>
                  <p className="text-xs text-gray-500 mt-0.5">Exclusive deals from VR Supermarket</p>
                </div>
                <button onClick={() => setShowOffers(false)} className="text-gray-400 hover:text-gray-700 transition-colors"><X size={22} /></button>
              </div>
              <div className="p-5 space-y-4">
                {offers.map((offer) => (
                  <div key={offer.id} className={`bg-gradient-to-r ${offer.color} rounded-xl p-5 text-white relative overflow-hidden`}>
                    <div className="absolute top-3 right-3 bg-white/20 backdrop-blur-sm text-white text-[10px] font-bold px-2 py-1 rounded-full">
                      {offer.badge}
                    </div>
                    <div className="text-2xl font-black mb-1">{offer.discount}</div>
                    <h3 className="text-lg font-bold mb-1">{offer.title}</h3>
                    <p className="text-white/85 text-sm mb-3">{offer.description}</p>
                    <div className="flex items-center justify-between">
                      <span className="text-white/70 text-xs">{offer.validity}</span>
                      <button
                        onClick={() => { setShowOffers(false); setSelectedCategory(offer.category); document.getElementById("shop-section")?.scrollIntoView({ behavior: "smooth" }); }}
                        className="bg-white/20 hover:bg-white/30 text-white text-xs font-semibold px-3 py-1.5 rounded-lg flex items-center gap-1 transition-colors"
                      >
                        Shop Now <ChevronRight size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}



        {/* Features Strip */}
        <section className="py-10 border-b border-gray-100">
          <div className="container mx-auto px-4 lg:px-8">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-green-50 flex items-center justify-center text-[#1a6b3c] shrink-0">
                  <Truck size={24} />
                </div>
                <div>
                  <h4 className="font-bold text-gray-900">Free &amp; Fast Delivery</h4>
                  <p className="text-sm text-gray-500">On orders above ₹500</p>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-green-50 flex items-center justify-center text-[#1a6b3c] shrink-0">
                  <ShieldCheck size={24} />
                </div>
                <div>
                  <h4 className="font-bold text-gray-900">100% Secure Payment</h4>
                  <p className="text-sm text-gray-500">Your transactions are safe</p>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-green-50 flex items-center justify-center text-[#1a6b3c] shrink-0">
                  <Clock size={24} />
                </div>
                <div>
                  <h4 className="font-bold text-gray-900">24/7 Support</h4>
                  <p className="text-sm text-gray-500">Dedicated support anytime</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Shop Section */}
        <section className="py-16" id="shop-section">
          <div className="container mx-auto px-4 lg:px-8">
            <div className="mb-12">
              <h2 className="text-3xl font-bold text-gray-900 mb-2">Explore Categories</h2>
              <p className="text-gray-500">Click a category to filter products instantly.</p>
            </div>

            <div className="flex flex-wrap gap-4 mb-12">
              <button
                onClick={() => setSelectedCategory("all")}
                className={`flex items-center gap-2 px-6 py-3 rounded-full font-semibold transition-all shadow-sm border ${
                  selectedCategory === "all"
                    ? "bg-[#1a6b3c] text-white border-[#1a6b3c]"
                    : "bg-white text-gray-700 border-gray-200 hover:border-[#1a6b3c] hover:text-[#1a6b3c]"
                }`}
              >
                <LayoutGrid size={18} />
                All Items
              </button>
              {categories.map((category) => (
                <button
                  key={category?.id}
                  onClick={() => setSelectedCategory(category?.slug)}
                  className={`flex items-center gap-3 px-6 py-3 rounded-full font-semibold transition-all shadow-sm border ${
                    selectedCategory === category?.slug
                      ? "bg-[#1a6b3c] text-white border-[#1a6b3c]"
                      : "bg-white text-gray-700 border-gray-200 hover:border-[#1a6b3c] hover:text-[#1a6b3c]"
                  }`}
                >
                  <div className="relative w-6 h-6 rounded-full overflow-hidden shrink-0 bg-gray-100">
                    <SafeImage src={category?.image} alt={category?.name} category={category?.slug} fill className="object-cover" />
                  </div>
                  {category?.name}
                </button>
              ))}
            </div>

            <div className="flex justify-between items-end mb-8">
              <div>
                <p className="text-sm uppercase tracking-wide text-gray-500 mb-1">
                  {selectedCategory === "all" ? "Fresh Collection" : categories.find((c) => c?.slug === selectedCategory)?.name}
                </p>
                <div className="flex items-center gap-2">
                  <h3 className="text-3xl font-bold text-gray-900">
                    {selectedCategory === "all" ? "All Products" : categories.find((c) => c?.slug === selectedCategory)?.name}
                  </h3>
                  {loading && <Loader2 className="animate-spin text-[#1a6b3c]" size={24} />}
                </div>
              </div>
              {error && (
                <div className="bg-orange-50 text-orange-700 px-3 py-1.5 rounded-lg text-xs flex items-center gap-2 border border-orange-100">
                  <AlertCircle size={14} />
                  {error}
                </div>
              )}
            </div>

            {loading ? (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4 lg:gap-6">
                {[...Array(6)].map((_, index) => (
                  <div key={index} className="bg-gray-100 aspect-[3/4] rounded-xl animate-pulse"></div>
                ))}
              </div>
            ) : filteredProducts.length > 0 ? (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4 lg:gap-6">
                {filteredProducts.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            ) : (
              <div className="bg-gray-50 rounded-2xl py-20 text-center border-2 border-dashed border-gray-200">
                <p className="text-gray-500 text-lg">No products found in this category.</p>
                <button
                  onClick={() => setSelectedCategory("all")}
                  className="mt-4 text-[#1a6b3c] font-bold hover:underline flex items-center gap-2 mx-auto"
                >
                  <RefreshCw size={16} /> View all products
                </button>
              </div>
            )}
          </div>
        </section>

        {/* Promo Banner — Only for GUESTS (hide for logged-in users) */}
        {!authLoading && !user && (
          <section className="py-16" id="best-offers">
            <div className="container mx-auto px-4 lg:px-8">
              <div className="relative rounded-2xl overflow-hidden bg-gradient-to-r from-[#1a6b3c] to-[#14532d] shadow-lg">
                <div className="absolute inset-0 opacity-20">
                  <SafeImage
                    src="https://images.unsplash.com/photo-1610832958506-aa56368176cf?auto=format&fit=crop&q=80&w=1200"
                    alt="Assorted fresh fruits"
                    fill
                    className="object-cover opacity-10"
                  />
                </div>
                <div className="relative z-10 px-8 py-16 md:py-20 flex flex-col md:flex-row items-center justify-between gap-8">
                  <div className="text-white max-w-xl text-center md:text-left">
                    <h2 className="text-3xl md:text-4xl font-bold mb-4">Get 20% Off on your first order!</h2>
                    <p className="text-green-100 text-lg mb-8">
                      Sign up today and get instant discounts, free delivery, and priority support.
                    </p>
                    <Link href="/register" className="inline-block bg-white text-[#1a6b3c] px-8 py-3.5 rounded-md font-bold hover:bg-gray-100 transition-colors shadow-md">
                      Create Account
                    </Link>
                  </div>
                  <div className="hidden md:block">
                    <div className="w-64 h-64 relative bg-white/10 rounded-full overflow-hidden">
                      <SafeImage
                        src="https://images.unsplash.com/photo-1506617421396-7e9b5d3bfd3f?auto=format&fit=crop&q=80&w=600"
                        alt="Organic Grocery Selection"
                        fill
                        className="object-cover border-4 border-white/20 shadow-xl"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}
      </div>
    </ErrorBoundary>
  );
}

export default function Home() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-white">
          <div className="text-center">
            <Loader2 className="animate-spin text-[#1a6b3c] mx-auto mb-4" size={40} />
            <p className="text-gray-500 font-medium">Loading products...</p>
          </div>
        </div>
      }
    >
      <HomeContent />
    </Suspense>
  );
}
