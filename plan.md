# Resume Builder AaaS — Institutional (B2B) Layer
## Product Requirements Document v1.0
### For: OpenCode autonomous execution
### Status: Pre-build — no B2B code exists yet

---

## 0. PROBLEM STATEMENT

The existing product is a **React + Firebase + Razorpay** resume builder
(retail layer — ₹99/download, 5 templates, Grok ATS analysis, hosted on Vercel,
Firebase project: `teddy-475215`). It works.

The B2B layer — institutional credit bundles for college placement coordinators —
**has not been built yet**. AI Studio was used for exploration but cannot
debug or execute code reliably. This document supersedes all exploration.

### Root causes of the current block:
1. **Architecture ambiguity** — It's unclear if API routes live in Firebase
   Cloud Functions or a Node/Express `server.ts`. The existing Razorpay
   integration is in `server.ts`, which implies Express. This must be resolved
   before any B2B code is written.
2. **Credit system collision risk** — Retail credits (`userData.credits`) and
   institutional credits (`userData.institutionalCredits`) are two separate
   fields. The existing `Editor.tsx` export gate likely only checks retail credits.
   This integration point will silently fail.
3. **Webhook routing gap** — The existing Razorpay webhook handler processes
   retail orders. Institutional orders carry `notes.institutionId` but the
   webhook has no routing logic to handle them differently.
4. **Zero security rules** — Firestore rules for the B2B collections
   (`institutions/`, `coordinators/`) do not exist.

---

## 1. SYSTEM CONTEXT (Existing — DO NOT MODIFY)

```
Stack:
  Frontend  → React (Vite or CRA), TypeScript, Tailwind CSS
  Backend   → server.ts (Node/Express), Firebase Admin SDK
  Database  → Firestore (Firebase project: teddy-475215)
  Auth      → Firebase Authentication
  Payments  → Razorpay (order create + webhook verify)
  Hosting   → Vercel (frontend + serverless functions OR Express server)

Existing files that matter:
  src/pages/Editor.tsx          → Export gate: checks userData.credits
  server.ts                     → getRazorpay(), Razorpay order creation, webhook
  src/types/user.ts             → UserProfile type (DO NOT modify)
  firestore.rules               → Current security rules (READ before touching)
```

### Existing UserProfile type (approximate — verify by reading src/types/user.ts):
```typescript
interface UserProfile {
  uid: string;
  email: string;
  credits: number;          // RETAIL credits — existing field
  // institutionalCredits   // NOT YET ADDED — add here in Step 1
}
```

---

## 2. WHAT TO BUILD

Four feature groups, executed in strict sequence:

```
PHASE 1: Foundation       → Types + Constants + Firestore Schema
PHASE 2: API Routes       → 8 server-side endpoints
PHASE 3: Payment Flow     → Razorpay order + webhook for institutions
PHASE 4: UI Pages         → 4 new pages (coordinator + institution views)
PHASE 5: Credit Gate Fix  → Patch Editor.tsx export gate
PHASE 6: Security Rules   → Firestore rules for new collections
```

---

## 3. PHASE 1 — FOUNDATION

### 3.1 Create: `src/types/institutional.ts`
```typescript
// New file — DO NOT edit src/types/user.ts (except the one field below)

export type InstitutionTier = 'pilot' | 'standard' | 'full' | 'annual';
export type InstitutionStatus = 'active' | 'inactive' | 'pending';

export interface InstitutionProfile {
  id: string;
  name: string;
  adminEmail: string;
  coordinatorId: string;
  coordinatorEmail: string;
  creditsPurchased: number;
  creditsUsed: number;
  creditsRemaining: number;       // always = purchased - used (recompute on every write)
  tier: InstitutionTier;
  tierPrice: number;
  status: InstitutionStatus;
  razorpayOrderId: string;
  createdAt: FirebaseFirestore.Timestamp;
  expiresAt: FirebaseFirestore.Timestamp;
}

export interface StudentRecord {
  uid: string;
  email: string;
  creditsGranted: number;
  creditsUsed: number;
  joinedAt: FirebaseFirestore.Timestamp;
}

export interface CoordinatorProfile {
  uid: string;
  email: string;
  displayName: string;
  institutionsReferred: string[];   // array of institutionId
  commissionOwed: number;           // ₹ total owed
  commissionPaid: number;           // ₹ total paid
  createdAt: FirebaseFirestore.Timestamp;
}

export interface InstitutionStats {
  creditsPurchased: number;
  creditsUsed: number;
  creditsRemaining: number;
  studentCount: number;
  resumeCount: number;
}
```

