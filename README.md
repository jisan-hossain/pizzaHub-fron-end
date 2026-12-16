# PizzaHub Frontend

Customer, vendor, and admin marketplace UI for PizzaHub, built with Next.js 16 App Router and a separate Express + MongoDB + Better Auth backend.

This project is **frontend-only**: there are no Next.js API route handlers or server actions. All authentication, uploads, marketplace data, Stripe calls, and admin actions go through the Express backend at `NEXT_PUBLIC_SERVER_URL` (`pizzaHub-back-end`). The old `app/api/auth/[...all]/route.ts` handler and frontend-side auth config were removed.

## Demo Accounts (Production Demo)

The production demo environment includes two permanent Better Auth email/password accounts:

| Role | Name | Email | Password | Main dashboard route |
| --- | --- | --- | --- | --- |
| Admin | PizzaHub Demo Admin | `demo.admin@pizzahub.com` | `Admin@12345` | `/dashboard/menu` (Menu Moderation) |
| Vendor | Marco Rossi (Forno Rosso Pizzeria) | `demo.vendor@pizzahub.com` | `Vendor@12345` | `/dashboard/menu` (Menu Management) |

- **Live login page:** https://pizza-hub-front-end-ashy.vercel.app/login
- **Admin dashboard:** https://pizza-hub-front-end-ashy.vercel.app/dashboard (overview), https://pizza-hub-front-end-ashy.vercel.app/dashboard/menu (approve/reject pending menu items), `/dashboard/users` (users and vendors), `/dashboard/orders` (all orders), and `/dashboard/transactions` (Premium transactions).
- **Vendor dashboard:** https://pizza-hub-front-end-ashy.vercel.app/dashboard/menu (manage Forno Rosso Pizzeria dishes), `/dashboard/menu/new` (add a dish), `/dashboard/orders` (incoming orders), and `/dashboard/restaurant` (restaurant profile).
- Both accounts were created through Better Auth email signup (server-side password hashing) and persist in the production `pizzaHub.users` / `pizzaHub.accounts` collections. The Admin account's `role` was set to `admin` directly in MongoDB.
- These credentials are for demo/review use only. Change or remove them before using the deployment for real customer data.

## Tech Stack

- Next.js 16.4 (App Router, Turbopack) + React 19
- TypeScript
- Tailwind CSS 4 with warm red/orange/cream theme tokens and dark mode
- shadcn-style components on Base UI primitives (`@base-ui/react`)
- Better Auth React client (`better-auth/react`) pointed at the Express backend
- Framer Motion for page/section motion
- Recharts for dashboard charts
- Sonner for toasts
- Lucide icons

## Environment Variables

Create `pizzaHub-front-end/.env.local` (or `.env`):

```bash
NEXT_PUBLIC_SERVER_URL=http://localhost:5001
```

