# EquipRent — Equipment Rental Platform

EquipRent is a full-stack equipment rental platform where customers can discover and rent equipment, owners can manage their listings and rental requests, and admins can oversee users, equipment, and bookings.

The project is split into a Next.js client and an Express/MongoDB REST API.

- **Live Site:** [https://rental-client-orpin.vercel.app](https://rental-client-orpin.vercel.app)
- **Client Repository:** [https://github.com/Anisur369/rental-client](https://github.com/Anisur369/rental-client)
- **Server Repository:** [https://github.com/Anisur369/rental-server](https://github.com/Anisur369/rental-server)

---

## Demo Accounts

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin.mama@gmail.com` | `asdfasdfA12` |
| Owner | `owner.mama@gmail.com` | `asdfasdfA12` |
| Customer | `user.mama@gmail.com` | `asdfasdfA12` |

> These accounts are provided for demonstration and evaluation. Do not reuse these credentials in a production deployment.

---

## Features

### Authentication & Authorization

- Email/password authentication with Better Auth.
- Password requirements: at least 6 characters, including uppercase and lowercase letters.
- Optional Google and GitHub OAuth sign-in.
- Three role types: **Customer**, **Owner**, and **Admin**.
- Role-based dashboard navigation and route protection.
- Server-side role verification for protected API endpoints.
- Suspended accounts are blocked by authentication hooks, API middleware, and dashboard guards.
- Authenticated users are redirected away from the login and registration pages.

### Customer Features

- Browse, search, and filter approved equipment.
- View equipment details, pricing, availability, and owner information.
- Save and remove favorite equipment.
- Create bookings and complete payment through Stripe Checkout or local demo checkout.
- View booking and payment status in **My Rentals**.
- Pay for an unpaid booking later using **Pay Now**.
- Cancel and retry an unpaid checkout session.
- Edit profile information, including name, image, phone, and address.

### Owner Features

- Add equipment listings with images uploaded through ImgBB.
- View and manage owned equipment.
- View rental requests for owned equipment.
- Update booking statuses for their equipment.
- View owner analytics and profile information.

### Admin Features

- View and manage all users.
- Change user roles and activate/suspend accounts.
- Review all equipment listings.
- Approve, reject, or reset equipment approval status.
- View and manage all rentals.
- View platform analytics and profile information.

### UI & Experience

- Responsive interface built with Tailwind CSS and shadcn-style components.
- Landing page sections with Framer Motion animations.
- Lucide icons and SweetAlert2 notifications.
- Navbar displays the signed-in user's image with a fallback avatar.
- Dedicated payment success, cancellation, and demo-checkout pages.

---

## Tech Stack

| Area | Technologies |
| --- | --- |
| Frontend | Next.js 16 (App Router), React 19, JavaScript/JSX |
| Styling & UI | Tailwind CSS v4, shadcn, Lucide React, Framer Motion |
| Authentication | Better Auth, JWT plugin, MongoDB adapter |
| Backend | Node.js, Express 5, REST API |
| Database | MongoDB |
| Payments | Stripe Checkout, Stripe Webhooks, local demo mode |
| Image Uploads | ImgBB |
| Notifications | SweetAlert2 |
| Deployment | Vercel (client), separate Node.js hosting for the API server |

---

## Project Structure

### Client

```text
rental-client/
├── src/
│   ├── app/
│   │   ├── (auth)/                 # Sign in, sign up, password reset
│   │   ├── api/auth/[...all]/      # Better Auth route handler
│   │   ├── dashboard/              # Role-based dashboard pages
│   │   ├── equipment/              # Equipment listing and detail pages
│   │   ├── payment/                # Checkout, demo checkout, success/cancel
│   │   ├── about/
│   │   ├── contact/
│   │   └── how-it-works/
│   ├── components/
│   │   ├── home/                   # Landing page sections
│   │   ├── shared/                 # Navbar, footer, shared UI
│   │   └── ui/                     # Reusable UI primitives
│   └── lib/                        # Auth client, API helpers, role hook
├── public/
├── .env.example
├── next.config.mjs
└── package.json
```

### Server

```text
rental-server/
├── index.js                        # Express API, auth, payments, MongoDB logic
├── .env.example
└── package.json
```

---

## Getting Started

### Prerequisites

- Node.js 20 or later
- npm
- MongoDB database (MongoDB Atlas or local MongoDB)
- Optional: Stripe account for real payments
- Optional: Google/GitHub OAuth credentials
- Optional: ImgBB API key for image uploads

### 1. Clone the repositories

```bash
git clone https://github.com/Anisur369/rental-client.git
git clone https://github.com/Anisur369/rental-server.git
```

### 2. Install dependencies

```bash
cd rental-server
npm install

cd ../rental-client
npm install
```

### 3. Configure environment variables

Create `.env` files based on the provided `.env.example` files. Never commit real secrets.

#### Client (`rental-client/.env`)

| Variable | Description |
| --- | --- |
| `BETTER_AUTH_SECRET` | Long random secret used by Better Auth |
| `BETTER_AUTH_URL` | Public client URL, e.g. `http://localhost:3000` |
| `BETTER_AUTH_DB_URL` | MongoDB connection string for the `equipmentRentalDB` database |
| `BETTER_AUTH_GOOGLE_CLIENT_ID` | Google OAuth client ID |
| `BETTER_AUTH_GOOGLE_CLIENT_SECRET` | Google OAuth client secret |
| `BETTER_AUTH_GITHUB_CLIENT_ID` | Optional GitHub OAuth client ID |
| `BETTER_AUTH_GITHUB_CLIENT_SECRET` | Optional GitHub OAuth client secret |
| `BETTER_AUTH_RESEND_API_KEY` | Optional Resend API key |
| `NEXT_PUBLIC_API_URL` | API server URL, e.g. `http://localhost:5000` |
| `NEXT_PUBLIC_IMGBB_API_KEY` | ImgBB API key for image uploads |

#### Server (`rental-server/.env`)

| Variable | Description |
| --- | --- |
| `BETTER_AUTH_DB_URL` | MongoDB connection string for the `equipmentRentalDB` database |
| `PORT` | API port, default `5000` |
| `CLIENT_URL` | Client origin used for CORS and payment redirects |
| `BETTER_AUTH_SECRET` | Shared Better Auth secret |
| `JWT_SECRET` | Fallback JWT secret |
| `STRIPE_DEMO_MODE` | Set `true` to use the built-in demo payment flow |
| `STRIPE_SECRET_KEY` | Stripe secret key, or `sk_test_demo` in demo mode |
| `STRIPE_WEBHOOK_SECRET` | Stripe webhook signing secret |
| `STRIPE_CURRENCY` | Stripe currency, default `usd` |
| `USD_PER_BDT` | Conversion rate used to convert BDT totals for Stripe |

### 4. Run the applications

Start the API server:

```bash
cd rental-server
npm run dev
```

The API runs at `http://localhost:5000`.

Start the client in another terminal:

```bash
cd rental-client
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Payment Flow

1. A customer selects equipment, dates, quantity, and rental details.
2. The API calculates the booking total server-side, creates a pending booking, and starts a checkout session.
3. **Demo mode:** the customer is redirected to `/payment/demo-checkout` and confirms the simulated payment.
4. **Stripe mode:** the customer completes Stripe Checkout and returns through `/payment/success` or `/payment/cancel`.
5. On confirmation or a valid Stripe webhook event, the API:
   - Marks the booking as paid and confirmed.
   - Creates a payment record in MongoDB.
   - Decrements available equipment quantity.
   - Handles repeat confirmation idempotently.
6. Unpaid bookings appear in **My Rentals** with a **Pay Now** action so checkout can be resumed later.

### Local Demo Payment Mode

Set the following values in `rental-server/.env`:

```env
STRIPE_DEMO_MODE=true
STRIPE_SECRET_KEY=sk_test_demo
```

Demo mode requires no external Stripe request, while still saving booking and payment records to MongoDB.

### Stripe Webhook

When using real Stripe checkout, configure the webhook endpoint:

```text
POST /api/payments/webhook
```

The endpoint handles `checkout.session.completed` and `checkout.session.async_payment_succeeded` events.

---

## Role-Based Dashboards

| Role | Dashboard Routes | Main Capabilities |
| --- | --- | --- |
| Customer | `/dashboard`, `/dashboard/my-rentals`, `/dashboard/favorites`, `/dashboard/profile` | Book equipment, pay later, manage favorites and profile |
| Owner | `/dashboard`, `/dashboard/add-equipment`, `/dashboard/my-equipment`, `/dashboard/my-equipment-rentals`, `/dashboard/profile` | Manage equipment listings and rental requests |
| Admin | `/dashboard`, `/dashboard/users`, `/dashboard/equipment`, `/dashboard/all-rentals`, `/dashboard/profile` | Manage users, equipment approvals, and all rentals |

Dashboard routes are protected on the client and backed by role checks on the API server.

---

## API Overview

Authentication endpoints are handled by Better Auth through the Next.js catch-all route:

```text
/api/auth/[...all]
```

Protected API requests from the client include a Bearer token obtained from Better Auth.

### Users & Profile

| Method | Endpoint | Access |
| --- | --- | --- |
| `GET` | `/api/users/profile` | Authenticated user |
| `PATCH` | `/api/users/profile` | Authenticated user |
| `GET` | `/api/users` | Admin |
| `PATCH` | `/api/users/:id/role` | Admin |
| `PATCH` | `/api/users/:id` | Admin |

### Equipment

| Method | Endpoint | Access |
| --- | --- | --- |
| `GET` | `/api/equipment` | Public |
| `GET` | `/api/equipment/featured` | Public |
| `GET` | `/api/equipment/:id` | Public / Owner / Admin preview |
| `GET` | `/api/equipment/owner` | Owner |
| `GET` | `/api/equipment/admin/all` | Admin |
| `POST` | `/api/equipment` | Owner |
| `PATCH` | `/api/equipment/:id` | Owner (own) or Admin |
| `PATCH` | `/api/equipment/:id/status` | Admin |
| `DELETE` | `/api/equipment/:id` | Owner (own) or Admin |

### Favorites

| Method | Endpoint | Access |
| --- | --- | --- |
| `GET` | `/api/favorites` | Customer |
| `POST` | `/api/favorites` | Customer |
| `DELETE` | `/api/favorites/:id` | Customer |

### Bookings

| Method | Endpoint | Access |
| --- | --- | --- |
| `POST` | `/api/bookings` | Customer |
| `GET` | `/api/bookings/my-rentals` | Customer |
| `GET` | `/api/bookings/owner-rentals` | Owner |
| `GET` | `/api/bookings/admin/all` | Admin |
| `GET` | `/api/bookings/:id` | Booking customer, equipment owner, or Admin |
| `PATCH` | `/api/bookings/:id/status` | Owner (own equipment) or Admin |

### Payments

| Method | Endpoint | Access |
| --- | --- | --- |
| `POST` | `/api/payments/create-checkout-session` | Customer |
| `POST` | `/api/payments/confirm` | Authenticated user |
| `POST` | `/api/payments/cancel-session` | Authenticated user |
| `POST` | `/api/payments/webhook` | Stripe signature verification |

### Analytics & Contact

| Method | Endpoint | Access |
| --- | --- | --- |
| `GET` | `/api/analytics/admin` | Admin |
| `GET` | `/api/analytics/owner` | Owner |
| `GET` | `/api/analytics/customer` | Customer |
| `POST` | `/api/contact` | Public |
| `GET` | `/` | Public API status |

---

## Available Scripts

### Client

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Next.js development server |
| `npm run build` | Create a production build |
| `npm run start` | Start the production server |
| `npm run lint` | Run ESLint |

### Server

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Express API server |
| `npm run start` | Start the Express API server |

---

## Deployment Notes

- Deploy `rental-client` to Vercel or another Next.js-compatible host.
- Deploy `rental-server` to a Node.js-compatible host.
- Set all required environment variables in the hosting dashboards.
- On the client, set `NEXT_PUBLIC_API_URL` to the deployed API URL.
- On the server, set `CLIENT_URL` to the deployed client origin.
- Set `BETTER_AUTH_URL` to the deployed client URL.
- Configure OAuth callback URLs for the deployed domain when using Google or GitHub sign-in.
- Configure the Stripe webhook URL as `https://<your-api-domain>/api/payments/webhook`.
- Ensure the MongoDB connection string is accessible from both deployments.

---

## License

This project was created for educational and assignment purposes.