### 3.2 Create: `src/constants/institutionalTiers.ts`
```typescript
export const TIERS = {
  pilot:    { credits: 50,  price: 4500,  pricePerCredit: 90  },
  standard: { credits: 200, price: 14000, pricePerCredit: 70  },
  full:     { credits: 400, price: 24000, pricePerCredit: 60  },
  annual:   { credits: 600, price: 33000, pricePerCredit: 55  },
} as const;

export const COORDINATOR_COMMISSION_RATE = 0.10;
export const CREDIT_EXPIRY_MONTHS = 12;
```

### 3.3 Patch: `src/types/user.ts`
```
ONLY add one field to the existing UserProfile interface:
  institutionalCredits?: number;   // undefined means 0 — not yet granted

DO NOT rename, reorder, or remove any existing fields.
```

---

## 4. PHASE 2 — API ROUTES

**Architecture note for OpenCode:** Before writing routes, read `server.ts` to
confirm the Express router pattern. All routes follow this shell:

```typescript
// src/api/[route].ts
import { Request, Response } from 'express';
import { db } from '../firebaseAdmin';  // reuse existing admin init

export async function handler(req: Request, res: Response) {
  try {
    // logic
    res.json({ success: true, data: ... });
  } catch (err) {
    res.status(500).json({ success: false, error: (err as Error).message });
  }
}
```

All routes return `{ success: boolean, data?: any, error?: string }`.

---

### Route 1: `POST /api/institution/create`

**Purpose:** Coordinator registers a college and pays.

**Input (req.body):**
```typescript
{
  institutionName: string;
  adminEmail: string;
  coordinatorId: string;         // Firebase UID of coordinator
  coordinatorEmail: string;
  tier: InstitutionTier;
}
```

**Logic:**
1. Validate tier exists in TIERS constant
2. Call `getRazorpay()` from server.ts to create order:
   ```
   amount: TIERS[tier].price * 100    // paise
   currency: 'INR'
   notes: { institutionId: '<new-doc-id>', coordinatorId, tier }
   ```
3. Create Firestore doc `institutions/{newId}` with status: `'pending'`
4. Return `{ razorpayOrderId, institutionId, amount, key }`

**DO NOT:** activate the institution here. Activation happens only after
webhook confirms payment.

---

### Route 2: `POST /api/institution/verify-payment`

**Purpose:** Webhook handler for Razorpay institutional payment.

**Input (req.body):**
```
Razorpay webhook payload (raw body for signature verification)
```

**Logic:**
1. Verify Razorpay webhook signature (reuse existing pattern from server.ts)
2. Extract `notes.institutionId`, `notes.coordinatorId`, `notes.tier` from payload
3. If signature valid AND event is `payment.captured`:
   a. Update `institutions/{institutionId}`:
      ```
      status: 'active'
      creditsPurchased: TIERS[tier].credits
      creditsUsed: 0
      creditsRemaining: TIERS[tier].credits
      expiresAt: now + CREDIT_EXPIRY_MONTHS months
      ```
   b. Calculate commission: `TIERS[tier].price * COORDINATOR_COMMISSION_RATE`
   c. Update `coordinators/{coordinatorId}`:
      ```
      commissionOwed: increment(commission)
      institutionsReferred: arrayUnion(institutionId)
      ```
4. Return 200 OK to Razorpay

**CRITICAL:** If signature fails, return 400. Never activate on unverified webhook.

---

### Route 3: `GET /api/institution/:id/stats`

**Purpose:** Real-time dashboard numbers.

**Auth check:** Caller must be institution admin OR coordinator linked to this institution.

