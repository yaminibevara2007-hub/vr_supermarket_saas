"use client";

import { useState, useEffect, Suspense, useRef } from "react";
import { useRouter } from "next/navigation";
import { useCartStore } from "@/store/useCartStore";
import { useInstantCheckoutStore } from "@/store/useInstantCheckoutStore";
import {
  MapPin, Clock, CreditCard, CheckCircle2, ChevronRight,
  AlertCircle, Loader2, ShieldCheck, ShoppingBag, Wallet,
  Smartphone, Pencil, X, Save
} from "lucide-react";
import SafeImage from "@/components/SafeImage";
import ErrorBoundary from "@/components/ErrorBoundary";
import Link from "next/link";
import { withAuth, useAuth } from "@/context/AuthContext";
import LocationPicker from "@/components/LocationPicker";
import { useLocationStore } from "@/store/useLocationStore";

function CheckoutPage() {
  const router = useRouter();
  const { user } = useAuth();
  const { items, getCartTotal, clearCart } = useCartStore();
  const { instantCheckoutItem, clearInstantCheckoutItem } = useInstantCheckoutStore();
  const completedOrdersRef = useRef(new Set());
  const [searchMode, setSearchMode] = useState("");

  const [step, setStep] = useState(1);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState("");

  // ── Delivery Address State ────────────────────────────────────────────────
  const [profileAddress, setProfileAddress] = useState(null);   // from DB
  const [orderAddress, setOrderAddress] = useState("");          // used for this order
  const [isFetchingAddress, setIsFetchingAddress] = useState(true);
  const [isEditingAddress, setIsEditingAddress] = useState(false);
  const [draftAddress, setDraftAddress] = useState("");
  // ─────────────────────────────────────────────────────────────────────────

  const [formData, setFormData] = useState({
    deliverySlot: "slot-1",
    paymentMethod: "card",
  });
  const [paymentStatusMessage, setPaymentStatusMessage] = useState("");
  // Location states: idle | checking | prompt | detecting | geocoding | success | denied | error
  const [locationState, setLocationState] = useState({ status: "idle", message: "" });
  const [locationRetryCount, setLocationRetryCount] = useState(0);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      setSearchMode(params.get("mode") || "");
    }
  }, []);

  const cartItems = items || [];
  const isInstantCheckout = searchMode === "buy-now" && Boolean(instantCheckoutItem);
  const checkoutItems = isInstantCheckout ? [instantCheckoutItem] : cartItems;
  const subtotal = isInstantCheckout
    ? checkoutItems.reduce((sum, item) => sum + item.price * item.quantity, 0)
    : getCartTotal() || 0;

  const { address: storeAddress } = useLocationStore();

  // Sync draft address with global location store (auto-fill)
  useEffect(() => {
    if (storeAddress) {
      setDraftAddress(storeAddress);
    }
  }, [storeAddress]);

  // ── Fetch logged-in user's profile address on mount ───────────────────────
  useEffect(() => {
    if (!user) return;
    setIsFetchingAddress(true);
    fetch("/api/user/profile", { cache: "no-store" })
      .then((r) => r.json())
      .then((json) => {
        if (json.success && json.data) {
          const addr = json.data.address || "";
          setProfileAddress({
            name: json.data.name || user.name || "Customer",
            phone: json.data.phone || "",
            address: addr,
            email: json.data.email || user.email || "",
          });
          setOrderAddress(addr);
          setDraftAddress(addr);
        }
      })
      .catch(() => {
        // Fallback to session data silently
        setProfileAddress({
          name: user.name || "Customer",
          phone: "",
          address: "",
          email: user.email || "",
        });
      })
      .finally(() => setIsFetchingAddress(false));
  }, [user]);
  // ─────────────────────────────────────────────────────────────────────────

  if (checkoutItems.length === 0 && !isProcessing) {
    return (
      <div className="container mx-auto px-4 py-16 flex flex-col items-center justify-center min-h-[60vh]">
        <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center text-gray-400 mb-6">
          <ShoppingBag size={48} />
        </div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Your cart is empty</h2>
        <p className="text-gray-500 mb-8 text-center max-w-md">
          You need items in your cart to proceed to checkout.
        </p>
        <Link href="/" className="bg-[#1a6b3c] hover:bg-[#14532d] text-white px-8 py-3 rounded-md font-semibold transition-colors">
          Return to Shop
        </Link>
      </div>
    );
  }

  const deliveryFee = subtotal > 500 ? 0 : 50;
  const taxes = Math.round(subtotal * 0.05);
  const total = subtotal + deliveryFee + taxes;
 
  // ── Address helpers ───────────────────────────────────────────────────────

  // ── Address helpers ───────────────────────────────────────────────────────
  const handleSaveAddress = () => {
    setOrderAddress(draftAddress.trim());
    setIsEditingAddress(false);
  };

  const handleCancelEditAddress = () => {
    setDraftAddress(orderAddress);
    setIsEditingAddress(false);
  };
  // ─────────────────────────────────────────────────────────────────────────

  const handlePlaceOrder = async () => {
    if (checkoutItems.length === 0 || isProcessing) return;
    if (!orderAddress.trim()) {
      setError("Please add a delivery address before placing the order.");
      setStep(1);
      return;
    }
    setIsProcessing(true);
    setError("");
    try {
      if (formData.paymentMethod === "card" || formData.paymentMethod === "upi") {
        await handleRazorpayPayment(formData.paymentMethod);
      } else {
        await handleCashOnDelivery();
      }
    } catch (err) {
      console.error("Checkout Error:", err);
      setError(err.message || "An unexpected error occurred during checkout.");
      setIsProcessing(false);
    }
  };

  // ── Razorpay (Card + UPI) ─────────────────────────────────────────────────
  const handleRazorpayPayment = async (method) => {
    const ensureRazorpayLoaded = async () => {
      if (typeof window !== "undefined" && window.Razorpay) return true;
      return new Promise((resolve) => {
        const existingScript = document.querySelector('script[src="https://checkout.razorpay.com/v1/checkout.js"]');
        if (existingScript) {
          existingScript.addEventListener("load", () => resolve(Boolean(window.Razorpay)), { once: true });
          existingScript.addEventListener("error", () => resolve(false), { once: true });
          return;
        }
        const script = document.createElement("script");
        script.src = "https://checkout.razorpay.com/v1/checkout.js";
        script.async = true;
        script.onload = () => resolve(Boolean(window.Razorpay));
        script.onerror = () => resolve(false);
        document.body.appendChild(script);
      });
    };

    if (!process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID) {
      throw new Error("Payment setup is incomplete. Please contact support.");
    }

    const isScriptReady = await ensureRazorpayLoaded();
    if (!isScriptReady) {
      throw new Error("Unable to load secure payment gateway. Please check your connection and retry.");
    }

    // 1. Create Razorpay order on server (server recalculates amount from items)
    const orderRes = await fetch("/api/create-order", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items: checkoutItems }),
    });

    if (!orderRes.ok) {
      const errData = await orderRes.json().catch(() => ({}));
      throw new Error(errData.error || "Failed to initialize payment gateway.");
    }

    const orderData = await orderRes.json();

    // 2. Build Razorpay options
    const options = {
      key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
      amount: orderData.amount,
      currency: orderData.currency,
      name: "VR Supermarket",
      description: method === "upi" ? "UPI Payment" : "Card Payment",
      order_id: orderData.id,
      prefill: {
        name: profileAddress?.name || user?.name || "Customer",
        email: profileAddress?.email || user?.email || "",
        contact: profileAddress?.phone || "",
        method: method === "upi" ? "upi" : undefined,
      },
      handler: async function (response) {
        try {
          if (completedOrdersRef.current.has(response.razorpay_order_id)) {
            return;
          }

          setPaymentStatusMessage("Verifying payment securely...");
          const verifyRes = await fetch("/api/verify-payment", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              orderDetails: {
                amount: total,
                items: checkoutItems,
                paymentMethod: method,
                deliveryAddress: orderAddress,
                customerName: profileAddress?.name || user?.name || "Customer",
                customerEmail: profileAddress?.email || user?.email || "anonymous@vrsupermarket.com",
              },
            }),
          });

          const verifyJson = await verifyRes.json().catch(() => ({}));
          if (!verifyRes.ok || !verifyJson.success) {
            throw new Error(verifyJson.error || "Payment verification failed.");
          }
          completedOrdersRef.current.add(response.razorpay_order_id);
          completeCheckout(response.razorpay_order_id, method);
        } catch (err) {
          setError(
            (err.message || "Payment succeeded but verification failed.") +
              " Contact support with ID: " +
              response.razorpay_payment_id
          );
          setPaymentStatusMessage("");
          setIsProcessing(false);
        }
      },
      theme: { color: "#1a6b3c" },
      modal: {
        ondismiss: () => {
          setPaymentStatusMessage("");
          setIsProcessing(false);
          setError("Payment was cancelled. You can retry safely.");
        },
      },
    };

    if (window.Razorpay) {
      const rzp = new window.Razorpay(options);
      rzp.on("payment.failed", (res) => {
        setError(res.error?.description || "Payment failed. Please try again.");
        setPaymentStatusMessage("");
        setIsProcessing(false);
      });
      rzp.open();
    } else {
      throw new Error("Payment script not loaded. Please refresh the page.");
    }
  };
  // ─────────────────────────────────────────────────────────────────────────

  const handleCashOnDelivery = async () => {
    const orderId = "COD" + crypto.randomUUID().replace(/-/g, "").slice(0, 9).toUpperCase();
    if (completedOrdersRef.current.has(orderId)) return;

    // Save COD order to MongoDB
    const saveRes = await fetch("/api/save-cod-order", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        orderId,
        items: checkoutItems,
        amount: total,
        deliveryAddress: orderAddress,
        customerName: profileAddress?.name || user?.name || "Customer",
      }),
    });

    if (!saveRes.ok) {
      const errData = await saveRes.json().catch(() => ({}));
      throw new Error(errData.error || "Failed to save your order. Please try again.");
    }

    completedOrdersRef.current.add(orderId);
    completeCheckout(orderId, "cod");
  };

  const completeCheckout = (orderId, method) => {
    setPaymentStatusMessage("");
    if (isInstantCheckout) {
      clearInstantCheckoutItem();
    } else {
      clearCart();
    }
    router.push(`/receipt/${orderId}?method=${method}`);
  };

  return (
    <ErrorBoundary>
      <div className="bg-gray-50 min-h-screen py-8">
        <div className="container mx-auto px-4 lg:px-8 max-w-6xl">
          <h1 className="text-2xl font-bold text-gray-900 mb-8 flex items-center gap-2">
            <ShieldCheck className="text-[#1a6b3c]" size={28} />
            Secure Checkout
          </h1>

          <div className="flex flex-col lg:flex-row gap-8">
            {/* Main Checkout Steps */}
            <div className="lg:w-2/3 space-y-6">

              {/* ── Step 1: Delivery Address ── */}
              <div className={`bg-white rounded-xl shadow-sm border ${step === 1 ? "border-[#1a6b3c]" : "border-gray-200"} overflow-hidden transition-all duration-300`}>
                <div
                  className={`p-6 flex items-center justify-between cursor-pointer ${step === 1 ? "bg-green-50/50" : ""}`}
                  onClick={() => setStep(1)}
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold ${step === 1 ? "bg-[#1a6b3c] text-white" : "bg-gray-200 text-gray-600"}`}>1</div>
                    <h2 className="text-lg font-bold text-gray-900">Delivery Address</h2>
                  </div>
                  {step > 1 && <CheckCircle2 className="text-green-500" size={24} />}
                </div>

                {step === 1 && (
                  <div className="p-6 pt-0 border-t border-gray-100">
                    {isFetchingAddress ? (
                      <div className="flex items-center gap-2 py-6 text-gray-500">
                        <Loader2 className="animate-spin" size={18} />
                        <span className="text-sm">Loading your address...</span>
                      </div>
                    ) : (
                      <div className="mt-4">
                        {/* Address Card */}
                        {!isEditingAddress ? (
                          <div className="border border-[#1a6b3c] bg-green-50 rounded-lg p-4">
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex gap-3">
                                <MapPin size={18} className="text-[#1a6b3c] shrink-0 mt-0.5" />
                                <div>
                                  <div className="flex items-center gap-2 mb-1">
                                    <span className="font-bold text-gray-900">
                                      {profileAddress?.name || user?.name || "Customer"}
                                    </span>
                                    <span className="bg-gray-200 text-gray-700 text-[10px] px-2 py-0.5 rounded font-bold uppercase tracking-wider">
                                      Default
                                    </span>
                                  </div>
                                  {profileAddress?.phone && (
                                    <p className="text-sm text-gray-600 mb-1">{profileAddress.phone}</p>
                                  )}
                                  {orderAddress ? (
                                    <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-line">{orderAddress}</p>
                                  ) : (
                                    <p className="text-sm text-orange-600 font-medium">
                                      No address saved. Please add one below.
                                    </p>
                                  )}
                                </div>
                              </div>
                              <button
                                onClick={() => { setDraftAddress(orderAddress); setIsEditingAddress(true); }}
                                className="text-[#1a6b3c] hover:text-[#14532d] shrink-0 p-1"
                                title="Update delivery address"
                              >
                                <Pencil size={15} />
                              </button>
                            </div>
                          </div>
                        ) : (
                          /* Inline address editor */
                          <div className="border border-[#1a6b3c] bg-green-50 rounded-lg p-4">
                            <p className="text-sm font-semibold text-gray-700 mb-2">Update Delivery Address</p>
                            <LocationPicker className="mb-4" />
                            <textarea
                              value={draftAddress}
                              onChange={(e) => setDraftAddress(e.target.value)}
                              rows={3}
                              placeholder="Flat/House no., Street, Area, City, State, Pincode"
                              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-[#1a6b3c]/30 focus:border-[#1a6b3c] outline-none resize-none"
                            />
                            <p className="text-xs text-gray-500 mt-1">
                              This updates the address for this order only. To update your profile address, visit{" "}
                              <Link href="/profile" className="text-[#1a6b3c] underline">My Profile</Link>.
                            </p>
                            <div className="flex gap-2 mt-3">
                              <button
                                onClick={handleSaveAddress}
                                className="flex items-center gap-1.5 bg-[#1a6b3c] text-white text-sm font-semibold px-4 py-2 rounded-lg hover:bg-[#14532d] transition-colors"
                              >
                                <Save size={14} /> Use This Address
                              </button>
                              <button
                                onClick={handleCancelEditAddress}
                                className="flex items-center gap-1.5 text-gray-600 bg-gray-100 text-sm font-semibold px-4 py-2 rounded-lg hover:bg-gray-200 transition-colors"
                              >
                                <X size={14} /> Cancel
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    <div className="mt-6 flex justify-end">
                      <button
                        onClick={() => {
                          if (!orderAddress.trim()) {
                            setError("Please add a delivery address to continue.");
                            return;
                          }
                          setError("");
                          setStep(2);
                        }}
                        className="bg-[#1a6b3c] text-white px-6 py-2.5 rounded-md font-semibold hover:bg-[#14532d] transition-colors shadow-sm"
                      >
                        Deliver Here
                      </button>
                    </div>
                    {error && step === 1 && (
                      <p className="text-red-600 text-sm mt-2 flex items-center gap-1">
                        <AlertCircle size={14} /> {error}
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* ── Step 2: Delivery Slot ── */}
              <div className={`bg-white rounded-xl shadow-sm border ${step === 2 ? "border-[#1a6b3c]" : "border-gray-200"} overflow-hidden transition-all duration-300`}>
                <div
                  className={`p-6 flex items-center justify-between ${step > 1 ? "cursor-pointer" : "opacity-50"} ${step === 2 ? "bg-green-50/50" : ""}`}
                  onClick={() => step > 1 && setStep(2)}
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold ${step === 2 ? "bg-[#1a6b3c] text-white" : "bg-gray-200 text-gray-600"}`}>2</div>
                    <h2 className="text-lg font-bold text-gray-900">Delivery Slot</h2>
                  </div>
                  {step > 2 && <CheckCircle2 className="text-green-500" size={24} />}
                </div>

                {step === 2 && (
                  <div className="p-6 pt-0 border-t border-gray-100">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
                      <label className={`border rounded-lg p-4 cursor-pointer transition-colors ${formData.deliverySlot === "slot-1" ? "border-[#1a6b3c] bg-green-50" : "border-gray-200 hover:border-gray-300"}`}>
                        <div className="flex items-center gap-3 mb-2">
                          <input type="radio" name="slot" checked={formData.deliverySlot === "slot-1"} onChange={() => setFormData({ ...formData, deliverySlot: "slot-1" })} className="text-[#1a6b3c]" />
                          <span className="font-bold text-gray-900">Today</span>
                        </div>
                        <p className="text-sm text-gray-600 ml-6 flex items-center gap-1.5"><Clock size={14} /> 4:00 PM - 6:00 PM</p>
                      </label>
                      <label className={`border rounded-lg p-4 cursor-pointer transition-colors ${formData.deliverySlot === "slot-2" ? "border-[#1a6b3c] bg-green-50" : "border-gray-200 hover:border-gray-300"}`}>
                        <div className="flex items-center gap-3 mb-2">
                          <input type="radio" name="slot" checked={formData.deliverySlot === "slot-2"} onChange={() => setFormData({ ...formData, deliverySlot: "slot-2" })} className="text-[#1a6b3c]" />
                          <span className="font-bold text-gray-900">Tomorrow</span>
                        </div>
                        <p className="text-sm text-gray-600 ml-6 flex items-center gap-1.5"><Clock size={14} /> 8:00 AM - 10:00 AM</p>
                      </label>
                    </div>
                    <div className="mt-6 flex justify-end">
                      <button onClick={() => setStep(3)} className="bg-[#1a6b3c] text-white px-6 py-2.5 rounded-md font-semibold hover:bg-[#14532d] transition-colors shadow-sm">
                        Continue to Payment
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* ── Step 3: Payment ── */}
              <div className={`bg-white rounded-xl shadow-sm border ${step === 3 ? "border-[#1a6b3c]" : "border-gray-200"} overflow-hidden transition-all duration-300`}>
                <div
                  className={`p-6 flex items-center justify-between ${step > 2 ? "cursor-pointer" : "opacity-50"} ${step === 3 ? "bg-green-50/50" : ""}`}
                  onClick={() => step > 2 && setStep(3)}
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold ${step === 3 ? "bg-[#1a6b3c] text-white" : "bg-gray-200 text-gray-600"}`}>3</div>
                    <h2 className="text-lg font-bold text-gray-900">Payment Options</h2>
                  </div>
                </div>

                {step === 3 && (
                  <div className="p-6 pt-0 border-t border-gray-100">
                    {error && (
                      <div className="mb-4 bg-red-50 text-red-600 p-3 rounded-md text-sm flex items-start gap-2 border border-red-100">
                        <AlertCircle size={18} className="shrink-0 mt-0.5" />
                        <span>{error}</span>
                      </div>
                    )}
                    {paymentStatusMessage && (
                      <div className="mb-4 bg-blue-50 text-blue-700 p-3 rounded-md text-sm flex items-start gap-2 border border-blue-100">
                        <Loader2 size={18} className="shrink-0 mt-0.5 animate-spin" />
                        <span>{paymentStatusMessage}</span>
                      </div>
                    )}

                    <div className="space-y-3 mt-4">
                      {/* Credit / Debit Card */}
                      <label className={`block border rounded-lg p-4 cursor-pointer transition-colors ${formData.paymentMethod === "card" ? "border-[#1a6b3c] bg-green-50" : "border-gray-200 hover:border-gray-300"}`}>
                        <div className="flex items-center gap-3">
                          <input type="radio" name="payment" checked={formData.paymentMethod === "card"} onChange={() => setFormData({ ...formData, paymentMethod: "card" })} className="text-[#1a6b3c]" />
                          <span className="font-bold text-gray-900 flex items-center gap-2">
                            Credit / Debit Card <CreditCard size={18} className="text-gray-400" />
                          </span>
                        </div>
                        {formData.paymentMethod === "card" && (
                          <p className="text-xs text-gray-500 ml-6 mt-1">Powered by Razorpay — Visa, Mastercard, RuPay accepted</p>
                        )}
                      </label>

                      {/* UPI via Razorpay */}
                      <label className={`block border rounded-lg p-4 cursor-pointer transition-colors ${formData.paymentMethod === "upi" ? "border-[#1a6b3c] bg-green-50" : "border-gray-200 hover:border-gray-300"}`}>
                        <div className="flex items-center gap-3">
                          <input type="radio" name="payment" checked={formData.paymentMethod === "upi"} onChange={() => setFormData({ ...formData, paymentMethod: "upi" })} className="text-[#1a6b3c]" />
                          <span className="font-bold text-gray-900 flex items-center gap-2">
                            UPI <Smartphone size={18} className="text-gray-400" />
                          </span>
                        </div>
                        {formData.paymentMethod === "upi" && (
                          <p className="text-xs text-gray-500 ml-6 mt-1">Pay via GPay, PhonePe, Paytm, BHIM &amp; more — powered by Razorpay</p>
                        )}
                      </label>

                      {/* Cash on Delivery */}
                      <label className={`block border rounded-lg p-4 cursor-pointer transition-colors ${formData.paymentMethod === "cod" ? "border-[#1a6b3c] bg-green-50" : "border-gray-200 hover:border-gray-300"}`}>
                        <div className="flex items-center gap-3">
                          <input type="radio" name="payment" checked={formData.paymentMethod === "cod"} onChange={() => setFormData({ ...formData, paymentMethod: "cod" })} className="text-[#1a6b3c]" />
                          <span className="font-bold text-gray-900 flex items-center gap-2">
                            Cash on Delivery <Wallet size={18} className="text-gray-400" />
                          </span>
                        </div>
                      </label>
                    </div>

                    <div className="mt-8">
                      <button
                        onClick={handlePlaceOrder}
                        disabled={isProcessing}
                        className="w-full bg-[#1a6b3c] text-white py-3.5 rounded-md font-bold text-lg hover:bg-[#14532d] transition-colors flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed shadow-md"
                      >
                        {isProcessing ? (
                          <>
                            <Loader2 className="animate-spin" size={20} />
                            {formData.paymentMethod === "cod" ? "Placing Order..." : "Securely Processing..."}
                          </>
                        ) : (
                          `Confirm Order (₹${total})`
                        )}
                      </button>
                      <p className="text-xs text-center text-gray-500 mt-4 flex items-center justify-center gap-1">
                        <ShieldCheck size={14} className="text-green-600" /> Secure Checkout Verified
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Right Sidebar — Order Summary */}
            <div className="lg:w-1/3">
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 sticky top-24">
                <h2 className="text-lg font-bold text-gray-900 mb-4 border-b border-gray-100 pb-4">Order Summary</h2>
                {isInstantCheckout && (
                  <div className="mb-4 inline-flex items-center rounded-full bg-orange-100 text-orange-700 px-3 py-1 text-xs font-semibold">
                    Buy Now Checkout
                  </div>
                )}

                <div className="space-y-4 text-sm text-gray-600 mb-6 max-h-[300px] overflow-y-auto pr-2">
                  {checkoutItems.map((item) => (
                    <div key={item.id} className="flex justify-between gap-4">
                      <div className="flex gap-3">
                        <div className="w-12 h-12 bg-gray-100 rounded overflow-hidden relative shrink-0">
                          <SafeImage src={item.image} alt={item.name} fill className="object-cover" />
                        </div>
                        <div>
                          <p className="font-medium text-gray-900 line-clamp-1">{item.name}</p>
                          <p className="text-xs text-gray-500">Qty: {item.quantity} × ₹{item.price}</p>
                        </div>
                      </div>
                      <span className="font-semibold text-gray-900 shrink-0">₹{item.price * item.quantity}</span>
                    </div>
                  ))}
                </div>

                <div className="border-t border-gray-200 pt-4 space-y-3 text-sm text-gray-600">
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span className="font-medium text-gray-900">₹{subtotal}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Delivery Fee</span>
                    {deliveryFee === 0
                      ? <span className="font-medium text-green-600">FREE</span>
                      : <span className="font-medium text-gray-900">₹{deliveryFee}</span>
                    }
                  </div>
                  <div className="flex justify-between">
                    <span>Taxes (5%)</span>
                    <span className="font-medium text-gray-900">₹{taxes}</span>
                  </div>
                </div>

                <div className="border-t border-gray-200 pt-4 mt-4">
                  <div className="flex justify-between items-center">
                    <span className="text-lg font-bold text-gray-900">Grand Total</span>
                    <span className="text-2xl font-bold text-[#1a6b3c]">₹{total}</span>
                  </div>
                </div>

                {/* Delivering to summary */}
                {orderAddress && (
                  <div className="mt-4 border-t border-gray-100 pt-4">
                    <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1">Delivering to</p>
                    <p className="text-xs text-gray-600 leading-relaxed line-clamp-2">{orderAddress}</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </ErrorBoundary>
  );
}

// Wrapper component to handle Suspense boundary for useSearchParams
function CheckoutPageWrapper() {
  return (
    <Suspense fallback={
      <div className="container mx-auto px-4 py-16 flex flex-col items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 animate-spin text-[#1a6b3c] mb-4" />
        <p className="text-gray-600">Loading checkout...</p>
      </div>
    }>
      <CheckoutPageWithAuth />
    </Suspense>
  );
}

// Apply withAuth inside the Suspense boundary
const ProtectedCheckoutPage = withAuth(CheckoutPage);

function CheckoutPageWithAuth() {
  return <ProtectedCheckoutPage />;
}

export default CheckoutPageWrapper;
