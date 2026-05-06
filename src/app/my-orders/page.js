"use client";

import Link from "next/link";
import { Package, ArrowRight, ShoppingBag, Loader2, AlertCircle, Clock, CheckCircle2, Truck, XCircle } from "lucide-react";
import { useState, useEffect } from "react";
import { withAuth } from "@/context/AuthContext";
import SafeImage from "@/components/SafeImage";

// Status badge config
const STATUS_CONFIG = {
  Processing:       { color: "bg-blue-50 text-blue-700 border-blue-200",    icon: Clock,          label: "Processing" },
  "Out for Delivery":{ color: "bg-orange-50 text-orange-700 border-orange-200", icon: Truck,       label: "Out for Delivery" },
  Delivered:        { color: "bg-green-50 text-green-700 border-green-200", icon: CheckCircle2,   label: "Delivered" },
  Cancelled:        { color: "bg-red-50 text-red-700 border-red-200",       icon: XCircle,        label: "Cancelled" },
};

function StatusBadge({ status }) {
  const config = STATUS_CONFIG[status] || STATUS_CONFIG["Processing"];
  const Icon = config.icon;
  return (
    <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${config.color}`}>
      <Icon size={12} />
      {config.label}
    </span>
  );
}

function MyOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [expandedOrder, setExpandedOrder] = useState(null);

  useEffect(() => {
    fetch("/api/user/orders")
      .then((r) => r.json())
      .then((json) => {
        if (json.success) {
          setOrders(json.data || []);
        } else {
          setError(json.error || "Failed to load orders.");
        }
      })
      .catch(() => setError("Network error. Please refresh and try again."))
      .finally(() => setIsLoading(false));
  }, []);

  if (isLoading) {
    return (
      <div className="bg-gray-50 min-h-screen flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="animate-spin text-[#1a6b3c]" size={40} />
          <p className="text-gray-500 font-medium">Loading your orders...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gray-50 min-h-screen py-12">
      <div className="container mx-auto px-4 max-w-4xl">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">My Orders</h1>

        {error && (
          <div className="mb-6 bg-red-50 text-red-600 p-4 rounded-lg flex items-center gap-2 border border-red-200">
            <AlertCircle size={18} className="shrink-0" />
            <span className="text-sm font-medium">{error}</span>
          </div>
        )}

        {orders.length === 0 && !error ? (
          <div className="bg-white border border-gray-200 rounded-xl p-12 flex flex-col items-center justify-center shadow-sm text-center">
            <div className="w-24 h-24 bg-gray-50 rounded-full flex items-center justify-center text-gray-300 mb-6 border border-gray-100">
              <Package size={48} />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-3">No orders yet</h2>
            <p className="text-gray-500 mb-8 max-w-md">
              Start shopping to see your orders here. Fresh groceries and daily essentials delivered to your door.
            </p>
            <Link
              href="/"
              className="bg-[#1a6b3c] hover:bg-[#14532d] text-white px-8 py-3.5 rounded-md font-bold transition-colors shadow-sm inline-flex items-center gap-2"
            >
              <ShoppingBag size={18} /> Start Shopping
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => {
              const isExpanded = expandedOrder === order._id;
              const date = new Date(order.createdAt).toLocaleDateString("en-IN", {
                day: "numeric", month: "short", year: "numeric",
              });
              const itemCount = order.items?.reduce((sum, i) => sum + (i.quantity || 1), 0) || 0;

              return (
                <div
                  key={order._id}
                  className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden"
                >
                  {/* Order Header */}
                  <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        <p className="text-xs font-bold text-gray-400 uppercase tracking-wide">Order</p>
                        <p className="text-xs font-mono text-gray-600 bg-gray-100 px-2 py-0.5 rounded truncate max-w-[200px]">
                          #{order.orderId}
                        </p>
                        <StatusBadge status={order.status} />
                      </div>
                      <div className="flex items-center gap-3 text-sm text-gray-500 flex-wrap">
                        <span>{date}</span>
                        <span className="text-gray-300">•</span>
                        <span>{itemCount} item{itemCount !== 1 ? "s" : ""}</span>
                        <span className="text-gray-300">•</span>
                        <span className="uppercase text-xs font-semibold">
                          {order.paymentMethod === "cod" ? "Cash on Delivery" :
                           order.paymentMethod === "upi" ? "UPI" : "Card"}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-4 shrink-0">
                      <p className="text-xl font-bold text-gray-900">₹{order.amount}</p>
                      <button
                        onClick={() => setExpandedOrder(isExpanded ? null : order._id)}
                        className="text-[#1a6b3c] font-semibold text-sm flex items-center gap-1 hover:underline"
                      >
                        {isExpanded ? "Hide" : "View Details"}{" "}
                        <ArrowRight size={14} className={`transition-transform ${isExpanded ? "rotate-90" : ""}`} />
                      </button>
                    </div>
                  </div>

                  {/* Order Items (expanded) */}
                  {isExpanded && (
                    <div className="border-t border-gray-100 px-5 py-4 bg-gray-50 space-y-3">
                      <p className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-3">Items Ordered</p>

                      {order.items?.map((item, idx) => (
                        <div key={idx} className="flex items-center gap-3">
                          <div className="w-12 h-12 bg-white border border-gray-200 rounded-lg overflow-hidden relative shrink-0">
                            <SafeImage
                              src={item.image}
                              alt={item.name}
                              fill
                              className="object-cover"
                            />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold text-gray-900 line-clamp-1">{item.name}</p>
                            <p className="text-xs text-gray-500">Qty: {item.quantity} × ₹{item.price}</p>
                          </div>
                          <p className="text-sm font-bold text-gray-800 shrink-0">
                            ₹{item.price * item.quantity}
                          </p>
                        </div>
                      ))}

                      {/* Delivery address */}
                      {order.deliveryAddress && (
                        <div className="mt-4 pt-3 border-t border-gray-200">
                          <p className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-1">Delivered to</p>
                          <p className="text-sm text-gray-600 leading-relaxed">{order.deliveryAddress}</p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default withAuth(MyOrdersPage);