**Logic:**
1. Fetch `institutions/{id}`
2. Count `institutions/{id}/students` subcollection (for studentCount)
3. Aggregate `creditsUsed` from students for resumeCount
4. Return `InstitutionStats`

---

### Route 4: `POST /api/institution/:id/grant-credit`

**Purpose:** Admin gives a student access to institutional credits.

**Input (req.body):**
```typescript
{
  studentEmail: string;
  creditsToGrant: number;    // default: 1
}
```

**Logic:**
1. Verify caller is institution admin
2. Check `creditsRemaining >= creditsToGrant`
3. Find or create student UID by email (Firebase Admin `getUserByEmail`)
4. Write `institutions/{id}/students/{studentUid}`:
   ```
   creditsGranted: increment(creditsToGrant)
   ```
5. Write to UserProfile: `institutionalCredits: increment(creditsToGrant)`
6. Update institution: `creditsUsed: increment`, `creditsRemaining: decrement`

**CRITICAL:** Steps 4, 5, 6 must run in a Firestore batch write. Not separate calls.

---

### Route 5: `GET /api/institution/:id/students`

**Purpose:** List all students with usage.

**Logic:**
1. Query `institutions/{id}/students` — return all records
2. Sort by `joinedAt` descending
3. Return array of `StudentRecord`

---

### Route 6: `POST /api/coordinator/register`

**Purpose:** Register a new coordinator (done by super-admin or self-registration).

**Input (req.body):**
```typescript
{
  uid: string;
  email: string;
  displayName: string;
}
```

**Logic:**
1. Check `coordinators/{uid}` doesn't already exist
2. Create document with `commissionOwed: 0`, `commissionPaid: 0`, `institutionsReferred: []`
3. Set Firebase custom claim: `role: 'coordinator'` via Admin SDK

---

### Route 7: `GET /api/coordinator/:id/commissions`

**Purpose:** Show coordinator their earnings.

**Logic:**
1. Verify caller is the coordinator OR super-admin
2. Return `{ commissionOwed, commissionPaid, institutionsReferred }`

---

### Route 8: `POST /api/admin/payout`

**Purpose:** Super-admin marks commission as paid.

**Auth check:** Caller must have custom claim `role: 'superadmin'`.

**Input (req.body):**
```typescript
{
  coordinatorId: string;
  amount: number;
}
```

**Logic:**
1. Update `coordinators/{coordinatorId}`:
   ```
   commissionPaid: increment(amount)
   commissionOwed: increment(-amount)
   ```

---

## 5. PHASE 3 — RAZORPAY INTEGRATION NOTE

**Read `server.ts` first.** The existing `getRazorpay()` function and webhook
handler are already present. Do NOT duplicate them.

Changes needed in `server.ts`:
1. Register the new routes:
   ```typescript
   app.post('/api/institution/create', institutionCreateHandler);
   app.post('/api/institution/verify-payment', institutionWebhookHandler);
   // ... etc
   ```
2. The existing webhook handler must NOT break. Add a guard:
   ```typescript
   // At top of webhook handler:
   const isInstitutional = payload.payload.payment.entity.notes?.institutionId;
   if (isInstitutional) {
     return institutionWebhookHandler(req, res);
   }
   // existing retail logic below...
   ```

---

## 6. PHASE 4 — UI PAGES

All pages use existing Tailwind classes. No new CSS files. No new npm packages.

### Page 1: `/institution/register` → `src/pages/InstitutionRegister.tsx`

**Who sees it:** Public page (no auth required to view form; auth required to submit)

**UI elements:**
- Institution name (text input)
- Admin email (text input)
- Tier selector (4 options with price + credit count displayed)
- "Proceed to Payment" button → calls `/api/institution/create` → opens Razorpay modal
- On payment success → redirect to `/institution/dashboard`

**Razorpay modal pattern:** Reuse the existing pattern from the retail payment flow.

---

### Page 2: `/institution/dashboard` → `src/pages/InstitutionDashboard.tsx`

**Auth guard:** `role === 'institutionAdmin'`

**Sections:**
1. **Stats bar** — Credits Purchased | Credits Used | Credits Remaining | Students Enrolled
   - Data from: `GET /api/institution/:id/stats`
   - Refresh every 30 seconds or on user action
