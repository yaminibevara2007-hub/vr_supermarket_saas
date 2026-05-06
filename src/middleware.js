import { getToken } from "next-auth/jwt";
import { NextResponse } from "next/server";

/**
 * Modern NextAuth Middleware
 * 
 * Handles:
 * - JWT Session verification
 * - Protected routes (/checkout, /cart, /profile)
 * - Admin Role Based Access Control (RBAC)
 * - Global security headers
 */
export async function middleware(request) {
  const token = await getToken({ 
    req: request, 
    secret: process.env.NEXTAUTH_SECRET 
  });
  
  const url = request.nextUrl.clone();
  const response = NextResponse.next();

  // 1. Protected User Routes
  const protectedRoutes = ['/checkout', '/profile', '/my-orders'];
  if (protectedRoutes.some(path => url.pathname.startsWith(path))) {
    if (!token) {
      url.pathname = '/login';
      url.search = '';
      const nextPath = `${request.nextUrl.pathname}${request.nextUrl.search || ""}`;
      url.searchParams.set('next', nextPath);
      return NextResponse.redirect(url);
    }
  }

  // 2. Admin RBAC
  if (url.pathname.startsWith('/admin')) {
    if (!token) {
      url.pathname = '/login';
      url.search = '';
      url.searchParams.set('next', request.nextUrl.pathname);
      return NextResponse.redirect(url);
    }

    if (token.role !== 'admin') {
      url.pathname = '/';
      return NextResponse.redirect(url);
    }
  } else if (token && token.role === 'admin' && !url.pathname.startsWith('/api')) {
    // Prevent admins from seeing normal pages. Redirect to dashboard.
    url.pathname = '/admin/dashboard';
    url.search = '';
    return NextResponse.redirect(url);
  }

  // 3. Admin API Protection (Postman / direct access block)
  if (url.pathname.startsWith('/api/upload') || 
     (url.pathname.startsWith('/api/products') && request.method !== 'GET')) {
    if (!token || token.role !== 'admin') {
      return NextResponse.json({ success: false, message: "Unauthorized access" }, { status: 401 });
    }
  }

  // 4. Global Security Headers
  const securityHeaders = {
    'Content-Security-Policy': "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://*.razorpay.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' blob: data: https: http:; frame-src https://*.razorpay.com; connect-src 'self' https://*.razorpay.com https://nominatim.openstreetmap.org",
    'X-Frame-Options': 'DENY',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=(self)',
    'Strict-Transport-Security': 'max-age=31536000; includeSubDomains; preload'
  };

  Object.entries(securityHeaders).forEach(([key, value]) => {
    response.headers.set(key, value);
  });

  return response;
}

export const config = {
  // Process all routes except static assets
  matcher: ['/((?!_next/static|_next/image|favicon.ico|uploads).*)'],
};
