"use client";

import { useCartStore } from "@/store/useCartStore";
import { Trash2, ShoppingBag, ArrowRight, Minus, Plus, ShieldCheck, Loader2 } from "lucide-react";
import Link from "next/link";
import { useState, useEffect } from "react";
import SafeImage from "@/components/SafeImage";
import ErrorBoundary from "@/components/ErrorBoundary";

export default function CartPage() {
  const { items, removeItem, updateQuantity, getCartTotal } = useCartStore();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return (
    <div className="min-h-screen flex items-center justify-center">
      <Loader2 className="animate-spin text-[#1a6b3c]" size={32} />
    </div>
  );

  const cartItems = items || [];
  const subtotal = getCartTotal() || 0;
  const deliveryFee = subtotal > 500 ? 0 : 50;
  const total = subtotal + deliveryFee;

  if (cartItems.length === 0) {
    return (
      <div className="container mx-auto px-4 py-20 text-center">
        <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center text-gray-400 mx-auto mb-6">
          <ShoppingBag size={48} />
        </div>
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Your cart is empty</h1>
        <p className="text-gray-500 mb-8 max-w-md mx-auto">
          Looks like you haven't added anything to your cart yet. Explore our fresh categories and find something you love!
        </p>
        <Link href="/" className="inline-flex items-center gap-2 bg-[#1a6b3c] text-white px-8 py-3 rounded-md font-bold hover:bg-[#14532d] transition-colors">
          Start Shopping <ArrowRight size={20} />
        </Link>
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <div className="bg-gray-50 min-h-screen py-10">
        <div className="container mx-auto px-4 lg:px-8 max-w-6xl">
          <h1 className="text-3xl font-bold text-gray-900 mb-8 flex items-center gap-2">
            Shopping Cart <span className="text-lg font-normal text-gray-500">({cartItems.length} items)</span>
          </h1>

          <div className="flex flex-col lg:flex-row gap-8">
            {/* Cart Items List */}
            <div className="lg:w-2/3 space-y-4">
              {cartItems.map((item) => (
                <div key={item?.id} className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex items-center gap-4 group">
                  <div className="w-24 h-24 bg-gray-100 rounded-lg overflow-hidden relative shrink-0">
                    <SafeImage src={item?.image} alt={item?.name} fill className="object-cover" />
                  </div>
                  
                  <div className="flex-grow">
                    <h3 className="font-bold text-gray-900 mb-1">{item?.name}</h3>
                    <p className="text-xs text-gray-500 mb-3">{item?.unit}</p>
                    <div className="flex items-center gap-3">
                      <div className="flex items-center border border-gray-200 rounded-md">
                        <button 
                          onClick={() => updateQuantity(item?.id, item?.quantity - 1)}
                          className="p-1 hover:bg-gray-50 text-gray-600 transition-colors"
                        >
                          <Minus size={16} />
                        </button>
                        <span className="w-8 text-center text-sm font-bold">{item?.quantity}</span>
                        <button 
                          onClick={() => updateQuantity(item?.id, item?.quantity + 1)}
                          className="p-1 hover:bg-gray-50 text-gray-600 transition-colors"
                        >
                          <Plus size={16} />
                        </button>
                      </div>
                      <button 
                        onClick={() => removeItem(item?.id)}
                        className="text-gray-400 hover:text-red-500 transition-colors"
                        title="Remove item"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <p className="font-bold text-gray-900">₹{item?.price * item?.quantity}</p>
                    <p className="text-xs text-gray-400">₹{item?.price} / unit</p>
                  </div>
                </div>
              ))}
            </div>

            {/* Order Summary Sidebar */}
            <div className="lg:w-1/3">
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 sticky top-24">
                <h2 className="text-xl font-bold text-gray-900 mb-6 pb-4 border-b border-gray-100">Order Summary</h2>
                
                <div className="space-y-4 mb-6">
                  <div className="flex justify-between text-gray-600">
                    <span>Subtotal</span>
                    <span className="font-bold text-gray-900">₹{subtotal}</span>
                  </div>
                  <div className="flex justify-between text-gray-600">
                    <span>Delivery Fee</span>
                    {deliveryFee === 0 ? (
                      <span className="text-green-600 font-bold uppercase text-xs">Free</span>
                    ) : (
                      <span className="font-bold text-gray-900">₹{deliveryFee}</span>
                    )}
                  </div>
                  {deliveryFee > 0 && (
                    <div className="bg-green-50 p-3 rounded-md border border-green-100">
                      <p className="text-[11px] text-green-700 leading-tight">
                        Add <span className="font-bold text-green-800">₹{501 - subtotal}</span> more to get <span className="font-bold uppercase">Free Delivery</span>!
                      </p>
                    </div>
                  )}
                </div>

                <div className="border-t border-gray-100 pt-4 mb-8">
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-lg font-bold text-gray-900">Total Amount</span>
                    <span className="text-2xl font-bold text-[#1a6b3c]">₹{total}</span>
                  </div>
                  <p className="text-[10px] text-gray-400">Inclusive of all taxes</p>
                </div>

                <Link 
                  href="/checkout" 
                  className="w-full bg-[#1a6b3c] text-white py-3.5 rounded-lg font-bold text-center flex items-center justify-center gap-2 hover:bg-[#14532d] transition-all shadow-md active:scale-[0.98]"
                >
                  Proceed to Checkout <ArrowRight size={20} />
                </Link>

                <div className="mt-6 flex flex-col items-center gap-3">
                  <p className="text-[11px] text-gray-400 flex items-center gap-1">
                    <ShieldCheck size={14} className="text-[#1a6b3c]" /> 100% Safe & Secure Payments
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </ErrorBoundary>
  );
}
