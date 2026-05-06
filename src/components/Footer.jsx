"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Mail, Phone, MapPin, Share2 } from "lucide-react";

export default function Footer() {
  const pathname = usePathname();

  if (pathname.startsWith("/admin")) {
    return null;
  }
  const scrollToShop = () => {
    const el = document.getElementById('shop-section');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    } else {
      window.location.href = "/#shop-section";
    }
  };

  return (
    <footer className="bg-white border-t border-gray-200 mt-12">
      <div className="container mx-auto px-4 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* Brand Info */}
          <div>
            <Link href="/" className="flex items-center gap-2 mb-4">
              <div className="bg-[#1a6b3c] text-white font-bold text-xl w-10 h-10 flex items-center justify-center rounded-lg shadow-sm">
                VR
              </div>
              <span className="text-xl font-bold text-[#1a6b3c]">
                VR Supermarket
              </span>
            </Link>
            <p className="text-sm text-gray-600 mb-6 leading-relaxed">
              Your premium online grocery destination. Fresh quality, wide variety, and timely delivery for all your daily needs.
            </p>
            <div className="flex items-center gap-4 text-gray-400">
              <a href="#" className="hover:text-[#1a6b3c] transition-colors"><Share2 size={20} /></a>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="font-bold text-gray-900 mb-4 uppercase text-sm tracking-wider">Quick Links</h3>
            <ul className="space-y-3 text-sm text-gray-600">
              <li><Link href="/" className="hover:text-[#1a6b3c] transition-colors">Home</Link></li>
              <li><button onClick={scrollToShop} className="hover:text-[#1a6b3c] transition-colors text-left">Shop by Category</button></li>
              <li><Link href="/help-support" className="hover:text-[#1a6b3c] transition-colors">Help & Support</Link></li>
              <li><Link href="/my-orders" className="hover:text-[#1a6b3c] transition-colors">My Orders</Link></li>
              <li><Link href="/cart" className="hover:text-[#1a6b3c] transition-colors">Shopping Cart</Link></li>
            </ul>
          </div>

          {/* Categories */}
          <div>
            <h3 className="font-bold text-gray-900 mb-4 uppercase text-sm tracking-wider">Top Categories</h3>
            <ul className="space-y-3 text-sm text-gray-600">
              <li><button onClick={scrollToShop} className="hover:text-[#1a6b3c] transition-colors text-left">Fresh Vegetables</button></li>
              <li><button onClick={scrollToShop} className="hover:text-[#1a6b3c] transition-colors text-left">Fresh Fruits</button></li>
              <li><button onClick={scrollToShop} className="hover:text-[#1a6b3c] transition-colors text-left">Dairy & Eggs</button></li>
              <li><button onClick={scrollToShop} className="hover:text-[#1a6b3c] transition-colors text-left">Snacks & Beverages</button></li>
              <li><button onClick={scrollToShop} className="hover:text-[#1a6b3c] transition-colors text-left">Bakery Items</button></li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className="font-bold text-gray-900 mb-4 uppercase text-sm tracking-wider">Contact Us</h3>
            <ul className="space-y-4 text-sm text-gray-600">
              <li className="flex items-start gap-3">
                <MapPin size={18} className="text-[#1a6b3c] shrink-0 mt-0.5" />
                <span>123 Market Street, Tech Park, VR City, 500081</span>
              </li>
              <li className="flex items-center gap-3">
                <Phone size={18} className="text-[#1a6b3c] shrink-0" />
                <span>+91 98765 43210</span>
              </li>
              <li className="flex items-center gap-3">
                <Mail size={18} className="text-[#1a6b3c] shrink-0" />
                <span>support@vrsupermarket.com</span>
              </li>
            </ul>
          </div>
        </div>
      </div>
      
      {/* Bottom Bar */}
      <div className="border-t border-gray-100 bg-gray-50 py-6">
        <div className="container mx-auto px-4 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-sm text-gray-500">
            &copy; {new Date().getFullYear()} VR Supermarket. All rights reserved.
          </p>
          <div className="flex gap-4 text-sm text-gray-500">
            <Link href="/" className="hover:text-[#1a6b3c] transition-colors">Privacy Policy</Link>
            <Link href="/" className="hover:text-[#1a6b3c] transition-colors">Terms of Service</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
