"use client";

import { useEffect, useMemo, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Loader2, Search, AlertCircle, ArrowLeft } from "lucide-react";
import ProductCard from "@/components/ProductCard";
import { dedupeProducts, normalizeProductList } from "@/lib/models";

function SearchPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const query = searchParams?.get("q")?.trim() || "";
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadProducts() {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(query ? `/api/products?q=${encodeURIComponent(query)}` : "/api/products", {
          cache: "no-store",
        });
        const json = await response.json().catch(() => ({}));
        const data = Array.isArray(json.data) ? json.data : [];

        if (!response.ok) {
          throw new Error(json.message || json.error || "Failed to search products");
        }

        if (active) {
          setProducts(dedupeProducts(data));
        }
      } catch (fetchError) {
        console.error("[SEARCH_PAGE_ERROR]", fetchError);
        if (active) {
          setError("Search service is currently unavailable. Please try again later.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadProducts();

    return () => {
      active = false;
    };
  }, [query]);

  const groupedCategories = useMemo(() => {
    const categoryMap = new Map();

    products.forEach((product) => {
      const key = product.category || "groceries";
      categoryMap.set(key, (categoryMap.get(key) || 0) + 1);
    });

    return Array.from(categoryMap.entries());
  }, [products]);

  return (
    <div className="bg-gray-50 min-h-screen py-10">
      <div className="container mx-auto px-4 lg:px-8">
        <button
          type="button"
          onClick={() => router.back()}
          className="inline-flex items-center gap-2 text-sm font-semibold text-gray-500 hover:text-[#1a6b3c] transition-colors mb-6"
        >
          <ArrowLeft size={16} /> Back
        </button>

        <div className="bg-white border border-gray-200 rounded-2xl p-6 md:p-8 shadow-sm mb-8">
          <p className="text-xs uppercase tracking-[0.25em] text-gray-400 font-bold mb-3">Search Results</p>
          <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-3">
            {query ? `Results for "${query}"` : "Browse all products"}
          </h1>
          <p className="text-gray-500">
            {loading
              ? "Finding the most relevant products for you..."
              : `${products.length} product${products.length === 1 ? "" : "s"} found`}
          </p>

          {groupedCategories.length > 0 && !loading && (
            <div className="flex flex-wrap gap-2 mt-5">
              {groupedCategories.map(([category, count]) => (
                <span key={category} className="px-3 py-1.5 rounded-full bg-green-50 text-[#1a6b3c] text-xs font-semibold">
                  {category} • {count}
                </span>
              ))}
            </div>
          )}
        </div>

        {error && (
          <div className="mb-6 bg-orange-50 text-orange-700 p-4 rounded-xl text-sm flex items-start gap-2 border border-orange-100">
            <AlertCircle size={18} className="shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 lg:gap-6">
            {[...Array(10)].map((_, index) => (
              <div key={index} className="bg-white rounded-xl border border-gray-200 aspect-[3/4] animate-pulse" />
            ))}
          </div>
        ) : products.length > 0 ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 lg:gap-6">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <div className="bg-white border border-dashed border-gray-300 rounded-2xl py-20 px-6 text-center">
            <div className="w-16 h-16 rounded-full bg-gray-100 mx-auto mb-5 flex items-center justify-center text-gray-400">
              <Search size={28} />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-3">No matching products found</h2>
            <p className="text-gray-500 max-w-lg mx-auto mb-8">
              Try a different keyword, search by category, or browse the full catalog.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Link href="/" className="bg-[#1a6b3c] text-white px-6 py-3 rounded-md font-semibold hover:bg-[#14532d] transition-colors">
                Browse Home
              </Link>
              <Link href="/search" className="bg-white text-gray-800 px-6 py-3 rounded-md font-semibold border border-gray-200 hover:bg-gray-50 transition-colors">
                View All Products
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-gray-50">
          <div className="text-center">
            <Loader2 className="animate-spin text-[#1a6b3c] mx-auto mb-4" size={36} />
            <p className="text-gray-500">Loading search results...</p>
          </div>
        </div>
      }
    >
      <SearchPageContent />
    </Suspense>
  );
}
