import Link from "next/link";
import SafeImage from "@/components/SafeImage";
import { categories } from "@/lib/data";
import { ArrowRight, PackageX } from "lucide-react";

export const metadata = {
  title: "All Categories | VR Supermarket",
  description: "Browse all grocery and daily essential categories at VR Supermarket.",
};

export default function CategoriesPage() {
  const safeCategories = categories || [];

  if (safeCategories.length === 0) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center px-4 bg-gray-50">
        <div className="w-24 h-24 bg-white rounded-full flex items-center justify-center text-gray-300 shadow-sm border border-gray-100 mb-6">
          <PackageX size={48} />
        </div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">No categories available right now.</h2>
        <p className="text-gray-500 mb-8 text-center max-w-md">
          We are currently updating our inventory. Please check back later.
        </p>
        <Link href="/" className="bg-[#1a6b3c] hover:bg-[#14532d] text-white px-8 py-3 rounded-md font-semibold transition-colors shadow-sm">
          Return Home
        </Link>
      </div>
    );
  }

  return (
    <div className="bg-gray-50 min-h-screen py-12">
      <div className="container mx-auto px-4 lg:px-8">
        <div className="mb-10 text-center">
          <h1 className="text-3xl font-bold text-gray-900 mb-4">Shop by Category</h1>
          <p className="text-gray-600 max-w-2xl mx-auto">
            Explore our wide range of fresh groceries, organic produce, and daily household essentials organized for your convenience.
          </p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-6">
          {safeCategories.map((category) => (
            <Link 
              href="/#shop-section" 
              key={category?.id || category?.slug} 
              className="group bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-md transition-all duration-300 flex flex-col"
            >
              <div className="relative w-full aspect-square bg-gray-100 overflow-hidden">
                <SafeImage 
                  src={category?.image}
                  alt={category?.name}
                  category={category?.slug}
                  fill
                  className="object-cover group-hover:scale-105 transition-transform duration-500"
                />
              </div>
              <div className="p-4 flex items-center justify-between flex-grow bg-white">
                <h3 className="font-semibold text-gray-900 text-sm md:text-base group-hover:text-[#1a6b3c] transition-colors">{category?.name}</h3>
                <ArrowRight size={16} className="text-gray-400 group-hover:text-[#1a6b3c] transition-colors shrink-0 -translate-x-2 opacity-0 group-hover:opacity-100 group-hover:translate-x-0 transform" />
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
