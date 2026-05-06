"use client";

import React, { useState } from "react";
import { MapPin, Loader2, AlertCircle, CheckCircle2 } from "lucide-react";
import { useLocationStore } from "@/store/useLocationStore";

/**
 * LocationPicker Component
 * 
 * A complete, production-ready solution for GPS-based address detection 
 * and auto-fill. Uses Zustand for global state management.
 */
export default function LocationPicker({ 
  label = "Delivery Address", 
  placeholder = "Enter your full address or use GPS...", 
  className = "" 
}) {
  const { 
    address, 
    setAddress, 
    detectLocation, 
    loading, 
    error, 
    clearError 
  } = useLocationStore();

  const [isSuccess, setIsSuccess] = useState(false);

  const handleDetect = async () => {
    try {
      setIsSuccess(false);
      await detectLocation();
      setIsSuccess(true);
      // Success message disappears after 4 seconds
      setTimeout(() => setIsSuccess(false), 4000);
    } catch (err) {
      console.error("GPS Detection failed:", err);
    }
  };

  return (
    <div className={`flex flex-col gap-3 w-full ${className}`}>
      {/* Label & Header */}
      {label && (
        <label className="text-sm font-black text-gray-800 uppercase tracking-widest flex items-center gap-2">
          <MapPin size={16} className="text-[#1a6b3c]" />
          {label}
        </label>
      )}
      
      {/* Input Container */}
      <div className="relative group">
        <textarea
          value={address}
          onChange={(e) => {
            setAddress(e.target.value);
            if (isSuccess) setIsSuccess(false);
          }}
          placeholder={placeholder}
          rows={3}
          className={`w-full p-4 rounded-2xl border-2 transition-all outline-none resize-none text-sm font-medium
            ${error ? "border-red-100 bg-red-50/20" : "border-gray-100 focus:border-[#1a6b3c] bg-white"}
            ${loading ? "opacity-60 cursor-not-allowed" : "opacity-100"}
          `}
          disabled={loading}
        />
        
        {/* Detection Button Overlay */}
        <button
          type="button"
          onClick={handleDetect}
          disabled={loading}
          className={`absolute right-3 bottom-3 flex items-center gap-2 px-5 py-2.5 rounded-xl font-black text-[10px] uppercase tracking-wider shadow-xl transition-all active:scale-95
            ${loading 
              ? "bg-gray-100 text-gray-400 cursor-not-allowed" 
              : "bg-[#1a6b3c] text-white hover:bg-[#14532d]"
            }
          `}
        >
          {loading ? (
            <>
              <Loader2 size={14} className="animate-spin" />
              Fetching...
            </>
          ) : (
            <>
              <MapPin size={14} />
              Use Current Location
            </>
          )}
        </button>
      </div>

      {/* Dynamic Feedback States */}
      <div className="min-h-[20px]">
        {/* Success Feedback */}
        {isSuccess && (
          <div className="flex items-center gap-2 text-[10px] font-bold text-green-600 uppercase tracking-[0.15em] animate-in fade-in slide-in-from-top-1">
            <CheckCircle2 size={12} />
            Address detected successfully
          </div>
        )}

        {/* Error Feedback */}
        {error && (
          <div className="flex items-start gap-3 p-4 bg-red-50 border border-red-100 rounded-2xl animate-in zoom-in-95">
            <AlertCircle className="text-red-500 shrink-0 mt-0.5" size={18} />
            <div className="flex-1">
              <p className="text-xs font-bold text-red-800 leading-relaxed">{error}</p>
              <button
                onClick={clearError}
                className="text-[10px] font-black text-red-500 underline uppercase tracking-widest mt-2 hover:text-red-700"
              >
                Dismiss Error
              </button>
            </div>
          </div>
        )}

        {/* HTTPS Warning (Dev Only Helper) */}
        {typeof window !== "undefined" && 
         window.location.protocol !== "https:" && 
         window.location.hostname !== "localhost" && (
          <div className="flex items-center gap-2 text-[9px] text-orange-600 font-bold bg-orange-50/50 p-2 rounded-lg border border-orange-100">
            <AlertCircle size={10} />
            SECURE CONTEXT REQUIRED: GEOLOCATION MAY BE BLOCKED BY BROWSER ON HTTP
          </div>
        )}
      </div>
    </div>
  );
}
