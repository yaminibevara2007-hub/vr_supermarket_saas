"use client";

import Link from "next/link";
import { use, useEffect, useState } from "react";
import { CheckCircle, Download, ShoppingBag, Receipt, Loader2, AlertCircle, MapPin } from "lucide-react";
import { downloadReceipt } from "@/lib/receiptDownloader";
import { useAuth } from "@/context/AuthContext";

export default function ReceiptPage({ params }) {
  const unwrappedParams = use(params);
  const orderId = unwrappedParams.orderId;
  const paymentMethod = typeof window !== "undefined"
    ? new URLSearchParams(window.location.search).get("method") || "card"
    : "card";
  const { isLoading: authLoading } = useAuth();

  const [date] = useState(() =>
    new Date().toLocaleString("en-IN", {
      day: "numeric",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })
  );
  const [isDownloading, setIsDownloading] = useState(false);
  const [orderData, setOrderData] = useState(null);
  const [isLoadingOrder, setIsLoadingOrder] = useState(true);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    if (authLoading) return;
    setIsLoadingOrder(true);
    setLoadError("");
    fetch(`/api/user/orders/${encodeURIComponent(orderId)}`, { cache: "no-store" })
      .then((res) => res.json())
      .then((json) => {
        if (!json.success || !json.data) {
          throw new Error(json.error || "Order details are not available.");
        }
        setOrderData(json.data);
      })
      .catch((err) => setLoadError(err.message || "Unable to load receipt details."))
      .finally(() => setIsLoadingOrder(false));
  }, [orderId, authLoading]);

  const handleDownload = () => {
    setIsDownloading(true);
    try {
      if (!orderData) return;
      const subtotal = (orderData.items || []).reduce(
        (sum, item) => sum + Number(item.price || 0) * Number(item.quantity || 0),
        0
      );
      const deliveryFee = subtotal > 500 ? 0 : 50;
      const taxes = Math.round(subtotal * 0.05);
      downloadReceipt({
        orderId: orderData.orderId,
        date,
        paymentMethod: orderData.paymentMethod || paymentMethod,
        customer: {
          name: orderData.customerName || "Customer",
          email: orderData.customerEmail || "",
          phone: "",
          address: orderData.deliveryAddress || "",
        },
        items: orderData.items || [],
        subtotal,
        deliveryFee,
        taxes,
        total: orderData.amount || subtotal + deliveryFee + taxes,
      });
    } catch (err) {
      console.error("Download error:", err);
    } finally {
      setIsDownloading(false);
    }
  };

  if (isLoadingOrder) {
    return (
      <div className="bg-gray-50 min-h-screen flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="animate-spin text-[#1a6b3c]" size={40} />
          <p className="text-gray-500 font-medium">Loading your payment receipt...</p>
        </div>
      </div>
    );
  }

  if (!orderData) {
    return (
      <div className="bg-gray-50 min-h-screen flex items-center justify-center px-4">
        <div className="bg-white border border-red-200 rounded-xl p-6 max-w-lg w-full">
          <div className="text-red-600 flex items-start gap-2 mb-4">
            <AlertCircle size={20} className="shrink-0 mt-0.5" />
            <p className="font-semibold">{loadError || "Could not load receipt details."}</p>
          </div>
          <Link href="/my-orders" className="text-[#1a6b3c] font-semibold hover:underline">
            View My Orders
          </Link>
        </div>
      </div>
    );
  }

  const subtotal = (orderData.items || []).reduce(
    (sum, item) => sum + Number(item.price || 0) * Number(item.quantity || 0),
    0
  );
  const deliveryFee = subtotal > 500 ? 0 : 50;
  const taxes = Math.round(subtotal * 0.05);
  const grandTotal = orderData.amount || subtotal + deliveryFee + taxes;

  return (
    <div className="bg-gray-50 min-h-screen py-12">
      <div className="container mx-auto px-4 max-w-3xl">
        
        {/* Success Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-green-100 text-green-600 rounded-full mb-6 shadow-sm">
            <CheckCircle size={40} />
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Order Confirmed!</h1>
          <p className="text-gray-500">
            Thank you for shopping with us. Your order <span className="font-bold text-gray-700">#{orderId}</span> has been received.
          </p>
        </div>

        {/* Receipt Card */}
        <div id="receipt-content" className="bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden mb-8">
          {/* Brand Header */}
          <div className="bg-[#1a6b3c] p-8 text-white flex justify-between items-center">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <div className="bg-white text-[#1a6b3c] w-8 h-8 rounded flex items-center justify-center font-bold">VR</div>
                <span className="text-xl font-bold tracking-tight">VR SUPERMARKET</span>
              </div>
              <p className="text-green-100 text-sm opacity-80">Premium Quality Groceries</p>
            </div>
            <div className="text-right">
              <h2 className="text-2xl font-bold mb-1">INVOICE</h2>
              <p className="text-green-100 text-sm">{date}</p>
            </div>
          </div>

          <div className="p-8">
            {/* Customer Details */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-10 pb-8 border-b border-gray-100">
              <div>
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-3">Billed To</p>
                <h3 className="font-bold text-gray-900 text-lg mb-1">{orderData.customerName || "Customer"}</h3>
                <p className="text-gray-600 text-sm">{orderData.customerEmail}</p>
                <div className="mt-3 flex items-start gap-2 text-gray-500 text-sm">
                  <MapPin size={16} className="shrink-0 mt-0.5" />
                  <p>{orderData.deliveryAddress || "Address unavailable"}</p>
                </div>
              </div>
              <div className="md:text-right">
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-3">Order Info</p>
                <p className="text-sm font-semibold text-gray-800">Payment: <span className="text-[#1a6b3c] uppercase">{orderData.paymentMethod || paymentMethod}</span></p>
                <p className="text-sm text-gray-600 mt-1">Status: <span className="bg-green-100 text-green-700 px-2 py-0.5 rounded text-[10px] font-bold">SUCCESS</span></p>
                <p className="text-sm text-gray-600 mt-1">Estimated Delivery: Today (4-6 PM)</p>
              </div>
            </div>

            {/* Order Items */}
            <div className="mb-10">
              <div className="grid grid-cols-12 gap-4 pb-4 border-b border-gray-100 text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                <div className="col-span-6">Product Description</div>
                <div className="col-span-2 text-center">Qty</div>
                <div className="col-span-2 text-center">Rate</div>
                <div className="col-span-2 text-right">Amount</div>
              </div>

              <div className="py-4 space-y-4">
                {(orderData.items || []).map((item, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-4 items-center text-sm">
                    <div className="col-span-6 font-semibold text-gray-800">{item.name}</div>
                    <div className="col-span-2 text-center text-gray-600">{item.quantity}</div>
                    <div className="col-span-2 text-center text-gray-600">₹{item.price}</div>
                    <div className="col-span-2 text-right font-bold text-gray-900">₹{item.price * item.quantity}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Totals Section */}
            <div className="flex justify-end pt-8 border-t border-gray-100">
              <div className="w-full max-w-xs space-y-3">
                <div className="flex justify-between text-sm text-gray-500">
                  <span>Subtotal</span>
                  <span className="font-semibold text-gray-900">₹{subtotal}</span>
                </div>
                <div className="flex justify-between text-sm text-gray-500">
                  <span>Delivery Fee</span>
                  <span className="font-semibold text-green-600">{deliveryFee === 0 ? 'FREE' : `₹${deliveryFee}`}</span>
                </div>
                <div className="flex justify-between text-sm text-gray-500">
                  <span>Taxes (5%)</span>
                  <span className="font-semibold text-gray-900">₹{taxes}</span>
                </div>
                <div className="flex justify-between items-center pt-4 border-t border-gray-200 mt-2">
                  <span className="text-base font-bold text-gray-900">Grand Total</span>
                  <span className="text-3xl font-extrabold text-[#1a6b3c]">₹{grandTotal}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
          <button 
            onClick={handleDownload}
            disabled={isDownloading}
            className="w-full sm:w-auto bg-white border-2 border-[#1a6b3c] text-[#1a6b3c] px-8 py-3.5 rounded-xl font-bold hover:bg-green-50 transition-all flex items-center justify-center gap-2 shadow-sm disabled:opacity-50"
          >
            {isDownloading ? <Loader2 className="animate-spin" size={20} /> : <Download size={20} />}
            Download Receipt
          </button>
          
          <Link href="/" className="w-full sm:w-auto bg-[#1a6b3c] text-white px-10 py-4 rounded-xl font-bold hover:bg-[#14532d] transition-all flex items-center justify-center gap-2 shadow-lg hover:shadow-xl active:scale-[0.98]">
            <ShoppingBag size={20} /> Continue Shopping
          </Link>
        </div>

        <p className="text-center text-gray-400 text-xs mt-12 flex items-center justify-center gap-1.5">
          <Receipt size={14} /> This receipt has been automatically sent to your registered email.
        </p>

      </div>
    </div>
  );
}
