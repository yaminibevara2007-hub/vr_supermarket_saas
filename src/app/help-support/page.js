"use client";

import { useState } from "react";
import { Mail, Phone, MapPin, Send, MessageSquare, HelpCircle, Loader2 } from "lucide-react";
import ErrorBoundary from "@/components/ErrorBoundary";

export default function HelpSupportPage() {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    subject: "",
    message: "",
  });

  const [status, setStatus] = useState("idle"); // idle, loading, success, error
  const [errorMessage, setErrorMessage] = useState("");
  const [errors, setErrors] = useState({});

  const validate = () => {
    const newErrors = {};
    if (!formData.name.trim()) newErrors.name = "Name is required";
    if (!formData.email.trim()) {
      newErrors.email = "Email is required";
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = "Email is invalid";
    }
    if (!formData.subject.trim()) newErrors.subject = "Subject is required";
    if (!formData.message.trim()) newErrors.message = "Message is required";
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    // Clear field specific error when user starts typing
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validate()) return;
    
    setStatus("loading");
    setErrorMessage("");

    try {
      const res = await fetch("/api/support", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(data.error || "Support service is currently busy. Please try again later.");
      }

      setStatus("success");
      setFormData({ name: "", email: "", subject: "", message: "" });
    } catch (err) {
      console.error("Support submission error:", err);
      setStatus("error");
      setErrorMessage(err.message || "Something went wrong. Please check your connection.");
    }
  };

  const faqs = [
    {
      question: "How to track my order?",
      answer: "You can track your order status by going to 'My Orders' in your profile menu. Once your order is dispatched, you will also receive an SMS with the tracking link."
    },
    {
      question: "How to cancel an order?",
      answer: "Orders can be cancelled from the 'My Orders' section before they are marked as 'Out for Delivery'. If you need to cancel after this, please contact support."
    },
    {
      question: "What payment methods are supported?",
      answer: "We support all major Credit/Debit cards, UPI, Net Banking, and Wallet payments through our secure Razorpay gateway."
    },
    {
      question: "How to contact support?",
      answer: "You can reach out to us using the contact form on this page, or directly email us at support@vrsupermarket.com."
    }
  ];

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-gray-50 py-12">
        <div className="container mx-auto px-4 lg:px-8 max-w-6xl">
          
          {/* Page Header */}
          <div className="text-center max-w-2xl mx-auto mb-16">
            <div className="inline-flex items-center justify-center p-3 bg-green-100 text-[#1a6b3c] rounded-full mb-4">
              <HelpCircle size={32} />
            </div>
            <h1 className="text-4xl font-extrabold text-gray-900 mb-4 tracking-tight">Help & Support</h1>
            <p className="text-lg text-gray-600">
              We’re here to help you with your orders, payments, and account.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
            
            {/* Contact Information */}
            <div className="lg:col-span-1 space-y-8">
              <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100 h-full">
                <h2 className="text-2xl font-bold text-gray-900 mb-6">Contact Us</h2>
                
                <div className="space-y-6">
                  <a href="mailto:support@vrsupermarket.com" className="flex items-start gap-4 p-4 rounded-xl hover:bg-green-50 transition-colors group">
                    <div className="bg-green-100 text-[#1a6b3c] p-3 rounded-lg group-hover:bg-[#1a6b3c] group-hover:text-white transition-colors">
                      <Mail size={24} />
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900">Support Email</h3>
                      <p className="text-gray-600 text-sm mt-1">support@vrsupermarket.com</p>
                    </div>
                  </a>

                  <a href="mailto:admin@vrsupermarket.com" className="flex items-start gap-4 p-4 rounded-xl hover:bg-green-50 transition-colors group">
                    <div className="bg-green-100 text-[#1a6b3c] p-3 rounded-lg group-hover:bg-[#1a6b3c] group-hover:text-white transition-colors">
                      <MessageSquare size={24} />
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900">Admin Email</h3>
                      <p className="text-gray-600 text-sm mt-1">admin@vrsupermarket.com</p>
                    </div>
                  </a>

                  <a href="tel:+919876543210" className="flex items-start gap-4 p-4 rounded-xl hover:bg-green-50 transition-colors group">
                    <div className="bg-green-100 text-[#1a6b3c] p-3 rounded-lg group-hover:bg-[#1a6b3c] group-hover:text-white transition-colors">
                      <Phone size={24} />
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900">Phone Number</h3>
                      <p className="text-gray-600 text-sm mt-1">+91 98765 43210</p>
                    </div>
                  </a>
                  
                  <div className="flex items-start gap-4 p-4 rounded-xl">
                    <div className="bg-green-100 text-[#1a6b3c] p-3 rounded-lg">
                      <MapPin size={24} />
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900">Office Location</h3>
                      <p className="text-gray-600 text-sm mt-1">Tech Hub, Cyber City<br/>Hyderabad, TS 500081</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Contact Form */}
            <div className="lg:col-span-2">
              <div className="bg-white p-8 md:p-10 rounded-2xl shadow-sm border border-gray-100">
                <h2 className="text-2xl font-bold text-gray-900 mb-6">Send us a Message</h2>
                
                {status === "success" ? (
                  <div className="bg-green-50 border border-green-200 text-green-800 rounded-xl p-8 text-center">
                    <div className="inline-flex items-center justify-center w-16 h-16 bg-green-100 text-green-600 rounded-full mb-4">
                      <Send size={32} />
                    </div>
                    <h3 className="text-xl font-bold mb-2">Message Sent!</h3>
                    <p className="text-green-700">Your message has been sent successfully. Our support team will contact you soon.</p>
                    <button 
                      onClick={() => setStatus("idle")}
                      className="mt-6 px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 font-medium transition-colors"
                    >
                      Send Another Message
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} className="space-y-6">
                    
                    {status === "error" && (
                      <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-lg text-sm">
                        {errorMessage}
                      </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <label className="text-sm font-semibold text-gray-700">Full Name</label>
                        <input
                          type="text"
                          name="name"
                          value={formData.name}
                          onChange={handleChange}
                          disabled={status === "loading"}
                          placeholder="John Doe"
                          className={`w-full px-4 py-3 rounded-lg border focus:ring-2 focus:outline-none transition-colors ${
                            errors.name ? "border-red-300 focus:border-red-500 focus:ring-red-200 bg-red-50" : "border-gray-200 focus:border-[#1a6b3c] focus:ring-[#1a6b3c]/20 bg-gray-50"
                          }`}
                        />
                        {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name}</p>}
                      </div>

                      <div className="space-y-2">
                        <label className="text-sm font-semibold text-gray-700">Email Address</label>
                        <input
                          type="email"
                          name="email"
                          value={formData.email}
                          onChange={handleChange}
                          disabled={status === "loading"}
                          placeholder="john@example.com"
                          className={`w-full px-4 py-3 rounded-lg border focus:ring-2 focus:outline-none transition-colors ${
                            errors.email ? "border-red-300 focus:border-red-500 focus:ring-red-200 bg-red-50" : "border-gray-200 focus:border-[#1a6b3c] focus:ring-[#1a6b3c]/20 bg-gray-50"
                          }`}
                        />
                        {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email}</p>}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-gray-700">Subject</label>
                      <input
                        type="text"
                        name="subject"
                        value={formData.subject}
                        onChange={handleChange}
                        disabled={status === "loading"}
                        placeholder="e.g. Issue with my recent order"
                        className={`w-full px-4 py-3 rounded-lg border focus:ring-2 focus:outline-none transition-colors ${
                          errors.subject ? "border-red-300 focus:border-red-500 focus:ring-red-200 bg-red-50" : "border-gray-200 focus:border-[#1a6b3c] focus:ring-[#1a6b3c]/20 bg-gray-50"
                        }`}
                      />
                      {errors.subject && <p className="text-red-500 text-xs mt-1">{errors.subject}</p>}
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-gray-700">Message</label>
                      <textarea
                        name="message"
                        value={formData.message}
                        onChange={handleChange}
                        disabled={status === "loading"}
                        rows={5}
                        placeholder="How can we help you today?"
                        className={`w-full px-4 py-3 rounded-lg border focus:ring-2 focus:outline-none transition-colors resize-none ${
                          errors.message ? "border-red-300 focus:border-red-500 focus:ring-red-200 bg-red-50" : "border-gray-200 focus:border-[#1a6b3c] focus:ring-[#1a6b3c]/20 bg-gray-50"
                        }`}
                      ></textarea>
                      {errors.message && <p className="text-red-500 text-xs mt-1">{errors.message}</p>}
                    </div>

                    <button
                      type="submit"
                      disabled={status === "loading"}
                      className="w-full bg-[#1a6b3c] hover:bg-[#14532d] text-white font-bold py-3.5 px-6 rounded-lg transition-colors flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
                    >
                      {status === "loading" ? (
                        <>
                          <Loader2 className="animate-spin" size={20} />
                          Sending...
                        </>
                      ) : (
                        <>
                          <Send size={20} />
                          Send Message
                        </>
                      )}
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>

          {/* FAQ Section */}
          <div className="mt-24 mb-8">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold text-gray-900">Frequently Asked Questions</h2>
              <p className="text-gray-600 mt-2">Quick answers to common questions.</p>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto">
              {faqs.map((faq, index) => (
                <div key={index} className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow">
                  <h3 className="font-bold text-gray-900 text-lg mb-2 flex items-start gap-2">
                    <div className="text-[#1a6b3c] mt-1 shrink-0">
                      <HelpCircle size={18} />
                    </div>
                    {faq.question}
                  </h3>
                  <p className="text-gray-600 pl-6 leading-relaxed">
                    {faq.answer}
                  </p>
                </div>
              ))}
            </div>
          </div>

        </div>
      </div>
    </ErrorBoundary>
  );
}
