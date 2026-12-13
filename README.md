<!-- Optional banner: add docs/assets/blissora-banner.png, then uncomment.
<p align="center">
  <img src="docs/assets/blissora-banner.png" alt="Blissora — Salon Appointment Booking System" width="100%" />
</p>
-->

<h1 align="center">Blissora</h1>
<p align="center"><strong>Less fuss. More you.</strong></p>
<p align="center">Full-Stack Salon Appointment Booking System</p>
<p align="center">Discover treatments, book appointments, and manage salon operations in one place.</p>

<p align="center">
  <img alt="React 19" src="https://img.shields.io/badge/React_19-61DAFB?style=flat-square&logo=react&logoColor=black" />
  <img alt="Vite" src="https://img.shields.io/badge/Vite-646CFF?style=flat-square&logo=vite&logoColor=white" />
  <img alt="Tailwind CSS" src="https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" />
  <img alt="Node.js 24" src="https://img.shields.io/badge/Node.js_24-339933?style=flat-square&logo=nodedotjs&logoColor=white" />
  <img alt="Express 5" src="https://img.shields.io/badge/Express_5-171717?style=flat-square&logo=express&logoColor=white" />
  <img alt="Sequelize 6" src="https://img.shields.io/badge/Sequelize_6-52B0E7?style=flat-square&logo=sequelize&logoColor=white" />
  <img alt="TiDB Cloud" src="https://img.shields.io/badge/TiDB_Cloud-EF4444?style=flat-square&logoColor=white" />
</p>
<p align="center">
  <img alt="Frontend: Vercel" src="https://img.shields.io/badge/Frontend-Vercel-000000?style=flat-square&logo=vercel" />
  <img alt="Backend: Render" src="https://img.shields.io/badge/Backend-Render-46E3B7?style=flat-square&logo=render&logoColor=black" />
  <img alt="Payments: Test Mode" src="https://img.shields.io/badge/Razorpay-Test_Mode-FF0049?style=flat-square" />
  <img alt="Backend checks: over 300" src="https://img.shields.io/badge/Backend_Checks-300%2B-111111?style=flat-square" />
</p>

<p align="center">
  <a href="#features">Features</a> · <a href="#screenshots">Screenshots</a> · <a href="#technology-stack">Tech Stack</a> · <a href="#application-architecture">Architecture</a> · <a href="#getting-started">Getting Started</a>
</p>

> **Portfolio and educational project:** Blissora is a single-salon booking platform built to demonstrate full-stack development. All payment processing uses Razorpay **Test Mode**; no real customer payments are intended.

## Overview

Blissora brings salon treatment discovery, appointment scheduling, test payments, automated notifications, customer feedback and administrative management into one responsive web application. Inspired by Fresha and Mindbody, it provides dedicated interfaces for customers, salon professionals and administrators while keeping business rules centralized in the backend.

The application uses a React single-page frontend, versioned Express REST APIs, a relational TiDB Cloud database and third-party integrations for payments and email delivery. Its architecture separates presentation, request handling, business logic and data persistence.

### Project at a glance

| Highlight | Implementation |
| --- | --- |
| User roles | **3** — Customer, Staff and Administrator |
| Database | **12** application tables with relational constraints |
| Availability | **15-minute** slot intervals, calculated on the server |
| Booking window | Up to **60 days** in advance |
| Payment reservations | **15-minute** expiry, or appointment start time if earlier |
| Payment gateway | Razorpay Test Mode, with server-side verification |
| Automation | Email reminders, reservation expiry and completion invoices |
| Testing | **300+** recorded backend checks, approximately 315 |
| Cloud hosting | Vercel · Render · TiDB Cloud |
| Salon timezone | Asia/Kolkata (IST) |

### Live application

| Resource | Platform | Link |
| --- | --- | --- |
| Web application | Vercel | Add the live frontend URL |
| REST API | Render | Add the deployed API base URL (`/api/v1`) |
| Source code | GitHub | This repository |

<!-- Replace the two link placeholders above with the actual verified deployment URLs. -->

## Contents

