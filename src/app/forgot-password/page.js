"use client";

import Link from "next/link";
import { useState, Suspense } from "react";
import { Mail, ArrowRight, AlertCircle, Loader2, CheckCircle2 } from "lucide-react";

function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [isSuccess, setIsSuccess] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");
    
    try {
      // Mocking password reset for now as SMTP is not configured
      // In production, this would call a MongoDB-aware reset API
      console.log("[MOCK] Reset link requested for:", email);
      
      // Simulate network delay
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      setIsSuccess(true);
    } catch (err) {
      setError("Unable to process request. Please contact support.");
    } finally {
      setIsLoading(false);
    }
  };

  if (isSuccess) {
    return (
      <div className="max-w-md w-full bg-white rounded-2xl shadow-lg p-8 text-center border border-gray-100">
        <div className="w-16 h-16 bg-green-50 text-green-600 rounded-full flex items-center justify-center mx-auto mb-6">
          <CheckCircle2 size={32} />
        </div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Check your inbox</h2>
        <p className="text-sm text-gray-600 mb-8">
          We've sent a password reset link to <span className="font-bold">{email}</span>. Please follow the instructions in the email.
        </p>
        <Link 
          href="/login" 
          className="inline-flex items-center gap-2 text-[#1a6b3c] font-bold hover:underline"
        >
          Return to Login <ArrowRight size={16} />
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-md w-full bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
      <div className="p-8">
        <div className="text-center mb-8">
          <h2 className="text-2xl font-bold text-gray-900">Reset Password</h2>
          <p className="text-sm text-gray-500 mt-2">Enter your email and we'll send you a link to reset your password</p>
        </div>

        {error && (
          <div className="mb-6 bg-red-50 text-red-600 p-3 rounded-md text-sm flex items-start gap-2 border border-red-100">
            <AlertCircle size={18} className="shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Registered Email Address</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Mail className="h-5 w-5 text-gray-400" />
              </div>
              <input
                type="email"
                required
                className="block w-full pl-10 pr-3 py-2.5 border border-gray-300 rounded-lg focus:ring-[#1a6b3c] focus:border-[#1a6b3c] sm:text-sm transition-colors"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full flex justify-center items-center gap-2 py-3 px-4 border border-transparent rounded-lg shadow-sm text-sm font-bold text-white bg-[#1a6b3c] hover:bg-[#14532d] transition-colors disabled:opacity-70"
          >
            {isLoading ? (
              <div className="flex items-center gap-2">
                <Loader2 className="animate-spin" size={18} />
                <span>Sending link...</span>
              </div>
            ) : (
              <>Send Reset Link <ArrowRight size={16} /></>
            )}
          </button>
        </form>
      </div>
      
      <div className="px-8 py-4 bg-gray-50 border-t border-gray-100 text-center">
        <Link href="/login" className="text-sm font-bold text-[#1a6b3c] hover:underline">
          Back to Login
        </Link>
      </div>
    </div>
  );
}

export default function ForgotPasswordPage() {
  return (
    <div className="bg-gray-50 min-h-screen flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <Suspense fallback={
        <div className="max-w-md w-full bg-white rounded-2xl shadow-lg p-12 text-center">
          <Loader2 className="animate-spin text-[#1a6b3c] mx-auto mb-4" size={40} />
          <p className="text-gray-500 font-medium">Loading recovery service...</p>
        </div>
      }>
        <ForgotPasswordForm />
      </Suspense>
    </div>
  );
}