2. **Grant Credit panel** — Email input + Grant button → calls `/api/institution/:id/grant-credit`
3. **Link to Students page** → `/institution/students`

**State management:** Local React state + useEffect. No Redux/Context needed.

---

### Page 3: `/institution/students` → `src/pages/InstitutionStudents.tsx`

**Auth guard:** `role === 'institutionAdmin'`

**UI:** Table with columns:
```
Email | Credits Granted | Credits Used | Joined Date
```
- Data from: `GET /api/institution/:id/students`
- Paginate if > 50 rows (client-side pagination, all data fetched at once)

---

### Page 4: `/coordinator/dashboard` → `src/pages/CoordinatorDashboard.tsx`

**Auth guard:** `role === 'coordinator'`

**Sections:**
1. **Earnings summary** — Commission Owed | Commission Paid
2. **Referral link** — Pre-filled URL: `/institution/register?ref={coordinatorId}`
3. **Colleges referred** — List of institution names + tier + date

---

## 7. PHASE 5 — CREDIT GATE FIX (CRITICAL)

**File: `src/pages/Editor.tsx`**

Find the export button logic. Currently it checks:
```typescript
if (userData.credits <= 0) { /* block export */ }
```

Change to:
```typescript
const hasRetailCredit = (userData.credits ?? 0) > 0;
const hasInstitutionalCredit = (userData.institutionalCredits ?? 0) > 0;

if (!hasRetailCredit && !hasInstitutionalCredit) {
  /* block export and show payment modal */
}
```

When export is allowed via institutional credit, deduct from `institutionalCredits`:
```typescript
// After successful export:
if (hasInstitutionalCredit && !hasRetailCredit) {
  // Call: POST /api/institution/use-credit { studentUid }
  // This decrements userData.institutionalCredits and updates student record
}
```

**Add Route 9: `POST /api/institution/use-credit`**
```typescript
// Input: { studentUid: string }
// Logic:
// 1. Find which institution granted this student credit
// 2. Decrement userData.institutionalCredits by 1
// 3. Increment institutions/{id}/students/{studentUid}.creditsUsed by 1
// 4. Increment institutions/{id}.creditsUsed, decrement creditsRemaining
// (Batch write — all 3 in one transaction)
```

---

## 8. PHASE 6 — FIRESTORE SECURITY RULES

**File: `firestore.rules`**

Read the current rules first. Then append:

```javascript
// Institutions — read by admin or linked coordinator
match /institutions/{institutionId} {
  allow read: if request.auth != null && (
    request.auth.token.email == resource.data.adminEmail ||
    request.auth.token.uid == resource.data.coordinatorId ||
    request.auth.token.role == 'superadmin'
  );
  allow write: if false; // All writes go through server-side API routes only

  match /students/{studentUid} {
    allow read: if request.auth != null && (
      request.auth.token.email == get(/databases/$(database)/documents/institutions/$(institutionId)).data.adminEmail ||
      request.auth.token.uid == studentUid
    );
    allow write: if false;
  }
}

// Coordinators — read only by self or superadmin
match /coordinators/{coordinatorId} {
  allow read: if request.auth != null && (
    request.auth.token.uid == coordinatorId ||
    request.auth.token.role == 'superadmin'
  );
  allow write: if false;
}
```

---

## 9. ROUTING — Add to App Router

Find the existing React Router setup. Add:
```typescript
<Route path="/institution/register"  element={<InstitutionRegister />} />
<Route path="/institution/dashboard" element={<ProtectedRoute role="institutionAdmin"><InstitutionDashboard /></ProtectedRoute>} />
<Route path="/institution/students"  element={<ProtectedRoute role="institutionAdmin"><InstitutionStudents /></ProtectedRoute>} />
<Route path="/coordinator/dashboard" element={<ProtectedRoute role="coordinator"><CoordinatorDashboard /></ProtectedRoute>} />
```

Reuse the existing `ProtectedRoute` component — or create one if it doesn't exist:
```typescript
// src/components/ProtectedRoute.tsx
// Props: { role: string, children: ReactNode }
// Logic: if auth.currentUser.customClaims.role !== role → redirect to /
```

