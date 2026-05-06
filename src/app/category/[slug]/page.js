"use client";

import Link from "next/link";
import { useEffect, useState, useMemo } from "react";
import { useParams } from "next/navigation";
import { categories } from "@/lib/data";
import { normalizeProductList } from "@/lib/models";
import ProductCard from "@/components/ProductCard";
import ErrorBoundary from "@/components/ErrorBoundary";
import { SearchX, ChevronRight, Home, Loader2 } from "lucide-react";

export default function CategoryPage() {
  const params = useParams();
  const slug = params?.slug || "";

  // Find category from local data
  const category = useMemo(
    () => categories.find((c) => c.slug === slug) || null,
    [slug]
  );

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!slug) return;

    async function fetchProducts() {
      setLoading(true);
      try {
        const res = await fetch(`/api/products?category=${slug}`);
        if (res.ok) {
          const json = await res.json();
          if (json.success && Array.isArray(json.data)) {
            setProducts(normalizeProductList(json.data));
            return;
          }
        }
      } catch (err) {
        console.error("[CATEGORY_FETCH_ERROR]", err);
      }
      setProducts([]);
    }

    fetchProducts().finally(() => setLoading(false));
  }, [slug]);

  // ── 404 state ──────────────────────────────────────────────────────────────
  if (!category) {
    return (
      <div className="bg-gray-50 min-h-screen flex items-center justify-center">
        <div className="text-center px-4">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Category Not Found</h1>
          <p className="text-gray-500 mb-6">
            The category <span className="font-semibold">"{slug}"</span> does not exist.
          </p>
          <Link
            href="/"
            className="bg-[#1a6b3c] hover:bg-[#14532d] text-white px-6 py-2.5 rounded-md font-semibold transition-colors inline-block"
          >
            Back to Shop
          </Link>
        </div>
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <div className="bg-gray-50 min-h-screen py-8">
        <div className="container mx-auto px-4 lg:px-8">

          {/* Breadcrumbs */}
          <nav className="flex items-center gap-2 text-sm text-gray-500 mb-8">
            <Link href="/" className="hover:text-[#1a6b3c] transition-colors flex items-center gap-1">
              <Home size={14} /> Home
            </Link>
            <ChevronRight size={14} />
            <Link href="/#shop-section" className="hover:text-[#1a6b3c] transition-colors">
              Shop
            </Link>
            <ChevronRight size={14} />
            <span className="font-semibold text-gray-900">{category.name}</span>
          </nav>

          {/* Category Header */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900">{category.name}</h1>
            {!loading && (
              <p className="text-gray-500 mt-2">
                {products.length} {products.length === 1 ? "product" : "products"} found
              </p>
            )}
          </div>

          {/* Loading State */}
          {loading && (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 lg:gap-6">
              {[...Array(8)].map((_, i) => (
                <div key={i} className="bg-gray-100 aspect-[3/4] rounded-xl animate-pulse" />
              ))}
            </div>
          )}

          {/* Empty State */}
          {!loading && products.length === 0 && (
            <div className="bg-white border border-gray-200 rounded-xl py-20 px-4 flex flex-col items-center justify-center shadow-sm">
              <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center text-gray-400 mb-6 border border-gray-100">
                <SearchX size={32} />
              </div>
              <h2 className="text-2xl font-bold text-gray-900 mb-2 text-center">
                No products in {category.name} yet.
              </h2>
              <p className="text-gray-500 mb-8 text-center max-w-md">
                We're constantly updating our inventory. Check back soon or explore other categories.
              </p>
              <Link
                href="/"
                className="bg-[#1a6b3c] hover:bg-[#14532d] text-white px-8 py-2.5 rounded-md font-semibold transition-colors shadow-sm"
              >
                Back to Shop
              </Link>
            </div>
          )}

          {/* Product Grid */}
          {!loading && products.length > 0 && (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 lg:gap-6">
              {products.map((product) => (
                <ProductCard key={product?.id} product={product} />
              ))}
            </div>
          )}

          {/* Other Categories */}
          <div className="mt-16">
            <h2 className="text-xl font-bold text-gray-900 mb-4">Explore More Categories</h2>
            <div className="flex flex-wrap gap-3">
              {categories
                .filter((c) => c.slug !== slug)
                .map((c) => (
                  <Link
                    key={c.id}
                    href={`/category/${c.slug}`}
                    className="px-5 py-2 rounded-full bg-white border border-gray-200 text-sm font-semibold text-gray-700 hover:border-[#1a6b3c] hover:text-[#1a6b3c] transition-colors shadow-sm"
                  >
                    {c.name}
                  </Link>
                ))}
            </div>
          </div>

        </div>
      </div>
    </ErrorBoundary>
  );
}