- `NEXT_PUBLIC_SERVER_URL` is the only required frontend variable: the base URL of the Express backend (without a trailing slash), e.g. `http://localhost:5001` locally or `https://api.example.com` in production.
- The Express backend's `CLIENT_URL` must include this frontend's origin (e.g. `http://localhost:3000`) for CORS, Better Auth trusted origins, and Stripe redirects.
- **Never add `IMGBB_API_KEY`, `STRIPE_SECRET_KEY`, `BETTER_AUTH_SECRET`, or Google client secrets to frontend variables or any `NEXT_PUBLIC_*` variable.** The browser only calls the Express APIs; ImgBB uploads and Stripe verification happen server-side.
- If an existing local `.env` still contains legacy server keys (`MONGODB_CONNECTION_URI`, `STRIPE_SECRET_KEY`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, Google secrets, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`), they are not used by this frontend. Remove them from deployed frontend environments. The backend's `BETTER_AUTH_URL` must be the backend origin (e.g. `http://localhost:5001`), not a malformed value with a trailing comment.

## Setup and Scripts

```bash
cd pizzaHub-front-end
npm install
npm run dev        # Next.js dev server on http://localhost:3000
npm run typecheck  # tsc --noEmit
npm run lint       # eslint
npm run build      # production build
npm run start      # serve production build
npm run format     # prettier
```

The Express backend must be running and reachable at `NEXT_PUBLIC_SERVER_URL` for auth, data, uploads, and Stripe calls.

## Project Structure

```text
pizzaHub-front-end/
├── app/
│   ├── layout.tsx                    # Fonts, metadata, Providers (theme, session, toaster)
│   ├── globals.css                   # Warm theme + dark mode tokens
│   ├── (public)/
│   │   ├── layout.tsx                # Navbar + Footer
│   │   ├── page.tsx                  # Homepage
│   │   ├── menu/page.tsx             # Browse/search/filter approved menu items
│   │   ├── menu/[id]/page.tsx        # Item detail + customer ordering form
│   │   ├── login/page.tsx            # Email/password + Google sign-in
│   │   ├── signup/page.tsx           # Customer/vendor signup + avatar upload
│   │   └── payment/
│   │       ├── success/page.tsx      # Stripe return + server verification
│   │       └── cancel/page.tsx       # Checkout cancelled state
│   └── dashboard/
│       ├── layout.tsx
│       ├── page.tsx                  # Role-aware overview stats/charts
│       ├── orders/page.tsx           # Role-aware orders + status timeline
│       ├── menu/page.tsx             # Vendor menu management / admin moderation
│       ├── menu/new/page.tsx         # Vendor add/edit dish + ImgBB uploads
│       ├── subscription/page.tsx     # Vendor plan, usage, Premium checkout
│       ├── restaurant/page.tsx       # Vendor restaurant profile editor
│       ├── settings/page.tsx         # Profile name + avatar settings
│       ├── users/page.tsx            # Admin users/vendors directory + block
│       └── transactions/page.tsx     # Admin Premium transactions audit
├── components/
│   ├── auth/                         # Auth shell, Google icon, password checklist
│   ├── dashboard/                    # Shell/sidebar/guards, charts, stat cards, badges
│   ├── providers/                    # Session provider wrapper
│   ├── providers.tsx                 # Theme + Session + Toaster providers
│   ├── site/                         # Navbar, footer, logo, cards, state panels,
│   │                                 # theme toggle, order status timeline
│   └── ui/                           # shadcn/Base UI component kit
├── lib/
│   ├── api.ts                        # apiFetch, uploadImage, ApiError helpers
│   ├── auth-client.ts                # Better Auth client (baseURL = NEXT_PUBLIC_SERVER_URL)
│   ├── constants.ts                  # Categories, roles, nav/site constants
│   ├── format.ts                     # Currency/date/Stripe cent formatting
│   └── types.ts                      # Shared API/domain TypeScript types
└── next.config.ts                    # Remote image patterns
```

## Routes and Access

Public routes live under the `(public)` group with the shared navbar/footer:

- `/` – marketplace homepage: hero search, category links, featured approved items, how-it-works, vendor Premium call to action
- `/menu` – browse approved + available dishes with search, category, location, price range, sort, and pagination
- `/menu/[id]` – item detail, restaurant/kitchen card, customer order form, status timeline on success
- `/login` – email/password sign-in + Google OAuth, safe redirect support
- `/signup` – customer or vendor signup (role picker limited to those two), ImgBB avatar upload, password rules, Google signup/sign-in
- `/payment/success?session_id=...` – verifies a Stripe Checkout session via `POST /api/stripe/verify-payment` once for authenticated vendors; shows verification/success/error/retry/sign-in states
- `/payment/cancel` – checkout cancelled confirmation

Dashboard routes share a protected shell with role-based navigation and client-side route guards. The Express backend remains the authority for every action.

| Route | Customer | Vendor | Admin |
| --- | --- | --- | --- |
| `/dashboard` | Yes (own overview) | Yes (restaurant overview) | Yes (marketplace overview) |
| `/dashboard/orders` | Yes (own orders, cancel pending) | Yes (own-item orders, accept/reject pending) | Yes (all orders, view only) |
| `/dashboard/menu` | No (access restricted screen) | Yes (own menu, availability, edit/delete) | Yes (moderation approve/reject/inactive/delete) |
| `/dashboard/menu/new` | No | Yes (add/edit own dish) | No |
| `/dashboard/subscription` | No | Yes (plan, usage, Premium checkout, payment history) | No |
| `/dashboard/restaurant` | No | Yes (restaurant profile editor) | No |
| `/dashboard/users` | No | No | Yes (directory, details, block/unblock) |
| `/dashboard/transactions` | No | No | Yes (Premium revenue + receipts) |
| `/dashboard/settings` | Yes | Yes | Yes (name + avatar only) |

Direct visits to disallowed dashboard pages show an "Access restricted" screen rather than navigating into the page. Unauthenticated or blocked users see a sign-in/blocked state and never get dashboard data.

## Auth, Roles, and Security Behavior

- Authentication uses the Better Auth client in `lib/auth-client.ts` with `baseURL: NEXT_PUBLIC_SERVER_URL` and `credentials: "include"`. `SessionProvider` normalizes `authClient.useSession()` and exposes `{ user, loading, isAuthenticated, isBlocked, refresh, logout }`.
- Roles are exactly `customer`, `vendor`, `admin`. Public signup only offers customer or vendor; the backend coerces any attempted `role: "admin"` to customer. Admin accounts are promoted manually in MongoDB (`users` collection) — never through the UI or an API.
- Passwords require at least 6 characters including an uppercase and a lowercase letter; the signup form shows live checks and confirmation validation.
- The frontend never sends trusted role, Premium flag, prices, order totals, or approval status to be persisted:
  - Role is only requested at signup and enforced by backend hooks.
  - Menu item status/approval is set by the backend; new items start pending and approved edits reset to pending.
  - Order prices/totals/snapshots come from the backend database.
  - Premium can only be activated by server-side Stripe verification; no client Premium flag update exists.
- `lib/api.ts` uses `apiFetch` for custom Express routes (envelope `{ success: true, data }`, JSON error messages) and `uploadImage` for multipart uploads to `/api/upload/image`. Auth calls use the Better Auth client.
- No `alert()` calls are used. Destructive actions use AlertDialog confirmations and feedback uses Sonner toasts. Loading skeletons, empty states, error states with retry, and responsive layouts are implemented throughout.

## Backend API Usage

All endpoints are implemented in the Express backend (`pizzaHub-back-end/README.md` contains the full API reference). Frontend calls include:

- Better Auth: `/api/auth/*` via `authClient` (sign-up, sign-in, Google social, sign-out, session)
- Users: `GET/PATCH /api/users/me`
- Restaurants: `GET/PUT /api/restaurants/me`
- Upload: `POST /api/upload/image` (multipart field `image`, ImgBB via server)
- Public menu: `GET /api/menu-items`, `/api/menu-items/featured`, `/api/menu-items/:id`
- Vendor menu: `GET /api/menu-items/vendor/mine`, `GET /api/menu-items/vendor/:id`, `POST /api/menu-items`, `PATCH /api/menu-items/:id`, `PATCH /api/menu-items/:id/availability`, `DELETE /api/menu-items/:id`
- Orders: `POST /api/orders`, `GET /api/orders/my`, `GET /api/orders/my/:id`, `PATCH /api/orders/my/:id/cancel`, `GET /api/orders/vendor`, `GET /api/orders/vendor/:id`, `PATCH /api/orders/vendor/:id/accept|reject`, `GET /api/orders/admin`, `GET /api/orders/admin/:id`
- Stripe: `POST /api/stripe/create-checkout-session`, `POST /api/stripe/verify-payment`, `GET /api/stripe/status`, `GET /api/stripe/transactions`
- Dashboards: `GET /api/dashboard/customer`, `GET /api/dashboard/vendor`
- Admin: `GET /api/admin/users`, `GET /api/admin/users/:id`, `PATCH /api/admin/users/:id/block|unblock`, `GET /api/admin/menu-items`, `GET /api/admin/menu-items/:id`, `PATCH /api/admin/menu-items/:id/approve|reject|status`, `DELETE /api/admin/menu-items/:id`, `GET /api/admin/stats`

### Premium and Stripe UX

- Free plan shows a usage progress indicator (pending + approved items count toward the 3-item limit) and an upgrade call to action.
- `/dashboard/subscription` calls `POST /api/stripe/create-checkout-session` and redirects the browser to the returned Stripe-hosted `url`. Already-Premium vendors see their lifetime status and payment history instead.
- `/payment/success` reads `session_id`, calls `POST /api/stripe/verify-payment`, handles already-verified retries idempotently, and links to subscription/menu management. No webhooks are used.
- Admin `/dashboard/transactions` shows amounts stored in cents using `formatStripeAmount`, verified badges, Stripe session/payment-intent references, and receipt dialogs.

### ImgBB Uploads in the UI

- Signup avatar, settings profile photo, restaurant cover, and menu item images use `uploadImage` from `lib/api.ts` against Express `POST /api/upload/image`.
- Client-side checks reject non-image MIME types and files over 5 MB early; the backend repeats validation and performs the actual ImgBB upload with its server-side key.
- Previews, upload spinners, remove controls, and save-state messaging are handled in the UI. The ImgBB key never appears in frontend env or code.

## Optional Features Status

Implemented (requirement was at least 2 optional features):

1. **Dark/light mode** – `next-themes` provider with persisted theme toggle in public navbar and dashboard header, plus the existing keyboard shortcut from the theme provider. Works across public and dashboard pages.
2. **Order status timeline** – `components/site/order-status-timeline.tsx` visualizes `pending`, `accepted`, `rejected`, and `cancelled` progress; used on order success confirmation and order detail dialogs in the dashboard.

Not implemented:

- Favorites/wishlist
- Reviews/ratings

No extra optional features are claimed.

## Deployment Notes

1. Deploy the Express backend first over HTTPS and note its URL.
2. Set frontend environment variable `NEXT_PUBLIC_SERVER_URL=https://<backend-host>` (no trailing slash), then build (`npm run build`) and deploy (Vercel or any Next.js host).
3. Set backend `CLIENT_URL` to the deployed frontend origin(s) and `BETTER_AUTH_URL` to the backend HTTPS origin. Set backend `NODE_ENV=production` so cross-site auth cookies are `secure` + `sameSite: "none"`.
4. In Google Cloud Console, set the authorized redirect URI to the backend callback: `https://<backend-host>/api/auth/callback/google` (locally `http://localhost:5001/api/auth/callback/google`). Google sign-in creates a customer account.
5. Stripe success/cancel URLs are constructed by the backend from `CLIENT_URL` and point to `/payment/success?session_id=...` and `/payment/cancel`; no webhook endpoint needs registering.
6. `next.config.ts` allows remote images from HTTPS hosts and localhost HTTP so menu/restaurant/avatar URLs returned by ImgBB (or valid image URLs stored in menu records) render with `next/image` (`unoptimized` used where appropriate for user-provided URLs).
7. Promote admin users manually in MongoDB `users`; do not build a public admin signup.

## Testing and Verification

Commands run on the final frontend code:

- `npm run typecheck` (`tsc --noEmit`) – passed
- `npm run lint` (`eslint`) – passed (no errors/warnings after final cleanup of imports, hooks, and entities)
- `npm run build` (`next build`) – passed; all public and dashboard routes compiled/prerendered

Browser smoke/E2E verification (headless Chrome via CDP against local Next dev server + Express API on port 5001):

- Public pages `/`, `/menu`, `/login`, `/signup?role=vendor`, `/payment/cancel`, `/payment/success` rendered expected content with a real temp seeded approved menu item; no console/runtime errors on final check.
- Login UI (email/password) succeeded for temporary customer, vendor, and admin accounts; logout returned home and protected dashboard became inaccessible.
- Dashboard pages rendered with real API data for each role: customer overview/orders/settings; vendor overview/menu/add-menu/orders/subscription/restaurant/settings; admin overview/users/menu/orders/transactions/settings. Disallowed routes showed "Access restricted".
- Order status timeline and dialogs confirmed: vendor accepted a pending customer order through the details dialog and confirm alert; customer then saw the accepted timeline state with no cancel action, and the vendor/restaurant info updated after profile changes.
- UI mutations verified with toast success: vendor restaurant profile save, vendor settings profile name save, customer/vendor order acceptance flow, admin block and unblock customer from Users & Vendors (with confirmation dialogs).
- Select labels rendered proper text (e.g. "All statuses"), theme toggle switched light/dark, and mobile viewport (390×844) layouts rendered cleanly for home/menu.
- No `alert()` calls; accessibility/console errors were cleaned up (Base UI `render` buttons now set `nativeButton={false}` when rendering links; select roots supply `items` labels).

Backend verification: `pizzaHub-back-end` integration suite passed **222/222** checks with a running server and real configured test keys.

Limitations / not tested end-to-end automatically:

- **Google OAuth browser consent** was not completed. The Google button and backend provider wiring exist, but a real browser consent requires valid Google Cloud Console credentials and adding `http://localhost:5001/api/auth/callback/google` (or production backend URL) as an authorized redirect URI.
- **Real paid Stripe Checkout** was not completed with a card in a browser. Backend tests verify checkout session creation, unpaid-session verification rejection, ownership and already-Premium guards, idempotency, and absence of webhook routes; proceeding through Stripe's hosted test payment page requires a human browser session. The success page and server verification call path are implemented and wired.
- **Favorites and reviews** are not implemented (two other optional features, dark mode and order status timeline, are implemented).
- The local database had one pre-existing manual smoke user (`customer1@example.com`) from earlier development curl testing; all `ph_e2e_*` browser-test accounts and records created during this verification were removed afterward.
