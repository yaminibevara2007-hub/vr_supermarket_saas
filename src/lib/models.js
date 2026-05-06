/**
 * Product Normalization Layer
 * 
 * This module ensures every product object in the application has a 
 * consistent, validated structure. This prevents mismatches where 
 * image fields might differ between local and remote sources.
 */

import { getProductPricing } from "./appUtils";

export function normalizeProduct(rawProduct) {
  if (!rawProduct || typeof rawProduct !== 'object') {
    console.error("[VALIDATION ERROR] Malformed product record:", rawProduct);
    return null;
  }

  // 1. Resolve Name (Strict Priority)
  const name = rawProduct.name || rawProduct.title || "Unknown Product";

  // 2. Resolve Stable Identifiers
  const fallbackSlug = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  const slug = String(rawProduct.slug || fallbackSlug || "product").trim();
  const id = String(rawProduct.id || rawProduct._id || slug).trim();

  // 3. Resolve Image (Ensures 1:1 match with this specific product)
  // Check common field names used across different APIs
  const imageUrl = rawProduct.image || rawProduct.imageUrl || rawProduct.images?.[0] || rawProduct.photo;

  // 4. Resolve Pricing (Centralized Source of Truth)
  const pricing = getProductPricing(rawProduct);

  // 5. Validate and Clean Data
  return {
    id,
    slug,
    name,
    image: imageUrl || null,
    price: pricing.price,
    oldPrice: pricing.oldPrice,
    offerPercentage: pricing.discount,
    unit: rawProduct.unit || "N/A",
    unitOptions: Array.isArray(rawProduct.unitOptions) ? rawProduct.unitOptions : [],
    category: rawProduct.category?.toLowerCase() || "groceries",
    inStock: rawProduct.inStock !== false, // Default to true if not specified
    stock: Number(rawProduct.stock) || 0,
    description: rawProduct.description || "",
    keywords: Array.isArray(rawProduct.keywords)
      ? rawProduct.keywords.filter(Boolean).map((keyword) => String(keyword).trim().toLowerCase())
      : [],
    rating: Number(rawProduct.rating) || 0,
    reviews: Number(rawProduct.reviews) || 0,
  };
}

/**
 * Normalizes a list of products and filters out invalid records.
 */
export function normalizeProductList(list) {
  if (!Array.isArray(list)) return [];
  return list
    .map(normalizeProduct)
    .filter(p => p !== null && p.name !== "Unknown Product");
}

export function getProductIdentity(product) {
  if (!product || typeof product !== "object") return "";
  // Prioritize slug as the canonical identifier between DB and local seed data
  return String(product.slug || product.id || product._id || "").trim().toLowerCase();
}

export function dedupeProducts(list) {
  const normalized = normalizeProductList(list);
  const seen = new Set();

  return normalized.filter((product) => {
    const identity = getProductIdentity(product);
    if (!identity || seen.has(identity)) return false;
    seen.add(identity);
    return true;
  });
}

function buildSearchHaystack(product) {
  return [
    product.name,
    product.category,
    product.slug,
    product.unit,
    product.description,
    ...(Array.isArray(product.keywords) ? product.keywords : []),
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
}

export function searchProducts(list, query) {
  const normalizedQuery = String(query || "").trim().toLowerCase();
  const products = dedupeProducts(list);

  if (!normalizedQuery) return products;

  const tokens = normalizedQuery.split(/\s+/).filter(Boolean);

  return products
    .map((product) => {
      const haystack = buildSearchHaystack(product);
      const startsWithName = product.name.toLowerCase().startsWith(normalizedQuery);
      const includesFullQuery = haystack.includes(normalizedQuery);
      const matchedTokens = tokens.filter((token) => haystack.includes(token)).length;

      if (!includesFullQuery && matchedTokens === 0) {
        return null;
      }

      const score =
        (startsWithName ? 100 : 0) +
        (includesFullQuery ? 40 : 0) +
        matchedTokens * 10 +
        (product.inStock ? 3 : 0) +
        (product.reviews || 0) / 100;

      return { product, score };
    })
    .filter(Boolean)
    .sort((a, b) => b.score - a.score || a.product.name.localeCompare(b.product.name))
    .map(({ product }) => product);
}
