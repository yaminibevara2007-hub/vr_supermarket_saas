"use client";

import Link from "next/link";
import { useCartStore } from "@/store/useCartStore";
import { useWishlistStore } from "@/store/useWishlistStore";
import { Search, ShoppingCart, Heart, User, UserPlus, Menu, HelpCircle, Box, LogOut, Loader2, MapPin } from "lucide-react";
import { useState, useEffect, useRef } from "react";
import { useAuth } from "@/context/AuthContext";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AuthDialog } from "@/components/AuthDialog";

export default function Header() {
  const [searchQuery, setSearchQuery] = useState("");
  const [mounted, setMounted] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const [isSuggesting, setIsSuggesting] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const { user, signOut } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const suggestionBoxRef = useRef(null);
  const cartCount = useCartStore((state) => state.getCartCount());
  const cartTotal = useCartStore((state) => state.getCartTotal());
  const wishlistCount = useWishlistStore((state) => state.items.length);
  const wishlistHydrated = useWishlistStore((state) => state.hasHydrated);

  const [locationName, setLocationName] = useState("");
  const [locationStatus, setLocationStatus] = useState("");
  const [isLocating, setIsLocating] = useState(false);

  useEffect(() => {
    setMounted(true);
    const savedLocation = localStorage.getItem("vr_delivery_location");
    if (savedLocation) {
      setLocationName(savedLocation);
    }
  }, []);

  const handleGetLocation = () => {
    setIsLocating(true);
    setLocationStatus("Detecting your location...");
    
    if (!navigator.geolocation) {
      alert("Geolocation is not supported by your browser");
      setLocationStatus("");
      setIsLocating(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          setLocationStatus("Getting your delivery address...");
          const { latitude, longitude } = position.coords;
          
          const response = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&addressdetails=1`,
            {
              headers: {
                "Accept-Language": "en-US,en;q=0.9",
              }
            }
          );
          
          if (!response.ok) throw new Error("Geocoding API failed");
          
          const data = await response.json();
          if (data && data.address) {
            const addr = data.address;
            const readableAddress = addr.neighbourhood || addr.suburb || addr.city_district || addr.city || addr.town || addr.village || addr.county || "Current Location";
            const fullAddress = `${readableAddress}${addr.city && addr.city !== readableAddress ? `, ${addr.city}` : ''}`;
            
            setLocationName(fullAddress);
            localStorage.setItem("vr_delivery_location", fullAddress);
            setLocationStatus("");
          } else {
            throw new Error("No address returned");
          }
        } catch (err) {
          console.error("Reverse geocoding error:", err);
          alert("Location found, but address could not be fully resolved. Please confirm manually.");
          setLocationName("Location Found");
          localStorage.setItem("vr_delivery_location", "Location Found");
          setLocationStatus("");
        } finally {
          setIsLocating(false);
        }
      },
      (error) => {
        let errorMsg = "Unable to detect your location. Please enter your address manually.";
        if (error.code === error.PERMISSION_DENIED) {
          errorMsg = "Location permission denied. Please enter your address manually.";
        } else if (error.code === error.POSITION_UNAVAILABLE) {
          errorMsg = "Location position unavailable. Please enter your address manually.";
        } else if (error.code === error.TIMEOUT) {
          errorMsg = "Location request timed out. Please try again.";
        }
        alert(errorMsg);
        setLocationStatus("");
        setIsLocating(false);
      },
      {
        enableHighAccuracy: false,
        timeout: 10000,
        maximumAge: 300000
      }
    );
  };

  useEffect(() => {
    const q = pathname === "/search" ? searchParams?.get("q") || "" : "";
    setSearchQuery(q);
  }, [pathname, searchParams]);

  useEffect(() => {
    function handleClickOutside(event) {
      if (suggestionBoxRef.current && !suggestionBoxRef.current.contains(event.target)) {
        setShowSuggestions(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    const q = searchQuery.trim();

    if (q.length < 2) {
      setSuggestions([]);
      setIsSuggesting(false);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        setIsSuggesting(true);
        const response = await fetch(`/api/products?q=${encodeURIComponent(q)}&limit=5`, {
          cache: "no-store",
        });
        const json = await response.json().catch(() => ({}));
        setSuggestions(Array.isArray(json.data) ? json.data : []);
      } catch (error) {
        console.error("[HEADER_SEARCH_SUGGESTIONS_ERROR]", error);
        setSuggestions([]);
      } finally {
        setIsSuggesting(false);
      }
    }, 180);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  const handleSearch = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    setShowSuggestions(false);
    router.push(q ? `/search?q=${encodeURIComponent(q)}` : "/search");
  };

  const handleSuggestionClick = (product) => {
    setShowSuggestions(false);
    setSearchQuery(product.name);
    router.push(`/product/${product.slug || product.id}`);
  };

  const wishlistBadgeCount = mounted && wishlistHydrated ? wishlistCount : 0;

  if (pathname.startsWith("/admin")) {
    return null;
  }

  return (
    <header className="bg-white sticky top-0 z-50 shadow-sm border-b border-gray-200">
      <div className="border-b border-gray-100 py-4">
        <div className="container mx-auto px-4 lg:px-8 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2 flex-shrink-0">
            <div className="bg-[#1a6b3c] text-white font-bold text-xl w-10 h-10 flex items-center justify-center rounded-lg shadow-sm">
              VR
            </div>
            <span className="text-xl font-bold text-[#1a6b3c] hidden sm:block">
              VR Supermarket
            </span>
          </Link>

          <div className="hidden md:flex flex-col items-start mr-2 cursor-pointer hover:bg-gray-50 p-1.5 rounded-md transition-colors" onClick={handleGetLocation}>
            <span className="text-[10px] text-gray-500 uppercase font-bold">Delivery to</span>
            <div className="flex items-center gap-1 text-sm font-semibold text-[#1a6b3c]">
              <MapPin size={16} />
              <span className="truncate max-w-[150px]">
                {mounted ? (locationStatus || locationName || "Select Location") : "Select Location"}
              </span>
              {isLocating && <Loader2 size={12} className="animate-spin" />}
            </div>
          </div>

          <div className="flex-1 max-w-2xl hidden md:flex">
            <div className="relative w-full" ref={suggestionBoxRef}>
              <form onSubmit={handleSearch} className="relative w-full flex">
                <input
                  type="search"
                  placeholder="Search for groceries, brands, or categories..."
                  className="w-full pl-4 pr-12 py-2.5 border border-gray-300 rounded-l-md focus:outline-none focus:ring-2 focus:ring-[#1a6b3c]/50 focus:border-[#1a6b3c] transition-colors"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onFocus={() => setShowSuggestions(true)}
                  aria-label="Search products"
                />
                <button type="submit" className="bg-[#1a6b3c] hover:bg-[#14532d] text-white px-6 rounded-r-md transition-colors flex items-center justify-center">
                  <Search size={20} />
                </button>
              </form>

              {showSuggestions && (searchQuery.trim().length >= 2 || isSuggesting) && (
                <div className="absolute top-full left-0 right-0 mt-2 bg-white border border-gray-200 rounded-xl shadow-xl overflow-hidden">
                  {isSuggesting ? (
                    <div className="px-4 py-4 text-sm text-gray-500 flex items-center gap-2">
                      <Loader2 className="animate-spin" size={16} />
                      Searching products...
                    </div>
                  ) : suggestions.length > 0 ? (
                    <>
                      {suggestions.map((product) => (
                        <button
                          key={product.id}
                          type="button"
                          onClick={() => handleSuggestionClick(product)}
                          className="w-full text-left px-4 py-3 hover:bg-gray-50 transition-colors border-b border-gray-100 last:border-b-0"
                        >
                          <div className="text-sm font-semibold text-gray-900">{product.name}</div>
                          <div className="text-xs text-gray-500">
                            {product.category} • ₹{product.price}
                          </div>
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={(event) => handleSearch(event)}
                        className="w-full text-left px-4 py-3 bg-gray-50 text-sm font-semibold text-[#1a6b3c] hover:bg-green-50 transition-colors"
                      >
                        View all results for "{searchQuery.trim()}"
                      </button>
                    </>
                  ) : (
                    <div className="px-4 py-4 text-sm text-gray-500">
                      No quick matches found. Press Enter to see the full results page.
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-6">
            <div className="hidden lg:flex items-center gap-4 text-sm font-medium text-gray-700">
              {user ? (
                <div className="flex items-center gap-4">
                  <Link href="/profile" className="flex items-center gap-1.5 hover:text-[#1a6b3c] transition-colors group">
                    <div className="w-8 h-8 rounded-full bg-green-50 flex items-center justify-center text-[#1a6b3c] border border-green-100 group-hover:bg-green-100">
                      <User size={16} />
                    </div>
                    <div className="flex flex-col">
                      <span className="text-[10px] text-gray-400 uppercase font-bold leading-none">Welcome</span>
                      <span className="truncate max-w-[100px]">{user.name || user.email?.split("@")[0]}</span>
                    </div>
                  </Link>
                  <button
                    onClick={signOut}
                    className="flex items-center gap-1.5 text-gray-400 hover:text-red-600 transition-colors"
                    aria-label="Sign out"
                  >
                    <LogOut size={18} />
                  </button>
                </div>
              ) : (
                <>
                  <AuthDialog />
                  <span className="w-px h-4 bg-gray-300"></span>
                  <Link href="/register" className="flex items-center gap-1.5 hover:text-[#1a6b3c] transition-colors text-sm font-medium text-gray-700">
                    <UserPlus size={18} />
                    <span>Register</span>
                  </Link>
                </>
              )}
            </div>

            <div className="flex items-center gap-4">
              <Link href="/wishlist" className="text-gray-600 hover:text-[#1a6b3c] transition-colors relative hidden sm:block">
                <Heart size={24} />
                {wishlistBadgeCount > 0 && (
                  <span className="absolute -top-2 -right-2 bg-red-500 text-white text-[10px] font-bold w-5 h-5 flex items-center justify-center rounded-full border-2 border-white">
                    {wishlistBadgeCount}
                  </span>
                )}
              </Link>
              <Link href="/profile" className="text-gray-600 hover:text-[#1a6b3c] transition-colors lg:hidden">
                <User size={24} />
              </Link>

              <Link href="/cart" className="flex items-center gap-2 bg-green-50 text-[#1a6b3c] px-3 py-2 rounded-md hover:bg-green-100 transition-colors">
                <div className="relative">
                  <ShoppingCart size={24} />
                  {mounted && cartCount > 0 && (
                    <span className="absolute -top-2 -right-2 bg-orange-500 text-white text-[10px] font-bold w-5 h-5 flex items-center justify-center rounded-full border-2 border-white">
                      {cartCount}
                    </span>
                  )}
                </div>
                <div className="hidden sm:block text-left">
                  <div className="text-[10px] uppercase font-bold leading-none opacity-70">My Cart</div>
                  <div className="font-bold text-sm">₹{mounted ? cartTotal || 0 : 0}</div>
                </div>
              </Link>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white hidden md:block">
        <div className="container mx-auto px-4 lg:px-8">
          <nav className="flex items-center justify-between h-12">
            <div className="flex items-center gap-6 text-sm font-medium text-gray-600">
              <Link href="/#shop-section" className="relative group cursor-pointer flex items-center gap-2 text-[#1a6b3c] bg-green-50 h-12 px-4 border-l border-r border-green-100 transition-colors hover:bg-green-100">
                <Menu size={18} />
                <span>All Categories</span>
              </Link>

              <Link href="/" className="hover:text-[#1a6b3c] transition-colors">Home</Link>
              <Link href="/my-orders" className="hover:text-[#1a6b3c] transition-colors flex items-center gap-1.5">
                <Box size={16} /> My Orders
              </Link>
              <Link href="/wishlist" className="relative hover:text-[#1a6b3c] transition-colors flex items-center gap-1.5">
                <Heart size={16} /> Wishlist
                {wishlistBadgeCount > 0 && (
                  <span className="absolute -top-2 -right-5 bg-red-500 text-white text-[10px] font-bold w-5 h-5 flex items-center justify-center rounded-full border-2 border-white">
                    {wishlistBadgeCount}
                  </span>
                )}
              </Link>
              <Link href="/profile" className="hover:text-[#1a6b3c] transition-colors">Profile</Link>
            </div>

            <div className="flex items-center gap-4 text-sm font-medium text-gray-600">
              <Link href="/help-support" className="flex items-center gap-1.5 hover:text-[#1a6b3c] transition-colors">
                <HelpCircle size={16} /> Help & Support
              </Link>
            </div>
          </nav>
        </div>
      </div>

      <div className="md:hidden p-3 border-t border-gray-100 bg-gray-50">
        <form onSubmit={handleSearch} className="relative w-full flex">
          <input
            type="search"
            placeholder="Search groceries..."
            className="w-full pl-3 pr-10 py-2 text-sm border border-gray-300 rounded-l-md focus:outline-none focus:ring-1 focus:ring-[#1a6b3c] focus:border-[#1a6b3c]"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label="Search products"
          />
          <button type="submit" className="bg-[#1a6b3c] text-white px-4 rounded-r-md flex items-center justify-center">
            <Search size={18} />
          </button>
        </form>
      </div>
    </header>
  );
}
