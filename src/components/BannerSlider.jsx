"use client";

import React, { useState, useEffect, useCallback } from "react";
import { ChevronLeft, ChevronRight, Megaphone, Sparkles, AlertCircle } from "lucide-react";
import { useAnnouncementStore } from "@/store/useAnnouncementStore";

/**
 * BannerSlider
 * 
 * An isolated, performance-optimized announcement slider.
 * Features:
 * - Auto-slide with pause on hover
 * - Strict isolation to the Home Page
 * - Responsive fixed-height design to prevent Layout Shift
 */
export default function BannerSlider() {
  const { announcements, loading, fetchAnnouncements } = useAnnouncementStore();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  // 1. Initial Fetch (Isolated to this component's mount)
  useEffect(() => {
    fetchAnnouncements();
  }, [fetchAnnouncements]);

  // 2. Navigation Logic
  const handleNext = useCallback(() => {
    if (announcements.length === 0) return;
    setCurrentIndex((prev) => (prev + 1) % announcements.length);
  }, [announcements.length]);

  const handlePrev = useCallback(() => {
    if (announcements.length === 0) return;
    setCurrentIndex((prev) => (prev - 1 + announcements.length) % announcements.length);
  }, [announcements.length]);

  // 3. Auto-slide Interval with Cleanup
  useEffect(() => {
    if (announcements.length <= 1 || isPaused) return;

    const interval = setInterval(handleNext, 5000); // Slide every 5 seconds
    
    // CRITICAL: Cleanup interval on unmount or state change to prevent memory leaks
    return () => clearInterval(interval);
  }, [announcements.length, handleNext, isPaused]);

  // ── Render States ─────────────────────────────────────────────────────────

  if (loading) {
    return (
      <div className="w-full h-16 md:h-20 bg-gray-50 flex items-center justify-center animate-pulse border-b border-gray-100">
        <div className="w-1/3 h-2 bg-gray-200 rounded-full"></div>
      </div>
    );
  }

  if (announcements.length === 0) return null; // Isolated: renders nothing if no data

  const current = announcements[currentIndex];

  return (
    <section 
      className="relative w-full h-16 md:h-20 overflow-hidden bg-gradient-to-r from-[#1a6b3c] to-[#14532d] text-white shadow-md select-none"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      <div className="container mx-auto h-full px-4 flex items-center justify-center relative">
        
        {/* Previous Button */}
        {announcements.length > 1 && (
          <button 
            onClick={handlePrev}
            className="absolute left-2 md:left-4 p-1 rounded-full hover:bg-white/10 transition-colors z-10"
            aria-label="Previous announcement"
          >
            <ChevronLeft size={20} />
          </button>
        )}

        {/* Content Area (Animated Transition) */}
        <div className="flex items-center gap-3 md:gap-5 px-8 text-center animate-in fade-in slide-in-from-bottom-2 duration-500">
          <div className="hidden sm:flex w-8 h-8 rounded-full bg-white/20 items-center justify-center shrink-0">
            {current.category === "Important" ? <AlertCircle size={16} /> : 
             current.category === "Offer" ? <Sparkles size={16} /> : 
             <Megaphone size={16} />}
          </div>
          
          <div className="flex flex-col items-center sm:items-start overflow-hidden">
            <span className="text-[10px] md:text-[11px] font-black uppercase tracking-[0.2em] text-green-300 mb-0.5">
              {current.category || "Announcement"}
            </span>
            <h2 className="text-sm md:text-base font-bold truncate max-w-[280px] sm:max-w-md md:max-w-2xl leading-tight">
              {current.title}: <span className="font-medium text-white/90">{current.content}</span>
            </h2>
          </div>
        </div>

        {/* Next Button */}
        {announcements.length > 1 && (
          <button 
            onClick={handleNext}
            className="absolute right-2 md:right-4 p-1 rounded-full hover:bg-white/10 transition-colors z-10"
            aria-label="Next announcement"
          >
            <ChevronRight size={20} />
          </button>
        )}

        {/* Pagination Dots */}
        {announcements.length > 1 && (
          <div className="absolute bottom-1.5 flex gap-1.5">
            {announcements.map((_, i) => (
              <div 
                key={i}
                className={`h-1 rounded-full transition-all duration-300 ${i === currentIndex ? "w-4 bg-white" : "w-1 bg-white/30"}`}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
