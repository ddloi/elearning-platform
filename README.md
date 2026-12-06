# 🎓 EduFlow — Enterprise Online Learning & Course Management Platform

<p align="center">
  <img src="https://img.shields.io/badge/Next.js-16.2-black?style=for-the-badge&logo=next.js&logoColor=white" />
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black" />
  <img src="https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" />
  <img src="https://img.shields.io/badge/Strapi_CMS-Headless-4945FF?style=for-the-badge&logo=strapi&logoColor=white" />
  <img src="https://img.shields.io/badge/Firebase-Auth_&_Firestore-FFCA28?style=for-the-badge&logo=firebase&logoColor=black" />
  <img src="https://img.shields.io/badge/Developer-ddloi-58A6FF?style=for-the-badge&logo=github&logoColor=white" />
</p>

<p align="center">
  A production-grade, full-stack Learning Management System (LMS) engineered with Next.js App Router, Strapi Headless CMS, and Firebase, developed by <strong>Đặng Đại Lợi (<a href="https://github.com/ddloi">@ddloi</a>)</strong>.
</p>

---

## 📸 Application Showcase & Screenshots

### 1. Course Discovery Catalog
<p align="center">
  <img src="docs/courses_preview.png" alt="EduFlow Course Discovery" width="95%" />
  <br/>
  <em>Figure 1: Course Catalog — Category taxonomy filters, sorting, instructor badges, ratings, student counts, and pricing tiers.</em>
</p>

### 2. Modern Hero Landing Page
<p align="center">
  <img src="docs/home_preview.png" alt="EduFlow Landing Page" width="95%" />
  <br/>
  <em>Figure 2: Homepage Hero — Modern design system, value proposition, and key learning statistics.</em>
</p>

---

## 🌟 Key Features

### 🎓 Student Experience
- **Modern Course Discovery:** Filter and search courses by category, difficulty level, and rating.
- **Interactive Learning Environment:** Structured lesson playback with video player, lesson transcripts, downloadable resources, and lesson completion checkmarks.
- **Quizzes & Assessments:** Multi-question timed quizzes with instant grading, score review, and retake policies.
- **Certificates of Completion:** Automated certificate generation upon 100% course completion.
- **Gamified Leaderboard:** Points and ranking system based on completed lessons, quiz achievements, and learning streaks.
- **Student Dashboard:** Track enrolled courses, active progress percentages, hours spent, and certificates earned.

### 👨‍🏫 Instructor Workspace
- **Course Studio:** Create, edit, and organize courses with modules, chapters, and rich media lessons.
- **Student Analytics:** Real-time visibility into enrollments, completion rates, and average quiz scores using interactive Recharts.
- **Q&A & Discussion Management:** Answer student questions, moderate comments, and engage with learners.

### 🛡️ Administrator Portal
- **Platform Overview:** High-level metrics on total active users, courses published, and platform engagement.
- **User Governance:** Manage student and instructor accounts, role assignments, and permissions.
- **Course Moderation:** Review submitted courses before public publication.
- **CSV Data Export:** Safe CSV reports with spreadsheet injection escaping for enrollments, users, and courses.

---

## 🏗️ System Architecture & Security Boundaries

```text
                                ┌────────────────────────┐
                                │   Next.js App Router   │
                                │   (Frontend & BFF)     │
                                └──────────┬─────────────┘
                                           │
                   ┌───────────────────────┴───────────────────────┐
                   ▼                                               ▼
      ┌────────────────────────┐                      ┌────────────────────────┐
      │   Strapi Headless CMS  │                      │   Firebase Ecosystem   │
      ├────────────────────────┤                      ├────────────────────────┤
      │ • Course Catalog       │                      │ • User Authentication  │
      │ • Curriculum Modules   │                      │ • Progress Data Store  │
      │ • Lessons & Media      │                      │ • Certificate Records  │
      │ • Category Taxonomy    │                      │ • Real-time Sync       │
      │ • Server API Token     │                      │ • Server-side Admin SDK│
      └────────────────────────┘                      └────────────────────────┘
```

- **Server-Authoritative Boundaries:** Course mutations, enrollments, quiz evaluations, and certificate issuance are authorized and verified on the Next.js server boundary via Firebase Admin SDK.
- **Zero Client Credential Leakage:** Strapi private tokens and Firebase Admin private keys are `server-only` and strictly stripped from all client payloads.
- **Anti-Tampering:** Roles cannot be self-escalated from client requests.

---

## 🛠️ Tech Stack & Tooling

- **Core Framework:** Next.js 16 (App Router, Server Components & Server Actions), React 19, TypeScript 5
- **Styling:** Tailwind CSS v4, Base UI Primitives, Lucide Icons, tw-animate-css
- **State Management & Caching:** TanStack React Query v5, Zustand v5
- **Backend & CMS:** Strapi Headless CMS (REST API with qs query filters)
- **Identity & Data Sync:** Firebase Authentication & Cloud Firestore (Client SDK & Firebase Admin SDK)
- **Data Visualization:** Recharts
- **Security & Sanitization:** sanitize-html, zod, server-only
- **Testing:** Playwright, axe-core (WCAG 2.1 AA), Node.js native test runner