- [Features](#features)
- [Screenshots](#screenshots)
- [Technology Stack](#technology-stack)
- [Application Architecture](#application-architecture)
- [Booking and Payment Workflow](#booking-and-payment-workflow)
- [Database Design](#database-design)
- [REST API Reference](#rest-api-reference)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Testing and Validation](#testing-and-validation)
- [Deployment](#deployment)
- [Scope and Limitations](#scope-and-limitations)
- [Author](#author)
- [License](#license)

## Features

### Customer experience

- Public treatment discovery, categories, sorting, pagination and service details.
- Staff discovery and service-specific professional selection.
- Customer registration, login, profile updates and password changes.
- Live appointment availability with date, professional and time-slot selection.
- Multi-step booking, reservation summary and Razorpay Test Mode checkout.
- Booking confirmation based on verified server-side payment status.
- Appointment history, status filters, details, cancellation and rescheduling.
- Authorized PDF invoice downloads for completed, paid appointments.
- Create, edit and delete reviews for eligible completed appointments.

### Staff workspace

- Dedicated role-protected staff dashboard and assigned appointment lists.
- Appointment details including customer, treatment and scheduled time.
- Mark eligible appointments as completed or no-show.
- View customer ratings and reviews associated with assigned services.
- Shared profile and password settings.

### Administrator workspace

- Dashboard showing customer, staff, service and appointment totals, today's appointments, status breakdown, review metrics and gross verified test payment totals.
- Recent appointment activity and administrative appointment management.
- User search, role/status filtering, account activation and deactivation.
- Service creation, editing, activation/deactivation and soft deletion.
- Staff profile management and service assignments.
- Configuration of salon hours, staff weekly schedules, holidays and leaves.
- Admin-only listings that include inactive services and staff profiles.

### Scheduling and booking engine

- Generates available slots using salon operating hours, staff schedules, holidays, leaves, service duration and buffer time.
- Excludes conflicting appointments and pending-payment reservations.
- Validates service assignments, account status and the booking window on the backend.
- Uses transactions and row locking to protect against overlapping bookings.
- Preserves booking-time service name, price, duration and buffer snapshots.
- Enforces cancellation, rescheduling and appointment status-transition rules.

### Security, payments and automation

- JWT access tokens, rotating refresh tokens, bcrypt password hashing and server-side role/ownership checks.
- Zod request validation and consistent API error handling.
- Account deactivation checks on protected requests.
- Razorpay test-order creation, HMAC signature verification, payment amount/currency and capture-status verification.
- Scheduled expiry of unpaid reservations and email reminders using node-cron.
- Brevo emails for payment-confirmed bookings, cancellation, rescheduling and reminders.
- Automatic PDFKit invoice generation and email delivery when a paid appointment is completed.
- Public review summaries, average ratings, staff/service filtering and pagination.

### Interface and user experience

- Responsive customer pages and dedicated staff/admin layouts.
- Pink, black and white visual identity with light/dark styling.
- Outfit and Plus Jakarta Sans typography.
- Reusable cards, inputs, buttons, dropdowns, toast notifications and loading/error/empty states.
- Static landing-page category discovery, with live service data fetched on catalog and booking pages.
- Session-based preloader with a non-blocking backend health request to help initiate startup of an idle API.

## Screenshots

> Screenshot slots are intentionally reserved below. Add captured images to `docs/assets/screenshots/` and uncomment the corresponding image references. Use demonstration data and redact tokens, credentials and personal information.

### Public website and authentication

| Landing page | Treatment catalog |
| --- | --- |
| *Add landing-page screenshot here.* | *Add service-catalog screenshot here.* |
| <!-- ![Blissora homepage](docs/assets/screenshots/landing-page.png) --> | <!-- ![Treatment catalog](docs/assets/screenshots/services.png) --> |

| Service details | Login and registration |
| --- | --- |
| *Add treatment-details screenshot here.* | *Add authentication screenshot here.* |
| <!-- ![Treatment details](docs/assets/screenshots/service-details.png) --> | <!-- ![Authentication](docs/assets/screenshots/authentication.png) --> |

### Customer booking experience

| Availability and booking | Razorpay Test Mode checkout |
| --- | --- |
| *Add date and time-slot selection screenshot here.* | *Add test checkout screenshot here.* |
| <!-- ![Booking flow](docs/assets/screenshots/booking-flow.png) --> | <!-- ![Test checkout](docs/assets/screenshots/razorpay-checkout.png) --> |

| Customer account and appointments | Confirmation, invoice and reviews |
| --- | --- |
| *Add account or appointment-history screenshot here.* | *Add confirmation or appointment-details screenshot here.* |
| <!-- ![Customer appointments](docs/assets/screenshots/customer-appointments.png) --> | <!-- ![Appointment details](docs/assets/screenshots/appointment-details.png) --> |

### Staff and administrator workspaces

| Staff dashboard | Staff appointments |
| --- | --- |
| *Add staff dashboard screenshot here.* | *Add assigned bookings screenshot here.* |
| <!-- ![Staff dashboard](docs/assets/screenshots/staff-dashboard.png) --> | <!-- ![Staff appointments](docs/assets/screenshots/staff-appointments.png) --> |

| Admin dashboard | User management |
| --- | --- |
| *Add admin dashboard screenshot here.* | *Add admin user-management screenshot here.* |
| <!-- ![Admin dashboard](docs/assets/screenshots/admin-dashboard.png) --> | <!-- ![User management](docs/assets/screenshots/admin-users.png) --> |

| Service and staff management | Scheduling administration |
| --- | --- |
| *Add catalog-management screenshot here.* | *Add scheduling screenshot here.* |
| <!-- ![Catalog management](docs/assets/screenshots/admin-catalog.png) --> | <!-- ![Scheduling](docs/assets/screenshots/admin-scheduling.png) --> |

<!-- Optional: add a full-width light/dark comparison.
![Light and dark themes](docs/assets/screenshots/theme-comparison.png)
-->

## Technology Stack

### Frontend

| Technology | Purpose |
| --- | --- |
| **React 19** | Component-based user interfaces and SPA architecture |
| **Vite** | Development server and frontend build tooling |
| **JavaScript / JSX, HTML5, CSS3** | Application logic, markup, styles and animations |
| **Tailwind CSS** | Responsive utility-first styling and theme-aware interfaces |
| **React Router DOM** | Nested routes, navigation and access guards |
| **Axios** | Shared HTTP client, request/response interceptors and token refresh |
| **React Context API** | Authentication and toast notification state |
| **React Hook Form** | Form state, submission and validation feedback |
| **Razorpay Checkout.js** | Client-side test-payment checkout |
| **JavaScript Intl APIs** | Date, time and INR currency formatting |
| **Outfit & Plus Jakarta Sans** | Display and interface typography |

### Backend and database

| Technology | Purpose |
| --- | --- |
| **Node.js 24** | JavaScript server runtime (development version 24.15.0) |
| **Express.js 5** | REST API routing, middleware and HTTP responses |
| **Sequelize 6** | SQL models, associations, queries and transactions |
| **Sequelize CLI** | Versioned database migrations |
| **TiDB Cloud** | Cloud-hosted MySQL-compatible relational SQL database |
| **Zod** | Request-body, query-string and path-parameter validation |
| **JWT** | Access-token authentication |
| **bcrypt** | Password hashing and verification |
| **Node.js Crypto** | Refresh-token hashing and Razorpay HMAC signature verification |
| **node-cron** | Appointment reminders and expired-reservation cleanup |
| **PDFKit** | Server-generated PDF invoices |
| **dotenv** | Environment-variable configuration |
| **CORS** | Cross-origin API access configuration |
| **Morgan** | HTTP request logging |

### Integrations, deployment and development

| Technology / platform | Purpose |
| --- | --- |
| **Razorpay** | Test payment order creation, Checkout and payment verification |
| **Brevo** | Transactional email API and invoice attachments |
| **Vercel** | Frontend hosting |
| **Render** | Express backend hosting |
| **TiDB Cloud SQL Console** | Database inspection and management |
| **Postman** | Manual API testing and integration checks |
| **Git & GitHub** | Version control and source-code repository |
| **npm** | Dependency installation and project scripts |

The project uses free-tier services, open-source libraries and test-mode payment integrations for demonstration. Hosting and API usage remain subject to each provider's limits.

## Application Architecture

Blissora follows a three-tier architecture with a component-based React SPA, an MVC-style Express backend with a dedicated service layer, and a relational database. External payment and email providers are accessed through the backend; Razorpay Checkout also runs in the browser.

```mermaid
flowchart TB
    USER[Customer / Staff / Administrator] --> UI["React + Vite SPA<br/>Vercel"]
    UI --> CLIENT["Axios client<br/>Auth Context"]
    CLIENT -->|HTTPS REST API| ROUTES["Express routes<br/>Render"]
    ROUTES --> MW["JWT authentication<br/>Role checks · Zod validation"]
    MW --> CTRL[Controllers]
    CTRL --> SVC[Service layer]
    SVC --> ORM[Sequelize ORM]
    ORM --> DB[(TiDB Cloud)]
    SVC --> RP[Razorpay API]
    SVC --> BREVO[Brevo Email API]
    SVC --> PDF[PDFKit]
    CRON[node-cron jobs] --> SVC
    UI -->|Test checkout| CHECKOUT[Razorpay Checkout.js]
    CHECKOUT -->|Checkout result| UI
    RP --- CHECKOUT
```

### Frontend architecture

| Layer | Responsibility |
| --- | --- |
| Application entry | `main.jsx` mounts React; `App.jsx` initializes shared providers and application routes. |
| Routing | `AppRoutes.jsx` and `rolePaths.js` organize public, authenticated and role-specific navigation. |
| Route guards | `RequireAuth`, `RequireRole` and `GuestOnly` control frontend navigation. |
| Layouts | Root, auth, account, staff and admin layouts provide shared page structure. |
| Context | `AuthContext` manages user/session state; `ToastContext` manages feedback. |
| Pages and components | Feature pages coordinate data fetching, interactions and rendering; shared components provide reusable UI. |
| API modules | Feature-specific HTTP functions use the shared Axios client. |
| Utilities | Booking helpers, date formatting and Razorpay Checkout integration. |

The landing page uses local category metadata for Hair Care, Makeup, Nail Care, Skin Care and Spa & Wellness. Catalog and booking pages fetch real services and availability from the API. Session restoration may still make API requests on the homepage.

### Backend architecture

```text
HTTP Request
    -> Express Router
    -> Authentication / Authorization / Validation Middleware
    -> Controller
    -> Service (business rules and transactions)
    -> Sequelize Model / External API
    -> HTTP Response

Errors -> Centralized error handler -> JSON error response
```

| Layer | Responsibility |
| --- | --- |
| Routes | Versioned endpoint definitions and middleware composition. |
| Middleware | JWT verification, active account checks, role enforcement, validation and error handling. |
| Controllers | Read validated inputs, call services and format HTTP responses. |
| Services | User management, scheduling, booking, payment verification, reviews and dashboard logic. |
| Models and migrations | Relational schema, foreign keys, constraints, associations and schema evolution. |
| Constants and utilities | Booking policies, timezone helpers, availability calculations, token helpers, PDF generation and email templates. |
| Jobs | Scheduled appointment reminders and payment-expiry processing. |

### Authentication and authorization

Access tokens are JWTs with a one-hour lifetime and are held in frontend memory. Refresh tokens use a configurable lifetime (seven days by default), are stored in browser localStorage for this demo, and are rotated when refreshed. The backend stores hashed refresh tokens rather than their raw values.

A shared Axios refresh flow prevents concurrent refresh requests within the application from racing against token rotation. Protected requests use the `Authorization: Bearer <access-token>` header. The server verifies the token, current account status, role and relevant resource ownership; frontend route guards are navigation controls rather than the security boundary.

| Role | Default workspace | Access |
| --- | --- | --- |
| `CUSTOMER` | `/account` | Own appointments, invoices, profile and reviews |
| `STAFF` | `/staff/dashboard` | Assigned appointments and associated reviews |
| `ADMIN` | `/admin` | Salon operations, user management and statistics |

## Booking and Payment Workflow

```mermaid
flowchart TD
    A[Select service and date] --> B[Fetch server-generated staff and slots]
    B --> C[Choose staff and available time]
    C --> D[Create pending appointment in transaction]
    D --> E[Create Razorpay test order]
    E --> F[Open Test Mode Checkout]
    F -->|Checkout success| G[Submit payment verification to API]
    G -->|Valid captured payment| H[Mark payment PAID and appointment CONFIRMED]
    H --> I[Send confirmation email]
    H --> J[Scheduled appointment reminder]
    H --> K[Staff or admin marks appointment completed]
    K --> L[Generate PDF invoice and send invoice email]
    K --> M[Customer can submit review]
    F -->|Unpaid / abandoned| N[Reservation expires]
    N --> O[Release availability]
```

### Appointment lifecycle

```mermaid
stateDiagram-v2
    [*] --> PENDING_PAYMENT
    PENDING_PAYMENT --> CONFIRMED: Verified payment
    PENDING_PAYMENT --> EXPIRED: Reservation expires
    CONFIRMED --> CANCELLED: Permitted cancellation
    CONFIRMED --> CONFIRMED: Permitted reschedule
    CONFIRMED --> COMPLETED: Staff/admin after service end
    CONFIRMED --> NO_SHOW: Staff/admin after service end
```

The diagram shows the main exposed booking flow. Rescheduling changes the appointment time without creating a new payment order.

### Business rules

| Policy | Behaviour |
| --- | --- |
| Timezone | Asia/Kolkata (IST) for salon dates; appointment timestamps stored as UTC datetimes. |
| Slot interval | 15 minutes; treatment duration and buffer must fit within eligible working hours. |
| Booking horizon | Future appointments up to 60 days ahead. |
| Pending payment | Reservation expires after 15 minutes or at its start time, whichever is earlier. Expiry job runs every minute while the backend is running. |
| Customer cancellation/reschedule | Upcoming confirmed appointments, at least two hours before the original start time. |
| Admin cancellation/reschedule | Upcoming confirmed appointments; admin can override the customer notice deadline. |
| Completion/no-show | Staff/admin actions are allowed for eligible confirmed appointments after scheduled service end. |
| Invoices | Generated for completed, paid appointments; authorized customer download and email attachment. |
| Reviews | One customer review per completed appointment; rating is an integer from 1 to 5. |
| Reminders | Cron checks every 15 minutes for confirmed appointments starting within the next 24 hours that have not received a reminder. |

The backend is the source of truth for availability, pricing, payment verification and all status changes. Client-side checks are only a usability aid.

## Database Design

The relational data model contains **12 application tables**, plus Sequelize's migration metadata table (`SequelizeMeta`).

```mermaid
erDiagram
    USERS ||--o{ REFRESH_TOKENS : has
    USERS ||--o| STAFF : professional_profile
    USERS ||--o{ APPOINTMENTS : books
    STAFF ||--o{ STAFF_SERVICES : offers
    SERVICES ||--o{ STAFF_SERVICES : assigned_to
    STAFF ||--o{ STAFF_SCHEDULES : works
    STAFF ||--o{ STAFF_LEAVES : takes
    STAFF ||--o{ APPOINTMENTS : serves
    SERVICES ||--o{ APPOINTMENTS : selected_for
    APPOINTMENTS ||--o| PAYMENTS : payment
    APPOINTMENTS ||--o| REVIEWS : reviewed_by
    SALON_HOURS {
        int dayOfWeek
        time openTime
        time closeTime
        boolean isClosed
    }
    HOLIDAYS {
        date date
        string reason
    }
```

Salon hours and holidays are independent scheduling configuration tables used by the availability engine. Entity names in the diagram are normalized for readability; the actual user table is named `Users`.

| Table | Purpose |
| --- | --- |
| `Users` | Accounts, contact details, password hashes, roles and active status |
| `refresh_tokens` | Hashed refresh tokens, expiry and revocation information |
| `services` | Treatment catalog, prices, duration, buffers, categories and active status |
| `staff` | Staff profiles, linked accounts, experience and active status |
| `staff_services` | Many-to-many relationship between staff and services |
| `salon_hours` | Weekly salon opening and closing hours |
| `staff_schedules` | Weekly staff working periods |
| `holidays` | Salon-wide closure dates |
| `staff_leaves` | Staff-specific unavailable time intervals |
| `appointments` | Booking records, service snapshots, timings and status |
| `payments` | Razorpay order/payment identifiers, amount in paise and verification status |
| `reviews` | Appointment-linked customer ratings and comments |

Foreign keys and unique constraints protect relationships, including unique staff/service assignments and one payment and review record per appointment. Booking-time snapshots retain the agreed service details even if the catalog is updated later.

## REST API Reference

All endpoint paths below are relative to `/api/v1`. Use `Authorization: Bearer <access-token>` on protected endpoints. Successful JSON responses generally follow `{ "success": true, "data": ... }`; errors include `success: false`, `errorCode` and `message`. The invoice endpoint returns a PDF instead of JSON.

### Public and authentication APIs

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/health` | Backend health check |
| POST | `/auth/register` | Register a customer |
| POST | `/auth/login` | Sign in |
| POST | `/auth/refresh` | Rotate refresh token and renew session |
| POST | `/auth/logout` | Revoke refresh session |
| GET | `/services` | List active treatments |
| GET | `/services/categories` | List active service categories |
| GET | `/services/:id` | Retrieve treatment details |
| GET | `/staff` | List active professionals |
| GET | `/staff/:id` | Retrieve professional details |
| GET | `/staff/:id/services` | Retrieve assigned public services |
| GET | `/salon-hours` | Retrieve salon operating hours |
| GET | `/availability` | Generate available staff and time slots |
| GET | `/reviews` | Public reviews and rating summary, optionally filtered by staff/service |

### Account and customer APIs

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/users/me` | Retrieve authenticated user's profile |
| PATCH | `/users/me` | Update name and phone |
| PATCH | `/users/me/password` | Change password |
| POST | `/appointments` | Create a pending appointment and payment order |
| GET | `/appointments` | List customer's appointments |
| GET | `/appointments/:id` | Retrieve owned appointment |
| PATCH | `/appointments/:id/cancel` | Cancel eligible appointment |
| PATCH | `/appointments/:id/reschedule` | Reschedule eligible appointment |
| POST | `/appointments/:id/payment/verify` | Verify Razorpay checkout result |
| GET | `/appointments/:id/invoice` | Download eligible PDF invoice |
| GET | `/appointments/:id/review` | Retrieve appointment-specific review |
| POST | `/reviews` | Create review |
| GET | `/reviews/me` | List customer's reviews |
| PATCH | `/reviews/:id` | Update owned review |
| DELETE | `/reviews/:id` | Delete owned review |

### Staff APIs

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/staff/appointments` | List assigned appointments |
| GET | `/staff/appointments/:id` | Retrieve assigned appointment |
| PATCH | `/staff/appointments/:id/status` | Complete appointment or mark no-show |
| GET | `/staff/reviews` | View associated customer feedback |

### Administrator APIs

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/admin/dashboard` | Operational statistics and recent appointments |
| GET | `/admin/users` | Search and filter users |
| GET | `/admin/users/:id` | Retrieve user details |
| PATCH | `/admin/users/:id/status` | Activate or deactivate customer/staff account |
| GET | `/admin/services` | List active and inactive treatments |
| POST | `/admin/services` | Create service |
| PATCH | `/admin/services/:id` | Update service |
| PATCH | `/admin/services/:id/status` | Change service availability status |
| DELETE | `/admin/services/:id` | Soft-delete service |
| GET | `/admin/staff` | List all staff profiles and assignments |
| POST | `/admin/staff` | Create staff profile |
| PATCH | `/admin/staff/:id` | Update staff profile |
| DELETE | `/admin/staff/:id` | Soft-delete staff profile |
| PUT | `/admin/staff/:id/services` | Replace assigned services |
| GET | `/admin/appointments` | List and filter appointments |
| GET | `/admin/appointments/:id` | Retrieve appointment details |
| PATCH | `/admin/appointments/:id/cancel` | Administrative cancellation |
| PATCH | `/admin/appointments/:id/reschedule` | Administrative rescheduling |
| PATCH | `/admin/appointments/:id/status` | Complete appointment or mark no-show |

### Administrator scheduling APIs

| Method / operation | Endpoint or route group | Purpose |
| --- | --- | --- |
| GET | `/admin/salon-hours` | Retrieve weekly salon hours |
| PUT | `/admin/salon-hours/:dayOfWeek` | Configure a day's operating hours |
| GET | `/admin/staff/:id/schedules` | Retrieve staff weekly schedules |
| PUT | `/admin/staff/:id/schedules/:dayOfWeek` | Configure a staff working day |
| CRUD | `/admin/holidays` | Manage holidays and salon closures |
| CRUD | `/admin/staff/:id/leaves` | Manage staff leave periods |

The last two rows identify route groups rather than literal HTTP methods. Consult the current scheduling route and validator files for individual mutation paths and exact request schemas. The route files are the authoritative API reference.

### Example: search availability and reserve an appointment

First request available times using a valid service ID and future date:

```http
GET /api/v1/availability?date=YYYY-MM-DD&serviceId=1&staffId=1
```

`staffId` is optional. The response includes salon timezone, service duration/buffer, any closure reason and eligible staff with their generated slots. Then submit an exact returned start time using a customer access token:

```http
POST /api/v1/appointments
Authorization: Bearer <customer-access-token>
Content-Type: application/json
```

```json
{
  "staffId": 1,
  "serviceId": 1,
  "startDateTime": "2030-01-07T04:30:00.000Z",
  "notes": "Optional appointment notes"
}
```

The timestamp is illustrative; use a current available slot within the 60-day booking window and actual database IDs. The backend returns a pending appointment and a payment order containing `razorpayOrderId`, `amountPaise`, `currency` and the public test `keyId`.

After Checkout succeeds, submit the returned fields to `POST /api/v1/appointments/:id/payment/verify`:

```json
{
  "razorpay_order_id": "order_example",
  "razorpay_payment_id": "pay_example",
  "razorpay_signature": "<signature-returned-by-checkout>"
}
```

Only a successful backend verification confirms the reservation. Do not use illustrative payment identifiers for actual test checkout.

## Project Structure

The following is a representative repository layout showing the main modules and responsibilities. Individual filenames and optional documentation assets may differ in the latest checkout.

```text
Blissora/
├── backend/
│   ├── src/
│   │   ├── config/          # Database and environment configuration
│   │   ├── constants/       # Statuses, policies and scheduling constants
│   │   ├── controllers/     # HTTP request/response handlers
│   │   ├── jobs/            # Reminder and payment-expiry cron jobs
│   │   ├── middlewares/     # Auth, role, validation and error handling
│   │   ├── migrations/      # Sequelize database migrations
│   │   ├── models/          # Models and relationships
│   │   ├── routes/          # Public and role-protected REST API routes
│   │   ├── services/        # Business logic and integration services
│   │   ├── utils/           # Time, tokens, slots, email templates and PDFs
│   │   ├── validators/      # Zod schemas
│   │   ├── app.js           # Express configuration
│   │   └── server.js        # Server startup and scheduled jobs
│   ├── scripts/            # Development reset/seed and testing helpers
│   ├── .sequelizerc
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── public/             # Brand and illustration assets
│   ├── src/
│   │   ├── api/            # Shared Axios client and feature API modules
│   │   ├── components/     # Auth, brand, landing, discovery and shared UI
│   │   ├── context/        # AuthContext and ToastContext
│   │   ├── hooks/          # Reusable hooks where needed
│   │   ├── layouts/        # Root, Auth, Account, Staff and Admin layouts
│   │   ├── pages/          # Public, auth, account, booking, staff and admin pages
│   │   ├── routes/         # AppRoutes.jsx and rolePaths.js
│   │   ├── styles/         # Shared and landing-page CSS
│   │   ├── utils/          # Booking and Razorpay helpers
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── .env.example
│   ├── tailwind.config.js
│   ├── vite.config.js
│   └── package.json
├── docs/
│   └── assets/             # Optional banner and screenshot gallery
└── README.md
```

## Getting Started

### Prerequisites

- Node.js 24, npm and Git.
- A dedicated TiDB Cloud development database and connection configuration.
- A Brevo API key and configured sender for email testing.
- Razorpay **Test Mode** API keys for payment testing.

### 1. Clone the repository

```bash
git clone <YOUR_REPOSITORY_URL>
cd <YOUR_PROJECT_DIRECTORY>
```

<!-- Replace repository and directory placeholders with the actual repository URL and clone directory. -->

### 2. Install and configure the backend

```bash
cd backend
npm install
```

Create `backend/.env` using the repository's `.env.example` as a reference. The following illustrates the known configuration keys; replace placeholders with your own development values.

```dotenv
NODE_ENV=development
PORT=5000
DATABASE_URL=<your-tidb-connection-url>
JWT_SECRET=<long-random-development-secret>
JWT_REFRESH_EXPIRY_DAYS=7
BREVO_API_KEY=<your-brevo-api-key>
EMAIL_FROM_NAME=Blissora
EMAIL_FROM_ADDRESS=<verified-sender-email>
RAZORPAY_KEY_ID=rzp_test_<your-key-id>
RAZORPAY_KEY_SECRET=<your-test-key-secret>
```

Keep database TLS verification enabled and configure CORS using the actual backend configuration. Never commit `.env` files, API keys, database credentials or token secrets. The example explicitly sets port 5000 to match the frontend example below; if using a different port, change both configurations.

Run migrations and start the development server:

```bash
npx sequelize-cli db:migrate
npm run dev
```

Check the backend at `http://localhost:5000/api/v1/health`.

### 3. Prepare development test data (optional)

If the development helper `backend/scripts/reset-and-seed.js` is present, it can populate sample customer, staff and admin accounts, services, assignments, salon hours, staff schedules, leave, holidays, appointments, synthetic payment records and reviews.

> **Destructive operation:** This resets all application data. Run only against a dedicated, disposable development database. Confirm the connection target, back up needed data and stop the backend/cron jobs first. Never run this on a hosted/shared database with data you need to preserve.

```bash
node scripts/reset-and-seed.js --reset
```

The helper is designed to require `NODE_ENV=development` and the explicit reset flag. After it completes, restart the backend with `npm run dev`. Use the generated test accounts and IDs printed by the script. Clear stale frontend sessions after resetting; invalidate old JWTs if necessary. Synthetic payments are display/invoice fixtures, not real Razorpay test orders. Create a fresh booking through the API to exercise Checkout.

Without a seed helper, register a test customer and configure staff, services and schedules using existing admin APIs or your project's admin setup procedure.

### 4. Install and configure the frontend

Open a second terminal from the repository root:

```bash
cd frontend
npm install
```

Create `frontend/.env`:

```dotenv
VITE_API_BASE_URL=http://localhost:5000/api/v1
```

Start Vite:

```bash
npm run dev
```

Open `http://localhost:5173` (or the URL displayed by Vite). Use the public pages to discover treatments, then sign in with the appropriate role to access customer, staff or admin workflows.

To create a deployable frontend build:

```bash
npm run build
```

Vite environment variables are exposed to the browser. Never place JWT secrets, Brevo keys, Razorpay secret keys or database credentials in frontend environment variables.

## Testing and Validation

Development included **approximately 315 recorded backend test checks (300+)**, combining Postman API checks, validation tests, scheduling algorithm tests, database integration tests and repeated verification of security-sensitive workflows.

| Phase | Module | Approximate recorded checks |
| --- | --- | ---: |
| 1–4 | Initialization, database, authentication, validation and services | 68 |
| 5 | Staff management and relational checks | 33 |
| 6 | Scheduling, validators and availability engine | 153 |
| 7 | Appointment booking and management | 30 |
| 8 | Notifications and reminders | 2 |
| 9 | Payments, payment verification and invoices | 12 |
| 10 | Ratings and reviews | 10 |
| 11 | Admin management and dashboard | 7 |
| **Total** | **Recorded backend checks** | **~315** |

### Critical scenarios exercised

| Area | Verification focus |
| --- | --- |
| Authentication and authorization | Login, registration, token refresh, user roles, resource ownership and account deactivation. |
| Validation and API contracts | Request-body validation, pagination, filtering, HTTP status codes and error structures. |
| Scheduling | Working hours, weekly schedules, holidays, leaves, service buffers and 15-minute slot calculations. |
| Booking | Appointment conflicts, transactional protection, cancellation, rescheduling and state transitions. |
| Payment security | Test orders, signature checks, captured payment details and reservation expiry. |
| Invoice generation | Completion-triggered PDF generation, email attachment and authorized downloads. |
| Notifications | Confirmation/reminder workflows and scheduled jobs. |
| Reviews and administration | Review eligibility, ownership, public averages, admin listings and dashboard summaries. |

> **Counting methodology:** The total is reconstructed from development-session records and is approximate. It includes manual checks and repeat verifications, not 315 distinct automated unit tests. It does not represent frontend regression coverage or a formal security audit.

### Frontend regression checklist

- [ ] Register/login, refresh the page, restore the session and log out.
- [ ] Browse services and complete a fresh Razorpay Test Mode booking.
- [ ] Verify customer appointment management, eligible invoice download and reviews.
- [ ] Sign in as staff and manage an eligible assigned appointment.
- [ ] Verify admin dashboard, users, catalog, staff and scheduling controls.
- [ ] Check mobile layouts, light/dark styling, empty/error states and frontend build.

The checklist is a recommended final validation pass, not a claim that every frontend regression test has already been recorded.

## Deployment

| Component | Platform | Configuration |
| --- | --- | --- |
| Frontend | Vercel | React/Vite build from `frontend/`; output directory `dist`; API base URL in environment settings. |
| Backend | Render | Node.js/Express service from `backend/`; runtime, build/start configuration and server environment variables. |
| Database | TiDB Cloud | Relational database connection with TLS and applied Sequelize migrations. |
| Email | Brevo | Backend-only API credentials and configured sender. |
| Payments | Razorpay | Backend Test Mode credentials and public checkout key. |

### Backend on Render

Configure the service to install backend dependencies and start the Express server using the repository's start script (or `node src/server.js` if appropriate). Set the Node.js version and production environment variables, use Render's assigned `PORT`, apply the database migrations through a controlled deployment step and configure the allowed Vercel origin. Do not use the development reset/seed script on the deployed database.

### Frontend on Vercel

Use the `frontend` directory as the project root, build with `npm run build`, and serve Vite's `dist` output. Configure SPA routing fallback so nested React Router paths work on direct visits and reloads. Set `VITE_API_BASE_URL` to the actual deployed API, including `/api/v1`.

```dotenv
VITE_API_BASE_URL=https://<your-render-service>.onrender.com/api/v1
```

### Free-tier startup and scheduled jobs

The static landing categories allow visitors to explore the homepage while the backend is starting. The preloader initiates a non-blocking health request when it runs, but this does not guarantee readiness. Live catalog, account and booking operations still require the API to be available.

The node-cron jobs run inside the backend process. If the hosting service sleeps, stops or restarts, reminder delivery and expiry processing may be delayed until it resumes. This is an accepted limitation of the demo deployment, not a guarantee of continuous background-job execution. Provider availability and free-tier limits should be checked before deploying.

## Scope and Limitations

Blissora is intentionally scoped as a single-salon assessment and portfolio application. It demonstrates core full-stack workflows without unnecessary infrastructure.

- Customer preference profiles and staff replies to reviews were intentionally excluded.
- Payments use Razorpay Test Mode only. Refunds, webhooks and reconciliation of late/unreported payments are not implemented; cancelled paid appointments are not automatically refunded.
- Dashboard payment totals are gross verified test payments, not actual revenue or refund-adjusted financial reports.
- Email reminders and reservation expiry rely on the running backend process. No durable job queue or exactly-once email delivery is provided.
- Account deactivation or changes to scheduling configuration do not automatically resolve all existing bookings; affected appointments can be managed through admin tools.
- The browser stores refresh tokens in localStorage for this demo. Stronger production token-storage and security measures remain future work.
- Full frontend regression coverage and production deployment verification are not established by the recorded development test counts.

### Future enhancements

Potential extensions include customer preference profiles, staff review responses, calendar synchronization, durable scheduled-job processing, payment reconciliation/refunds, expanded automated frontend testing, and production security hardening.

## Author

**Chaitanya More** — Full-Stack Developer

- GitHub: [@chaitanyamore003](https://github.com/chaitanyamore003)
- LinkedIn: [Chaitanya More](https://www.linkedin.com/in/chaitanya-more-472203244/)

## License

No license has been specified for this repository. Add a `LICENSE` file and update this section if you choose to publish it under an open-source license.

---

<p align="center">
  <strong>Made with care by Chaitanya More.</strong><br />
  <em>Blissora — Your beauty, your moment.</em>
</p>
