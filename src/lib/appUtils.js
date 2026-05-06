/**
 * Centralized Application Utilities
 * 
 * Contains shared logic for:
 * - URL Validation
 * - Geolocation
 * - Reverse Geocoding
 * - Defensive Data Handling
 */

/**
 * Validates if a string is a well-formed absolute URL.
 * Optionally checks if it looks like an image.
 */
export function validateUrl(url, options = {}) {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  
  if (!trimmed) return false;

  try {
    const parsed = new URL(trimmed);
    // Standard absolute URLs
    return ['http:', 'https:'].includes(parsed.protocol);
  } catch (e) {
    // Check if it's a valid relative path (e.g., /uploads/my-pic.png)
    // or a data URI
    if (trimmed.startsWith('/') || trimmed.startsWith('./') || trimmed.startsWith('data:')) {
      return true;
    }
    return false;
  }
}

/**
 * Robust Geolocation Wrapper
 */

export async function getGeolocationPermission() {
  if (typeof window === 'undefined' || !navigator.permissions) return 'prompt';
  try {
    const status = await navigator.permissions.query({ name: 'geolocation' });
    return status.state; // 'granted' | 'denied' | 'prompt'
  } catch (e) {
    return 'prompt';
  }
}

export async function getCurrentLocation() {
  if (typeof window === 'undefined' || !navigator.geolocation) {
    throw new Error("GEOLOCATION_UNSUPPORTED");
  }

  const options = {
    enableHighAccuracy: true,
    timeout: 15000, // 15 seconds
    maximumAge: 0   // No cache
  };

  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({
        lat: pos.coords.latitude,
        lon: pos.coords.longitude,
        accuracy: pos.coords.accuracy
      }),
      (err) => {
        let code = "UNKNOWN_ERROR";
        if (err.code === err.PERMISSION_DENIED) code = "PERMISSION_DENIED";
        if (err.code === err.POSITION_UNAVAILABLE) code = "POSITION_UNAVAILABLE";
        if (err.code === err.TIMEOUT) code = "TIMEOUT";
        reject(new Error(code));
      },
      options
    );
  });
}

/**
 * Reverse Geocoding using OpenStreetMap Nominatim
 */
/**
 * Centralized Pricing Logic
 * 
 * Ensures consistent discount calculation across:
 * - Product Cards
 * - Product Details
 * - Cart
 * - Checkout
 */
export function getProductPricing(product) {
  if (!product) return { price: 0, oldPrice: null, discount: 0 };

  const basePrice = Number(product.price) || 0;
  const originalPrice = Number(product.oldPrice || product.originalPrice) || null;
  const offerPercentage = Number(product.offerPercentage) || 0;

  // Case 1: Explicit offer percentage provided
  if (offerPercentage > 0) {
    // If an offer is set, we treat originalPrice as the base.
    // If originalPrice is missing, we treat the current price as the original.
    const sourcePrice = originalPrice || basePrice;
    const discountAmount = (sourcePrice * offerPercentage) / 100;
    const finalPrice = Math.round(sourcePrice - discountAmount);
    
    return {
      price: finalPrice,
      oldPrice: sourcePrice > finalPrice ? sourcePrice : null,
      discount: offerPercentage
    };
  }

  // Case 2: No explicit offer percentage, fallback to oldPrice comparison
  if (originalPrice && originalPrice > basePrice) {
    const calculatedDiscount = Math.round(((originalPrice - basePrice) / originalPrice) * 100);
    return {
      price: basePrice,
      oldPrice: originalPrice,
      discount: calculatedDiscount
    };
  }

  // Case 3: Regular price
  return {
    price: basePrice,
    oldPrice: null,
    discount: 0
  };
}

export async function reverseGeocode(lat, lon) {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json`,
      { 
        headers: { 
          "Accept-Language": "en",
          "User-Agent": "VR-Supermarket-App" // Recommended by Nominatim terms
        } 
      }
    );
    
    if (!res.ok) throw new Error("GEOCODING_HTTP_ERROR");
    
    const data = await res.json();
    return data.display_name || "";
  } catch (error) {
    console.error("[REVERSE_GEOCODE_ERROR]", error);
    throw new Error("REVERSE_GEOCODE_FAILED");
  }
}