---

## 🚀 Getting Started

### Prerequisites
- Node.js `>= 20.x`
- npm
- A Firebase Project (with Authentication & Cloud Firestore enabled)
- Strapi CMS v5 (bundled in `./strapi`, uses SQLite via `better-sqlite3` by default in dev)
- Optional (for testing `firestore.rules` locally): Firebase CLI (`firebase-tools`) and a Java JDK runtime (`java`)

### 1. Clone & Install Dependencies
```bash
git clone https://github.com/ddloi/elearning-platform.git
cd elearning-platform
npm install
```

### 2. Environment Configuration
Copy `.env.example` to `.env.local`:
```bash
cp .env.example .env.local
```

#### A. Firebase Configuration (Client & Admin)
1. **Client SDK:** In Firebase Console -> Project Settings -> General -> Your apps -> Web app -> Copy config values into `NEXT_PUBLIC_FIREBASE_*`.
2. **Admin SDK (Server):** In Firebase Console -> Project Settings -> Service accounts -> Click **Generate new private key** -> Download JSON.
3. Set the following in `.env.local`:
   ```env
   FIREBASE_PROJECT_ID=your_project_id
   FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxxxx@your_project_id.iam.gserviceaccount.com
   FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
   ```

#### B. Strapi Headless CMS Configuration (`./strapi`)
1. Prepare Strapi environment variables:
   ```bash
   cd strapi
   cp .env.example .env
   npm install
   npm run develop
   ```
   On first boot, `./strapi/src/index.ts` seeds sample categories, courses, lessons, and quizzes into SQLite and auto-creates a `nextjs-frontend-token` API token (when running locally with a root `.env.local` present, it also appends `STRAPI_API_TOKEN` to `.env.local`).
2. Or manage tokens manually in Strapi Admin (`http://localhost:1337/admin`) under **Settings** -> **API Tokens** -> copy into `STRAPI_API_TOKEN` in the root `.env.local`, and ensure `STRAPI_URL=http://localhost:1337` is set.
3. For local demo testing of paid courses without a payment gateway, set `ENABLE_DEMO_ENROLLMENT=false` (default safe state) or `true` in local `.env.local` (ignored when `NODE_ENV=production`).

#### C. Firestore Security Rules & Firebase Local Emulator
`firebase.json` configures `firestore.rules` to enforce role-based access (`student`, `instructor`, `admin`), block client self-escalation, and lock server-managed subcollections (`enrollments`, `progress`, `quizAttempts`, `certificates`, `leaderboard`) from client writes (`allow write: if false`).

- Deploy rules to your Firebase project:
  ```bash
  firebase deploy --only firestore:rules
  ```
- Local emulator note: running `firebase emulators:start --only firestore` requires `firebase-tools` and Java (`java`) on `PATH`. Note that `src/lib/firebase.ts` and `src/lib/server/firebase-admin.ts` target your configured Cloud Firebase project directly by default (no automatic emulator host wiring is active in app code).

#### D. Initial Safe Admin Setup
To create the initial platform administrator securely:
1. Register an account through the UI at `/register`.
2. Verify the email in Firebase Authentication Console.
3. In Cloud Firestore Console, open the `users` collection, find the document with your `uid`, and set:
   ```json
   {
     "role": "admin",
     "status": "active"
   }
   ```
4. This ensures no client can arbitrarily elevate themselves to admin without administrative console access.

---

## 🧪 Testing & Quality Assurance

### Run Security & Unit Tests
Tests schema validations, role/ownership boundaries, CSRF origin checks, quiz grading, course completion reconciliation, slug/HTML sanitization, and CSV formula escaping:
```bash
npm run test:security
npm run test:unit
```

### Run End-to-End Browser & Accessibility Smoke Tests
Builds and serves the Next.js app on port `3100`, then runs Playwright across mobile/desktop viewports, light/dark themes, horizontal overflow checks, runtime error checks, and `axe-core` WCAG 2.1 AA audits:
```bash
npm run build
npm run start -- -p 3100
# In a second terminal:
npm run test:browser
```
(Optionally set `BASE_URL=http://127.0.0.1:3000` if serving on another port.)

### Lint, TypeScript & Production Build
```bash
npm run lint
npm run typecheck
npm run build
npm run start
```

---

## 👨‍💻 Author & Contact

- **Developer:** Đặng Đại Lợi
- **GitHub:** [@ddloi](https://github.com/ddloi)
- **Email:** [dangdailoi732006@gmail.com](mailto:dangdailoi732006@gmail.com)
- **LinkedIn:** [ddloi](https://www.linkedin.com/in/ddloi)
- **Institution:** HUFLIT (Ho Chi Minh City University of Foreign Languages & Information Technology)
