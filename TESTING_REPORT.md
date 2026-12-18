# Blood Bank Unit Ledger — Testing & Validation Report (Engine 4)

## 1. Architecture Coverage Across the Four Engines

| Engine | Owner | Implementation Summary |
| :--- | :--- | :--- |
| **Engine 1: Data & Integrity** | Member 1 | Mongoose schemas with strict DB-level constraints (`Donor.js`, `BloodUnit.js`, `BloodRequest.js`, `Ledger.js`, `User.js`): `min`/`max` bounds, `enum` sets, 10-digit phone regex, `expiryDate > collectionDate` validator, screening-to-status guard, collision-free `generateId()`, and `BloodUnit` existence check before inserting `Ledger` records. |
| **Engine 2: Logic & Rule** | Member 2 | Hand-built **Binary Min-Heap (`PriorityQueue`)** + **ABO/Rh Compatibility Matrix** + **Unit State Machine** in `server/engine/bloodAllocationEngine.js`. Chosen for $O(\log n)$ priority request ranking (`Critical > High > Medium > Low`, FIFO tie-breaker) and FEFO (First-Expired, First-Out) compatible unit allocation when fulfilling blood requests. |
| **Engine 3: Interface & Access** | Member 3 | Role-specific UIs (`Admin`, `Staff`, `Doctor`, `Donor`, `Recipient`) in `client/src/`, `scrypt` password hashing + HMAC-SHA256 Bearer tokens (`server/middleware/auth.js`), server-side `requireAuth` & `requireRole(...)` guards on every route, and Admin User Access Management (`Settings`). |
| **Engine 4: Testing & Validation** | Member 4 | Automated unit & integration tests (`server/tests/`), Test Table, Defect Log, Root Cause Notes, and Git version control. |

---

## 2. Test Table

| Test ID | Engine | Scenario | Input / Steps | Expected Result | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **TC-01** | Engine 1 | Donor age constraint (`18–65`) bypassing UI | `Donor` with `age: 16` | Validation rejects (`400`). | Pass |
| **TC-02** | Engine 1 | Donor phone & gender constraints bypassing UI | `Donor` with `phone: "123"`, `gender: "Invalid"` | Schema rejects invalid phone & gender. | Pass |
| **TC-03** | Engine 1 | Expiry date earlier than collection date | `BloodUnit` with `expiryDate < collectionDate` | Schema rejects (`expiryDate` validator). | Pass |
| **TC-04** | Engine 1 | Unscreened/Failed unit marked `Available` | `BloodUnit` with `screeningStatus: "Failed"`, `status: "Available"` | Schema rejects (`status` validator). | Pass |
| **TC-05** | Engine 1 | Request constraints bypassing UI | `BloodRequest` with `patientAge: 0`, `contactNumber: "999"`, `unitsRequired: 0` | Schema rejects all 3 fields. | Pass |
| **TC-06** | Engine 1 | Ledger foreign-key unit check | `POST /api/ledger/add` with non-existent `unitId` | API returns `404` (`does not exist in inventory`). | Pass |
| **TC-07** | Engine 2 | Hand-built Min-Heap (`PriorityQueue`) ordering | Push `[15, 3, 22, 1, 9, 5]` | `peek()` = `1`; pops `[1, 3, 5, 9, 15, 22]`. | Pass |
| **TC-08** | Engine 2 | Urgency + FIFO request prioritization | Mix of `Critical`, `Medium`, `Low`, `Fulfilled` | Pending only, sorted `Critical` (oldest first) → `Medium` → `Low`. | Pass |
| **TC-09** | Engine 2 | FEFO & ABO/Rh unit allocation | Request `A+` (3 units) with expired/failed/`O-`/`A+` stock | Ignores expired/failed, picks earliest `A+` first, then `O-`. | Pass |
| **TC-10** | Engine 2 | Unit lifecycle state-machine guard | Transition `Issued` → `Available` or `Failed` → `Available` | Rejected (`validateUnitTransition`). | Pass |
| **TC-11** | Engine 2 | Stock classification thresholds | `0`, `1`, and `5` available non-expired units | `Out of Stock`, `Low Stock`, `Available`. | Pass |
| **TC-12** | Engine 3 | Unauthenticated API access | `GET /api/donors` without Bearer token | Rejected with `401 Unauthorized`. | Pass |
| **TC-13** | Engine 3 | Server-side RBAC enforcement | `Doctor` calls `DELETE /api/donors/:id` & `POST /api/inventory/add`; `Staff` calls `GET /api/auth/users` | All rejected with `403 Forbidden`. | Pass |
| **TC-14** | Engine 3 | Public health endpoint | `GET /api/health` | Returns `200` `{ status: 'OK' }`. | Pass |

---

## 3. Defect Log & Root Cause Notes (Pre-Fix Findings Resolved)

| Defect ID | Severity | Module | Issue Found During Initial Audit | Root Cause (Initial Code) | Resolution Applied |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **DEF-01** | High | `BloodUnit` | Allowed `expiryDate <= collectionDate`. | Schema only had `required: true` with no date comparison validator. | Added custom Mongoose `validate` on `expiryDate` + UI check in `Inventory.jsx`. |
| **DEF-02** | Medium | `Donor` | Accepted invalid phone numbers (`"123"`) and arbitrary `gender` strings. | `Donor.js` lacked `match` regex on `phone` and `enum` on `gender`. | Added `/^[0-9]{10}$/` regex and `enum` in `Donor.js` + `pattern` in `Donor.jsx`. |
| **DEF-03** | Critical | `Inventory` | Allowed `Failed` or `Expired` or `Issued` units to be marked `Available`. | `PATCH /:id/status` only ran enum validation via `findByIdAndUpdate`. | Added schema validator + `validateUnitTransition()` state machine in `bloodAllocationEngine.js`. |
| **DEF-04** | High | `Requests` / `Ledger` / `Inventory` | Fulfilling requests and logging ledger entries did not sync with inventory. | Routes were completely decoupled and `Ledger` never checked `BloodUnit`. | Integrated FEFO `allocateUnitsForRequest()` on fulfillment, auto-logged `Ledger` entries, and validated `unitId` in `ledgerRoutes.js`. |
| **DEF-05** | High | `Auth` / API | Demo login only checked React state; backend routes had zero auth/RBAC. | `Login.jsx` bypassed password verification; `server.js` had no auth middleware. | Added `User` model, `scrypt` + HMAC token auth (`authRoutes.js`), and `requireAuth` / `requireRole` middleware on all routes. |
| **DEF-06** | Low | ID Generation | `Date.now()`-only IDs could collide within 1 ms. | Routes used `` `PREFIX-${Date.now()}` ``. | Replaced with `generateId(prefix)` using `crypto.randomBytes(2)`. |
