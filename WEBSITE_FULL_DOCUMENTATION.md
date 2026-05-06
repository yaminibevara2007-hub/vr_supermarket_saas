# VR Supermarket - Full Website Documentation

Last Updated: 2026-04-30

## Project Overview

VR Supermarket is a Next.js e-commerce website with:
- Product browsing with category filters
- Search from header
- Cart and Buy Now checkout flows
- Razorpay online payments (UPI/Card) + COD
- User auth (credentials + Google OAuth)
- Profile and address management
- Order history and receipt flow

## Tech Stack

- Next.js (App Router)
- React
- NextAuth (Google + credentials)
- MongoDB (users/orders/products)
- Razorpay (test mode currently)
- Zustand (cart, wishlist, instant checkout state)

## URLs

- Local URL: `http://localhost:3000`
- Network URL (example): `http://192.168.29.149:3000`

## Environment Variables Required

- `MONGODB_URI`
- `NEXTAUTH_SECRET`
- `NEXTAUTH_URL` (for local: `http://localhost:3000`)
- `GOOGLE_CLIENT_ID`
- `GOOGLE_CLIENT_SECRET`
- `RAZORPAY_KEY_ID`
- `RAZORPAY_KEY_SECRET`
- `NEXT_PUBLIC_RAZORPAY_KEY_ID`

## Current Feature Status

### Working

- Product listing and category filtering
- Header search now routes and filters instantly by query
- Cart and Buy Now flows
- COD order placement
- Razorpay order creation endpoint stability improvements
- Profile fetch and update
- Order history listing
- Auth routes and credential login

### Needs External Configuration

- Google Sign-In can fail with "access blocked / invalid request" if Google Cloud OAuth settings are not exact.

## Google Sign-In Setup (Important)

Use a **Web application** OAuth client in Google Cloud Console.

### Authorized JavaScript origins

- `http://localhost:3000`
- `https://<your-production-domain>`

### Authorized redirect URIs

- `http://localhost:3000/api/auth/callback/google`
- `https://<your-production-domain>/api/auth/callback/google`

### OAuth Consent Screen

- If app is in testing mode, add your Google account under Test Users.
- Ensure consent screen is configured and published as needed.

### App-side handling improved

- Google OAuth client values are trimmed before use.
- Login page now displays clear OAuth error messages for `AccessDenied`, `OAuthCallback`, and related failures.

## Search Behavior

Header search now works on desktop and mobile:
- Typing query and pressing search navigates to `/?q=<term>`
- Home page filters products by:
  - product name
  - product category
- Category filter + search filter both apply together

Examples:
- `/?q=banana` -> shows banana products
- `/?q=vegetable` -> shows matching vegetable category products

## Payment Flow Notes

- COD remains unchanged and functional.
- Razorpay flow depends on valid keys and script loading.
- Order verification is backend signature-based for online payments.

## Key Files

- Header search UI and routing: `src/components/Header.jsx`
- Home product filtering and query handling: `src/app/page.js`
- Google OAuth provider config: `src/app/api/auth/[...nextauth]/route.js`
- Login page OAuth error handling: `src/app/login/page.js`

## Known Runtime Build Issue (Unrelated To This Fix)

- Production build currently fails in `src/components/ui/button.tsx` due to missing `VariantProps` import.
- This does not block local dev for the fixes above but should be fixed before production deployment.

## Quick Validation Checklist

- Open `http://localhost:3000`
- Search for a product from header
- Confirm filtered products are displayed
- Open login page and test Google button
- If blocked, verify Google Cloud OAuth settings exactly as listed above
- Test cart/checkout/COD as normal
