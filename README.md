# Conference Portal

A full-stack, role-based conference management system built to streamline the end-to-end logistics of academic conferences — from author registration and dynamic form collection to paper reconciliation, travel plan approvals, certificate distribution, and data export.

Built with **React 19**, **Express.js 5**, and **MongoDB Atlas**.

---

## Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Architecture](#architecture)
- [Project Structure](#project-structure)
- [Database Schema](#database-schema)
- [API Reference](#api-reference)
- [Roles & Access Control](#roles--access-control)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Seed Data](#seed-data)
- [Key Workflows](#key-workflows)
- [Frontend Details](#frontend-details)
- [Future Roadmap](#future-roadmap)

---

## Features

### Conference Management
- Create, edit, and delete conferences with custom pricing tiers (early bird / regular)
- Clone global form templates into each new conference automatically
- Cascade delete: removing a conference cleans up all associated forms, submissions, papers, and allowlist entries

### Dynamic Form System
- **9 question types**: short text, long text, multiple choice, dropdown, checkbox, file upload, date, time
- **Conditional logic**: questions appear/hide based on answers to other questions (`showIf` dependencies)
- **Dynamic placeholders**: `{{conference_shortName}}` replaced at render time
- **Dynamic pricing dropdown**: `__DYNAMIC_CATEGORIES__` auto-populates from conference pricing tiers with early bird / regular fee detection
- **Registration form mapping**: mark any form as the registration form and map fields to `email`, `paperId`, `paperTitle` — submissions automatically populate the Paper Master
- **Travel plan form mapping**: mark any form as the travel plan form and map fields to `arrivalDate`, `departureDate` — enables the change-request workflow

### Paper Reconciliation
- Papers are dynamically derived from registration form submissions (no separate paper CRUD)
- Upload expected papers via Excel/CSV with Paper ID, Title, and Author Emails
- Cross-reference expected vs. actual with status classification: **MATCH**, **MISSING**, **EXTRA**
- Synthetic `P-XX` paper aggregates all registered authors for bulk operations

### Travel Plan Approval Workflow
- Authors submit travel plans via the designated travel form
- Re-submitting an already-submitted travel form creates a `TravelChangeRequest` (PENDING) instead of failing
- Admins approve (copies proposed answers into original submission) or reject (no change)
- Full audit trail: all change requests logged with timestamps and user details

### Certificate Distribution
- Three filename-based routing strategies for bulk upload:
  - `user@email.pdf` → routes to that specific author
  - `PAPER-ID.pdf` → routes to all presenting authors of that paper
  - `ALL.pdf` → routes to every allowlisted author in the conference
- Individual upload with manual email assignment
- Authors see certificates grouped by conference with direct download links
- Shared file deduplication: bulk uploads share the same physical file across recipients

### Data Export
- Export any form's submissions to Excel (`.xlsx`)
- Dynamic columns generated from form questions
- File upload answers rendered as clickable hyperlinks
- Travel plan exports include both current and proposed (pending change request) dates
- Styled headers with auto-sizing columns

### Access Control
- 4 hierarchical roles: Super Admin > Admin > Chair > Author
- JWT-based authentication with bcrypt password hashing
- Author registration gated by per-conference email allowlist
- Chairs restricted to their assigned conferences
- Role-based route guards on both backend (middleware) and frontend (PrivateRoute)

### UI/UX
- Dark-first design with light mode support (class-based theme toggle, persisted to localStorage)
- Responsive layout: collapsible sidebar with mobile hamburger drawer
- Page animations via Framer Motion
- Toast notifications for all actions
- Loading states with animated spinners
- Glassmorphism cards with animated background orbs on the login page

---

## Tech Stack

| Layer | Technology | Version |
|-------|-----------|---------|
| **Frontend** | React | 19.2.4 |
| | Vite | 5.4.21 |
| | Tailwind CSS | 3.4.19 |
| | React Router | 7.13.1 |
| | Framer Motion | 12.36.0 |
| | Axios | 1.13.6 |
| | Lucide React | 0.577.0 |
| | React Hot Toast | 2.6.0 |
| **Backend** | Express.js | 5.2.1 |
| | Mongoose | 9.3.0 |
| | JSON Web Tokens | 9.0.3 |
| | bcryptjs | 3.0.3 |
| | Multer | 2.1.1 |
| | ExcelJS | 4.4.0 |
| | XLSX | 0.18.5 |
| | PDFKit | 0.17.2 |
| | pdf-lib | 1.17.1 |
| | Joi | 18.0.2 |
| **Database** | MongoDB Atlas | — |

---

## Architecture

```
┌───────────────────┐       REST API        ┌───────────────────┐       Mongoose       ┌──────────────────┐
│   React Frontend  │ ◄────────────────────► │  Express Backend  │ ◄───────────────────► │  MongoDB Atlas   │
│   (Vite, Port     │   Axios + JWT Bearer   │  (Port 5001)      │                       │  (9 Collections) │
│    5173)           │                        │                    │                       │                  │
└───────────────────┘                        └────────┬───────────┘                       └──────────────────┘
                                                      │
                                                 uploads/
                                            (Multer Disk Storage)
                                          Certificates, Form Files
```

**Request Flow:**
1. Frontend sends request with `Authorization: Bearer <jwt>` header
2. `protect` middleware validates JWT and attaches user to request
3. Role middleware (`superAdmin`, `admin`, `chair`) checks permissions
4. Controller processes request, interacts with MongoDB via Mongoose
5. Response returned as JSON (or Excel stream for exports)

---

## Project Structure

```
conference-portal/
├── backend/
│   ├── controllers/                 # Business logic
│   │   ├── authController.js        # Login, register, CRUD admins & chairs
│   │   ├── certificateController.js # Upload, bulk upload, delete, fetch certs
│   │   ├── conferenceController.js  # CRUD conferences, allowlist management
│   │   ├── exportController.js      # Excel export with dynamic columns
│   │   ├── formController.js        # CRUD forms, templates, registration/travel marking
│   │   ├── paperController.js       # Dynamic paper extraction, reconciliation
│   │   ├── submissionController.js  # Form submission, duplicate → change request
│   │   └── travelController.js      # Travel plans, approve/reject, audit logs
│   │
│   ├── middleware/
│   │   ├── authMiddleware.js        # JWT protect, superAdmin, admin, chair guards
│   │   └── upload.js                # Multer disk storage configuration
│   │
│   ├── models/                      # Mongoose schemas
│   │   ├── AuthorAllowlist.js       # Email + conferenceId (unique pair)
│   │   ├── Certificate.js           # Author certificate records
│   │   ├── Conference.js            # Conference metadata + pricing tiers
│   │   ├── ExpectedPaper.js         # Pre-uploaded expected papers for reconciliation
│   │   ├── Form.js                  # Dynamic form schema with 9 question types
│   │   ├── Paper.js                 # Paper master (paperId + authors)
│   │   ├── Submission.js            # Form responses (Map<string, Mixed>)
│   │   ├── TravelChangeRequest.js   # Travel modification requests
│   │   └── User.js                  # Users with roles + bcrypt password hashing
│   │
│   ├── routes/                      # Express route definitions
│   │   ├── authRoutes.js            # /api/auth/*
│   │   ├── certificateRoutes.js     # /api/certificates/*
│   │   ├── conferenceRoutes.js      # /api/conferences/*
│   │   ├── exportRoutes.js          # /api/export/*
│   │   ├── formRoutes.js            # /api/forms/*
│   │   ├── paperRoutes.js           # /api/papers/*
│   │   ├── submissionRoutes.js      # /api/submissions/*
│   │   └── travelRoutes.js          # /api/travel/*
│   │
│   ├── uploads/                     # User-uploaded files (gitignored)
│   ├── index.js                     # Server entry point, DB connection, seed
│   ├── seed-demo.js                 # Demo data seeding script
│   ├── package.json
│   └── .env                         # Environment variables (gitignored)
│
├── frontend/
│   ├── src/
│   │   ├── pages/                   # Role-based dashboard pages
│   │   │   ├── Login.jsx            # Auth page (login + signup)
│   │   │   ├── SuperAdminDashboard.jsx
│   │   │   ├── AdminDashboard.jsx   # 8 sub-views via nested routing
│   │   │   ├── ChairDashboard.jsx   # 3 tabs with conference selector
│   │   │   └── AuthorDashboard.jsx  # Portal + certificates
│   │   │
│   │   ├── components/              # 18 reusable components
│   │   │   ├── Sidebar.jsx          # Responsive sidebar with mobile drawer
│   │   │   ├── FormRenderer.jsx     # Dynamic form rendering + submission
│   │   │   ├── FormBuilderModal.jsx # Form schema designer
│   │   │   ├── CreateConferenceModal.jsx
│   │   │   ├── EditConferenceModal.jsx
│   │   │   ├── ManageConferenceFormsModal.jsx
│   │   │   ├── AdminPapersView.jsx          # Paper reconciliation
│   │   │   ├── AdminChairsView.jsx          # Chair credential management
│   │   │   ├── AdminAuthorsView.jsx         # Email allowlist management
│   │   │   ├── AdminCertificatesView.jsx    # Certificate upload + bulk
│   │   │   ├── AdminTravelApprovalView.jsx  # Approve/reject travel changes
│   │   │   ├── AdminFormTemplates.jsx       # Global form template CRUD
│   │   │   ├── AdminDataExport.jsx          # Excel export per form
│   │   │   ├── AuthorCertificatesView.jsx   # Author's certificates
│   │   │   ├── AuthorPaperList.jsx          # Author-paper mapping table
│   │   │   ├── AuthorTravelPlanView.jsx     # Travel plan + change requests
│   │   │   ├── ChairFillForms.jsx           # Chair form completion
│   │   │   └── ChairPapersView.jsx          # Chair paper view
│   │   │
│   │   ├── context/
│   │   │   ├── AuthContext.jsx      # User state, login/logout, token mgmt
│   │   │   └── ThemeContext.jsx     # Dark/light mode toggle
│   │   │
│   │   ├── App.jsx                  # Routes + PrivateRoute guard
│   │   ├── api.js                   # API base URL configuration
│   │   ├── main.jsx                 # React entry point
│   │   └── index.css                # Tailwind + custom animations
│   │
│   ├── public/
│   ├── dist/                        # Build output
│   ├── vite.config.js
│   ├── tailwind.config.js
│   ├── package.json
│   └── .env                         # Frontend env vars (gitignored)
│
├── .gitignore
└── README.md
```

---

## Database Schema

### User
| Field | Type | Description |
|-------|------|-------------|
| `name` | String | Required |
| `email` | String | Required, unique |
| `password` | String | Required, bcrypt hashed (salt: 10) |
| `role` | Enum | `SUPER_ADMIN`, `ADMIN`, `CHAIR`, `AUTHOR` (default) |
| `conferenceIds` | [ObjectId] | References to Conference (multi-conference support) |
| `conferenceId` | ObjectId | Legacy single conference reference |
| `visiblePassword` | String | For demo/viva purposes |

Pre-save hook hashes password automatically. `matchPassword()` instance method compares input.

### Conference
| Field | Type | Description |
|-------|------|-------------|
| `name` | String | Required |
| `shortName` | String | Required, unique |
| `earlyBirdDeadline` | Date | Required |
| `registrationCategories` | Array | `[{name, regularFee, earlyBirdFee}]` |
| `createdBy` | ObjectId → User | Required |

### Form
| Field | Type | Description |
|-------|------|-------------|
| `title` | String | Required |
| `conferenceId` | ObjectId → Conference | Null for global templates |
| `createdBy` | ObjectId → User | Required |
| `targetRole` | [String] | `['AUTHOR']`, `['CHAIR']`, or both |
| `isTemplate` | Boolean | Global template flag |
| `isRegistrationForm` | Boolean | Enables paper master population |
| `isTravelPlanForm` | Boolean | Enables change-request workflow |
| `registrationFieldMapping` | Object | `{email, paperId, paperTitle}` question ID mappings |
| `travelPlanFieldMapping` | Object | `{arrivalDate, departureDate}` question ID mappings |
| `questions` | Array | See question schema below |

**Question schema:**
```javascript
{
  id: String,           // e.g., "q1"
  label: String,        // e.g., "Upload Registration Receipt"
  type: String,         // short_text | long_text | multiple_choice | dropdown | checkbox | file_upload | date | time
  required: Boolean,
  options: [String],    // For multiple_choice, dropdown, checkbox
  showIf: {             // Conditional rendering
    dependencyId: String,
    matches: String
  }
}
```

### Submission
| Field | Type | Description |
|-------|------|-------------|
| `formId` | ObjectId → Form | Required |
| `conferenceId` | ObjectId → Conference | Required |
| `userId` | ObjectId → User | Required |
| `answers` | Map&lt;String, Mixed&gt; | Question ID → answer value |

**Unique index:** `{formId, conferenceId, userId}` — one submission per user per form per conference.

### Paper
| Field | Type | Description |
|-------|------|-------------|
| `paperId` | String | e.g., "CVIP-102" |
| `title` | String | Required |
| `conferenceId` | ObjectId → Conference | Required |
| `presentingAuthorEmails` | [String] | Required |

**Unique index:** `{paperId, conferenceId}`

### Certificate
| Field | Type | Description |
|-------|------|-------------|
| `conferenceId` | ObjectId → Conference | Required |
| `authorEmail` | String | Lowercase, trimmed |
| `originalName` | String | Original filename |
| `filePath` | String | Disk storage path |
| `uploadedBy` | ObjectId → User | Optional |

**Index:** `{conferenceId, authorEmail}`

### TravelChangeRequest
| Field | Type | Description |
|-------|------|-------------|
| `submissionId` | ObjectId → Submission | Required |
| `formId` | ObjectId → Form | Required |
| `conferenceId` | ObjectId → Conference | Required |
| `userId` | ObjectId → User | Required |
| `proposedAnswers` | Map&lt;String, Mixed&gt; | New answers pending approval |
| `status` | Enum | `PENDING`, `APPROVED`, `REJECTED` |

### AuthorAllowlist
| Field | Type | Description |
|-------|------|-------------|
| `email` | String | Lowercase, trimmed |
| `conferenceId` | ObjectId → Conference | Required |

**Unique index:** `{email, conferenceId}`

### ExpectedPaper
| Field | Type | Description |
|-------|------|-------------|
| `paperId` | String | Required |
| `title` | String | Optional |
| `authorEmails` | [String] | Optional |
| `conferenceId` | ObjectId → Conference | Required |

**Unique index:** `{paperId, conferenceId}`

---

## API Reference

### Auth Routes (`/api/auth`)

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| POST | `/login` | Public | Authenticate user, return JWT |
| POST | `/register` | Public | Register author (allowlist-gated) |
| POST | `/admin` | Super Admin | Create admin account |
| GET | `/admins` | Super Admin | List all admins |
| DELETE | `/admins/:id` | Super Admin | Delete admin |
| POST | `/chair` | Admin+ | Create chair or add conference to existing chair |
| GET | `/chairs` | Admin+ | List all chairs with conference details |
| DELETE | `/chairs/:id` | Admin+ | Delete chair |

### Conference Routes (`/api/conferences`)

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | `/` | Public | List conferences (filtered by allowlist if authenticated) |
| POST | `/` | Admin+ | Create conference, clone form templates |
| GET | `/:id` | Authenticated | Get conference by ID |
| PUT | `/:id` | Admin+ | Update conference details |
| DELETE | `/:id` | Admin+ | Delete conference (cascade) |
| POST | `/:id/add-form` | Admin+ | Add form template to conference |
| GET | `/:id/allowlist` | Chair+ | Get author allowlist |
| POST | `/:id/allowlist` | Chair+ | Add email to allowlist |
| POST | `/:id/allowlist/bulk` | Chair+ | Bulk upload allowlist (Excel/CSV) |
| DELETE | `/:id/allowlist/:email` | Chair+ | Remove email from allowlist |

### Form Routes (`/api/forms`)

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | `/templates` | Admin+ | Get all global form templates |
| POST | `/` | Chair+ | Create form for conference |
| GET | `/:conferenceId` | Authenticated | Get forms (authors see only their targeted forms) |
| PUT | `/:id` | Chair+ | Update form |
| DELETE | `/:id` | Chair+ | Delete form |
| PUT | `/:id/mark-registration` | Admin+ | Mark as registration form with field mappings |
| PUT | `/:id/mark-travel-plan` | Admin+ | Mark as travel plan form with field mappings |

### Submission Routes (`/api/submissions`)

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| POST | `/` | Authenticated | Submit form (multipart for files). Duplicate on travel form → change request |
| GET | `/export/:formId` | Chair+ | Export submissions to Excel |
| GET | `/:conferenceId/my` | Authenticated | Get user's submissions for a conference |

### Paper Routes (`/api/papers`)

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | `/:conferenceId` | Chair+ | Get papers (derived from registration submissions) |
| POST | `/:conferenceId/expected` | Chair+ | Upload expected papers (Excel/CSV) |
| GET | `/:conferenceId/reconciliation` | Chair+ | Get MATCH/MISSING/EXTRA reconciliation |

### Certificate Routes (`/api/certificates`)

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | `/my` | Authenticated | Get logged-in author's certificates |
| POST | `/:conferenceId/upload` | Admin+ | Upload single certificate |
| POST | `/:conferenceId/bulk-upload` | Admin+ | Bulk upload (up to 50 files, filename-routed) |
| GET | `/:conferenceId` | Chair+ | Get all certificates for conference |
| DELETE | `/:id` | Admin+ | Delete certificate |

### Travel Routes (`/api/travel`)

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | `/:conferenceId` | Chair+ | Get all travel submissions + pending changes |
| GET | `/:conferenceId/logs` | Chair+ | Get all change request logs |
| GET | `/:conferenceId/my` | Authenticated | Get author's travel plan + pending request |
| POST | `/:conferenceId/request-change` | Authenticated | Request travel plan change |
| PUT | `/change-request/:id/approve` | Admin+ | Approve change request |
| PUT | `/change-request/:id/reject` | Admin+ | Reject change request |

### Export Routes (`/api/export`)

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | `/forms/:formId/excel` | Chair+ | Export form submissions to formatted Excel |

**Total: 43 endpoints**

---

## Roles & Access Control

```
SUPER_ADMIN ──► ADMIN ──► CHAIR ──► AUTHOR
```

| Role | Can Do |
|------|--------|
| **Super Admin** | Create/delete admins. Full system access. |
| **Admin** | Create/manage conferences, chairs, form templates. Approve/reject travel changes. Upload certificates. Export data. |
| **Chair** | Manage allowlist for assigned conferences. Create custom forms. Fill chair-targeted forms. Export data. |
| **Author** | Self-register (if allowlisted). Fill forms. Submit/update travel plans. Download certificates. |

**Middleware chain:** `protect` → `superAdmin` / `admin` / `chair`

Each higher role inherits the permissions of lower roles in the middleware checks.

---

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) (v18 or later recommended)
- [MongoDB Atlas](https://www.mongodb.com/atlas) account (or local MongoDB instance)
- npm or yarn

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd conference-portal
   ```

2. **Install backend dependencies**
   ```bash
   cd backend
   npm install
   ```

3. **Install frontend dependencies**
   ```bash
   cd ../frontend
   npm install
   ```

4. **Configure environment variables** (see [Environment Variables](#environment-variables))

5. **Start the backend**
   ```bash
   cd ../backend
   npm run dev
   ```

6. **Start the frontend** (in a separate terminal)
   ```bash
   cd frontend
   npm run dev
   ```

7. **Open the app**
   - Frontend: `http://localhost:5173`
   - Backend API: `http://localhost:5001`

### First Login

On first startup, the backend auto-seeds two accounts:

| Role | Email | Password |
|------|-------|----------|
| Super Admin | `admin@portal.com` | `admin123` |
| Admin | `portal-admin@portal.com` | `admin123` |

---

## Environment Variables

### Backend (`backend/.env`)

```env
MONGO_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/<dbname>
PORT=5001
JWT_SECRET=your_jwt_secret_key
SERVER_URL=http://localhost:5001
```

| Variable | Description |
|----------|-------------|
| `MONGO_URI` | MongoDB connection string |
| `PORT` | Backend server port (default: 5001) |
| `JWT_SECRET` | Secret key for JWT signing |
| `SERVER_URL` | Backend base URL (used for file hyperlinks in Excel exports) |

### Frontend (`frontend/.env`)

```env
VITE_API_URL=http://localhost:5001
```

| Variable | Description |
|----------|-------------|
| `VITE_API_URL` | Backend API base URL |

---

## Seed Data

### Auto-Seed (on first startup)

The backend automatically creates Super Admin and Admin accounts if no `SUPER_ADMIN` user exists. See `backend/index.js`.

### Demo Seed Script

For a full demo environment with sample conference, authors, papers, forms, and certificates:

```bash
cd backend
node seed-demo.js
```

This creates:
- Conference: "International Conference on Machine Learning 2026" (ICML26)
- 3 author accounts (`alice@demo.com`, `bob@demo.com`, `charlie@demo.com` — password: `demo123`)
- 2 sample papers with co-author mapping
- Registration form with field mappings
- 5 demo certificate PDFs

---

## Key Workflows

### Author Registration Flow

```
1. Admin/Chair adds author's email to conference allowlist
2. Author visits /login → clicks "Sign up here"
3. POST /api/auth/register validates email against AuthorAllowlist
4. If allowlisted → account created with role AUTHOR → auto-login → redirect to /author
5. If not allowlisted → 403 "Email not authorized"
```

### Dynamic Form Lifecycle

```
1. Admin creates global form template (isTemplate: true)
2. Admin creates conference → selected templates cloned into conference
3. Admin marks one form as Registration Form (maps email, paperId, paperTitle fields)
4. Admin marks one form as Travel Plan Form (maps arrivalDate, departureDate fields)
5. Chair can create additional custom forms for their conference
6. Authors see forms targeted to their role → fill via FormRenderer → submit
7. Submissions stored with answers as Map<questionId, value>
```

### Paper Reconciliation Flow

```
1. Authors submit registration forms → papers auto-extracted via field mappings
2. Chair uploads expected papers spreadsheet (Excel/CSV)
3. GET /api/papers/:conferenceId/reconciliation compares:
   - Expected paper found in submissions → MATCH
   - Expected paper not found → MISSING
   - Submitted paper not in expected list → EXTRA
```

### Travel Plan Change Request Flow

```
1. Author submits travel plan form → Submission created
2. Author re-submits same form → duplicate detected (error code 11000)
3. System checks: is this a travel plan form?
   → Yes: creates TravelChangeRequest with proposedAnswers (status: PENDING)
   → No: returns "already submitted" error
4. If pending request already exists → updates it instead of creating new one
5. Admin reviews: approve (copies proposed into submission) or reject (no change)
6. Audit log preserved for all requests
```

### Certificate Bulk Upload Flow

```
1. Admin uploads files to POST /api/certificates/:conferenceId/bulk-upload
2. For each file, the system reads the filename (without extension):
   - Contains "@" → EMAIL routing → assign to that author
   - Equals "ALL" → ALL routing → assign to every allowlisted author
   - Otherwise → PAPER routing → find paper by ID → assign to all its authors
3. Same physical file is shared across multiple recipients (deduplication)
4. Returns detailed results: { success: [...], failed: [...] }
```

---

## Frontend Details

### Routing

```
/login              → Login.jsx (public)
/superadmin/*       → SuperAdminDashboard (SUPER_ADMIN only)
/admin/*            → AdminDashboard (ADMIN only)
  /admin            → Conferences (default)
  /admin/papers     → Paper Reconciliation
  /admin/chairs     → Chair Management
  /admin/authors    → Author Allowlist
  /admin/certificates → Certificate Upload
  /admin/travel     → Travel Approval
  /admin/forms      → Form Templates
  /admin/export     → Data Export
/chair/*            → ChairDashboard (CHAIR only)
  /chair/forms      → Create Forms
  /chair/fill       → Fill Forms
  /chair/export     → Data Export
/author/*           → AuthorDashboard (AUTHOR only)
  /author           → My Portal (conferences → forms)
  /author/certificates → My Certificates
```

### State Management

| Context | Purpose |
|---------|---------|
| `AuthContext` | User session (login/logout), token in localStorage, user object |
| `ThemeContext` | Dark/light mode toggle, persisted to localStorage |
| `ChairConferenceContext` | Shares selected conference across Chair sub-views |

### Key Components

| Component | Purpose |
|-----------|---------|
| `Sidebar` | Responsive navigation — desktop sidebar + mobile hamburger drawer |
| `FormRenderer` | Renders any form schema into a fillable UI with all 9 field types |
| `FormBuilderModal` | Visual form designer — add/remove/reorder questions |
| `CreateConferenceModal` | New conference with pricing tiers + template selection |
| `ManageConferenceFormsModal` | Link forms to conferences, set registration/travel mappings |

### Styling

- **Tailwind CSS** with custom color variables (indigo, violet, slate)
- **Dark mode** by default, class-based toggle (`dark` class on `<html>`)
- **Custom animations**: `fade-in`, `fade-in-up`, `blob` (background orbs)
- **Glassmorphism**: `backdrop-blur`, semi-transparent backgrounds
- **Responsive**: Mobile-first with breakpoints at `sm`, `md`, `lg`

---

## Future Roadmap

- **Email-based OTP login** — replace password auth with one-time passcodes
- **Payment gateway integration** — collect registration fees via Razorpay/Stripe
- **Email notifications** — auto-notify on form deadlines, certificate uploads, travel approvals
- **Real-time dashboard** — WebSocket-based live updates for admin/chair
- **PDF receipt generation** — auto-generate registration receipts with QR codes
- **Audit logging** — track all admin/chair actions with timestamps
- **Multi-language support** — i18n for international conferences
- **Analytics dashboard** — charts for submission rates, registration stats

---

## Scripts

### Backend

```bash
npm start       # Start production server
npm run dev     # Start with nodemon (hot reload)
```

### Frontend

```bash
npm run dev     # Start Vite dev server
npm run build   # Build for production
npm run preview # Preview production build
```

---

## License

ISC
