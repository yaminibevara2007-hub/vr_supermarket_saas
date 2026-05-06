"use client";

import Link from "next/link";
import { useState, useEffect, Suspense } from "react";
import { Mail, Lock, Eye, EyeOff, ArrowRight, AlertCircle, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { useAuth } from "@/context/AuthContext";


function LoginForm() {
  const router = useRouter();
  const { user, isLoading: authLoading } = useAuth();
  const [nextRedirect, setNextRedirect] = useState("/");
  const [showPassword, setShowPassword] = useState(false);
  const [formData, setFormData] = useState({ email: "", password: "" });
  const [isLoading, setIsLoading] = useState(false);

  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  useEffect(() => {
    if (typeof window === "undefined") return;

    const params = new URLSearchParams(window.location.search);
    const next = params.get("next") || "/";
    const registered = params.get("registered");

    setNextRedirect(next.startsWith("/") ? next : "/");

    if (registered === "true") {
      setSuccessMessage("Account created successfully. Sign in to continue.");
    }
  }, []);

  useEffect(() => {
    if (!authLoading && user) {
      if (user.role === "admin") {
        router.replace("/admin/dashboard");
      } else {
        router.replace(nextRedirect);
      }
    }
  }, [user, authLoading, router, nextRedirect]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isLoading) return;

    setIsLoading(true);
    setError("");

    try {
      const result = await signIn("credentials", {
        email: formData.email.trim(),
        password: formData.password,
        redirect: false,
        callbackUrl: nextRedirect,
      });

      if (result?.error) {
        setError(result.error);
        return;
      }

      router.replace(nextRedirect);
      router.refresh();
    } catch (err) {
      console.error("[LOGIN_CRITICAL_ERROR]", err);
      setError("An unexpected error occurred. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };


  return (
    <div className="max-w-md w-full bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
      <div className="p-8">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-12 h-12 bg-[#1a6b3c] text-white rounded-lg font-bold text-2xl shadow-sm mb-4">
            VR
          </div>
          <h2 className="text-2xl font-bold text-gray-900">Welcome Back</h2>
          <p className="text-sm text-gray-500 mt-2">Sign in to your account to continue</p>
        </div>

        {successMessage && (
          <div className="mb-6 bg-green-50 text-green-700 p-3 rounded-md text-sm border border-green-100">
            {successMessage}
          </div>
        )}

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
                placeholder="Enter the email you registered with"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-sm font-medium text-gray-700">Password</label>
              <Link href="/forgot-password" className="text-xs font-semibold text-[#1a6b3c] hover:underline">
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Lock className="h-5 w-5 text-gray-400" />
              </div>
              <input
                type={showPassword ? "text" : "password"}
                required
                className="block w-full pl-10 pr-10 py-2.5 border border-gray-300 rounded-lg focus:ring-[#1a6b3c] focus:border-[#1a6b3c] sm:text-sm transition-colors"
                placeholder="••••••••"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              />
              <button
                type="button"
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full flex justify-center items-center gap-2 py-3 px-4 border border-transparent rounded-lg shadow-sm text-sm font-bold text-white bg-[#1a6b3c] hover:bg-[#14532d] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#1a6b3c] transition-colors disabled:opacity-70"
          >
            {isLoading ? (
              <>
                <Loader2 className="animate-spin" size={18} />
                <span>Signing in...</span>
              </>
            ) : (
              <>Sign In <ArrowRight size={16} /></>
            )}
          </button>
        </form>
      </div>

      <div className="px-8 py-4 bg-gray-50 border-t border-gray-100 text-center">
        <p className="text-sm text-gray-600">
          Don&apos;t have an account?{" "}
          <Link href="/register" className="font-bold text-[#1a6b3c] hover:underline">
            Create Account
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="bg-gray-50 min-h-screen flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <Suspense
        fallback={
          <div className="max-w-md w-full bg-white rounded-2xl shadow-lg p-12 text-center">
            <Loader2 className="animate-spin text-[#1a6b3c] mx-auto mb-4" size={40} />
            <p className="text-gray-500 font-medium">Loading secure login...</p>
          </div>
        }
      >
        <LoginForm />
      </Suspense>
    </div>
  );
}
