"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Package, Megaphone, LogOut } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

export default function AdminLayout({ children }) {
  const pathname = usePathname();
  const { signOut } = useAuth();

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col md:flex-row font-sans">
      {/* Sidebar */}
      <aside className="w-full md:w-64 bg-[#1a6b3c] text-white flex flex-col shadow-xl flex-shrink-0">
        <div className="p-6 border-b border-[#14532d] flex items-center justify-center md:justify-start">
          <div className="bg-white text-[#1a6b3c] font-bold text-xl w-10 h-10 flex items-center justify-center rounded-lg shadow-sm mr-3">
            VR
          </div>
          <span className="text-xl font-bold tracking-wider">ADMIN</span>
        </div>
        <nav className="flex-grow flex flex-col p-4 gap-2">
          <Link 
            href="/admin/dashboard" 
            className={`flex items-center gap-3 px-4 py-3 rounded-lg font-semibold transition-colors ${
              pathname === "/admin/dashboard" ? "bg-[#14532d] text-white" : "text-green-100 hover:bg-[#14532d]"
            }`}
          >
            <LayoutDashboard size={20} />
            Analytics
          </Link>
          <Link 
            href="/admin/products" 
            className={`flex items-center gap-3 px-4 py-3 rounded-lg font-semibold transition-colors ${
              pathname === "/admin/products" ? "bg-[#14532d] text-white" : "text-green-100 hover:bg-[#14532d]"
            }`}
          >
            <Package size={20} />
            Products
          </Link>
          <Link 
            href="/admin/announcements" 
            className={`flex items-center gap-3 px-4 py-3 rounded-lg font-semibold transition-colors ${
              pathname === "/admin/announcements" ? "bg-[#14532d] text-white" : "text-green-100 hover:bg-[#14532d]"
            }`}
          >
            <Megaphone size={20} />
            Announcements
          </Link>
        </nav>
        <div className="p-4 border-t border-[#14532d]">
          <button 
            onClick={signOut}
            className="flex w-full items-center gap-3 px-4 py-3 rounded-lg font-semibold text-red-200 hover:bg-red-600 hover:text-white transition-colors"
          >
            <LogOut size={20} />
            Logout
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-auto bg-gray-50">
        <div className="p-4 md:p-8">
          {children}
        </div>
      </main>
    </div>
  );
}