---

## 10. EXECUTION SEQUENCE FOR OPENCODE

Execute in this exact order. Do not skip phases. Do not parallelize.

```
Step 1:  READ src/types/user.ts              → Understand existing UserProfile
Step 2:  READ server.ts                      → Understand existing Razorpay + Express setup
Step 3:  READ firestore.rules                → Understand existing security rules
Step 4:  READ src/pages/Editor.tsx           → Find exact credit check location
Step 5:  CREATE src/types/institutional.ts
Step 6:  CREATE src/constants/institutionalTiers.ts
Step 7:  PATCH src/types/user.ts             → Add institutionalCredits field only
Step 8:  CREATE src/api/institution/create.ts
Step 9:  CREATE src/api/institution/verifyPayment.ts
Step 10: CREATE src/api/institution/stats.ts
Step 11: CREATE src/api/institution/grantCredit.ts
Step 12: CREATE src/api/institution/students.ts
Step 13: CREATE src/api/institution/useCredit.ts
Step 14: CREATE src/api/coordinator/register.ts
Step 15: CREATE src/api/coordinator/commissions.ts
Step 16: CREATE src/api/admin/payout.ts
Step 17: PATCH server.ts                     → Register all new routes + webhook routing
Step 18: CREATE src/pages/InstitutionRegister.tsx
Step 19: CREATE src/pages/InstitutionDashboard.tsx
Step 20: CREATE src/pages/InstitutionStudents.tsx
Step 21: CREATE src/pages/CoordinatorDashboard.tsx
Step 22: PATCH src/pages/Editor.tsx          → Fix credit gate
Step 23: PATCH App.tsx (or router file)      → Add new routes
Step 24: PATCH firestore.rules               → Add B2B security rules
Step 25: TEST Razorpay webhook with test key → Verify institution activates
Step 26: TEST grant-credit flow              → Verify student gets institutionalCredits
Step 27: TEST export gate                    → Verify institutional credit deducts correctly
```

---

## 11. CONSTRAINTS (Hard Rules for OpenCode)

| Rule | Reason |
|---|---|
| Never expose Firebase Admin SDK to client | Security — server-side only |
| All Firestore B2B writes go through /api/ routes | Audit trail + security |
| Never break existing retail credit flow | Existing users must not be affected |
| Use batch writes for any multi-document update | Prevent partial state corruption |
| Verify Razorpay signature before any DB write | Fraud prevention |
| Reuse existing getRazorpay() from server.ts | No duplicate Razorpay instances |
| No new npm packages unless unavoidable | Vercel build stability |
| All API responses: { success: boolean, data?, error? } | Consistency |
| Max 150 lines per file — split if needed | Token efficiency |

---

## 12. DEFINITION OF DONE

Before marking build complete:

- [ ] Institution registers → Razorpay modal appears → payment captured → institution activated in Firestore
- [ ] Coordinator commission is credited in Firestore on institution payment
- [ ] Institution admin can grant credit to student email
- [ ] Student with institutional credit can export resume (Editor.tsx gate passes)
- [ ] Institutional credit is deducted after export (not retail credit)
- [ ] Retail user with 0 institutional credits is not affected
- [ ] Institution dashboard shows live stats
- [ ] Firestore rules block all unauthorized reads/writes
- [ ] No console.log in production paths
- [ ] Webhook rejects invalid signatures with 400

---

## 13. KNOWN RISKS (OpenCode must resolve before coding)

| Risk | Resolution Required |
|---|---|
| Is server.ts Express or Firebase Functions? | Read server.ts first. Adjust route registration accordingly. |
| Does ProtectedRoute exist? | Read App.tsx. Create only if missing. |
| Where exactly is Razorpay order creation in server.ts? | Read file, find getRazorpay(), reuse exact pattern. |
| Does Editor.tsx use userData.credits directly or through a hook? | Read Editor.tsx, find exact gate, patch minimally. |
| Are there existing Firestore rules that conflict? | Read firestore.rules before appending. |

---

*Document version: 1.0 | Product: Resume Builder AaaS B2B | Author: Strategic PRD via Claude*