# Payroll "Paid" → AIMS pipeline — architecture, dashboard, plan (2026-10-06)

Status: PLAN ONLY. No code written. AIMS stays read-only until its owner agrees to a receiving side.
Written for: Mohammed Shaz and whoever owns AIMS.

## 1. What is being asked
When HR marks an employee's salary **Paid** in HRMS, tell AIMS: *this employee, ID, name, amount, paid on this date* — so AIMS accounting shows the salary as an expense.

## 2. AIMS architecture (read-only probe of `ambrits-training-hub`, 2026-10-06; structure only, no personal data read out)

| What | Finding |
|---|---|
| Is | Ambrits' institute system. Firebase project `ambrits-training-hub`. HRMS reaches it as a second Firebase app (`aimsApp`) through `AimsAdapter.js`, logged in with a read login (`VITE_AIMS_AUTH_EMAIL`). Its own source is **not in our workspace**. |
| `students` | 328 docs. Fees, course, trainer, counselor, status. |
| `payments` | 408 docs. Student fee receipts (amount, paidAt, paymentMode, referenceNumber, invoiceId). Money **in**. |
| `expenses` | **7 docs only**: Office Rent ×5, Repair & Maintenance ×2. Money **out**. Fields: `title, category, amount, expenseDate ("YYYY-MM-DD" string), paymentMode (Cash/UPI/…), description, attachmentUrl, createdBy, createdAt`. **No status, no employeeId, no employee name.** **Zero Salaries rows today.** |
| `users` | 9 staff (trainer, counselor, marketer, overseas, super_admin, maid). `employeeId` on only 3 of 9. **No salary stored** (0 of 9). So "salary from AIMS" returns nothing today. |
| `incentives` | 6 docs (userId, amount, status, type). Already read by HRMS. |
| `notifications` | 3 docs (userId, title, message, read). |
| Empty/absent | salaries, staff, staffPayments, accounts, transactions, batches, fees, settings, hrmsSync. |

Consequence: the natural landing place for "salary paid" is an **`expenses` row, category `Salaries`**. AIMS's expense shape can carry it, but employee ID/name would go in extra fields or the title/description, because the schema has no slot for them. AIMS's accounting UI has never shown a Salaries category.

Flags for the AIMS owner (not ours to fix): AIMS `users` docs contain a `password` field on 5 of 9 staff (values not read or printed) — check whether these are plaintext. Already known: AIMS serves all staff data to any logged-in browser.

## 3. What already exists in HRMS (half-built)
Path today: `markPayrollPaid` (HrmsAdminPortal.jsx:1274) → `pushHrmsSalaryToAims` → `queueAimsExpense` → writes `hrms_expenses_outbox/{payoutId}` in OUR project (`synced:false`). **Nothing reads that outbox.** Production has exactly 1 doc in it (`aims-payout-AMB-002-Current_30-Day_Cycle`, `synced:false`). So "send to AIMS" currently ends in a drawer nobody opens.

Problems found, all to fix in the build:
1. **Dead end** — no consumer; `synced` never flips.
2. **Key collides across months** — `payoutId = aims-payout-<empId>-<cycle>` and the cycle label is the constant `Current 30-Day Cycle`, so July's payout overwrites June's.
3. **No payroll history** — payroll doc is `pay-<employeeId>`, one doc reused every cycle (`cycle: 'Current Cycle'`). The outbox is the only per-payment record, so it must be keyed per month.
4. **Undo payment is not sent** — reverting Paid→Pending leaves the outbox row saying Paid.
5. **Browser fire-and-forget** — staged from the browser before the payroll save returns. If the save fails the screen rolls back but the outbox row stays; if the tab closes, nothing retries.
6. **Identity** — HRMS `employeeId` (AMB-00x) vs AIMS user uid; `employeeId` exists on 3 of 9 AIMS users; the adapter relies on a hard-coded alias table.

## 4. Options (recommendation first)

**A (recommended): server-side outbox + AIMS-owned receiver.**
HRMS (Cloud Function, server side) turns every Paid into one outbox event; a delivery worker posts it to an HTTPS endpoint that **AIMS exposes and AIMS validates/writes itself**. We never get write access to AIMS's database. Retries + status live in our outbox. *Needs: AIMS owner adds one function + a shared secret.*

B: AIMS pulls our outbox (like `hrms_ams_attendance_sync`, which AMS already reads cross-project). Zero AIMS credentials from us, but AIMS must build a reader and mark rows done in OUR db (needs a rules change here) — no delivery confirmation without that.

C: HRMS writes AIMS `expenses` directly. Fastest, but breaks the standing "AIMS read-only" rule and needs an AIMS rules change. Only with the owner's explicit approval.

D (fallback, no AIMS work): keep the outbox + a **Payouts to AIMS** screen/CSV so the accountant keys the rows into AIMS by hand. Useful as the safety net for A/B.

## 4b. The message (contract)
```
payoutId     salary-<employeeId>-<YYYY-MM>   idempotency key; same key = same payment, never duplicated
type         "salary_paid" | "salary_reversed"
employeeId   AMB-002
employeeName ...
employeeEmail ...                             lets AIMS match its own user when employeeId is missing
amount       net pay, rupees, integer-rounded (HRMS rounds once, here)
paidDate     YYYY-MM-DD
period       YYYY-MM (the salary month)
payMethod    Bank Transfer | UPI | Cash
txnId        TXN-...
```
AIMS lands it as an `expenses` row: `category "Salaries"`, `title "Salary — <name> (<period>)"`, `amount`, `expenseDate = paidDate`, `paymentMode`, `description` carrying employeeId + txnId, and extra fields `employeeId, hrmsPayoutId`. A reversal removes or counter-posts the row (AIMS owner's choice).

## 5. Dashboard
**HRMS (ours, in Payroll):**
- Column **AIMS** on each payroll row: Not paid yet · Queued · Delivered ✓ (with AIMS ref) · Failed ⟳ (reason) · Reversed.
- Summary card for the month: Paid ₹X (n staff) · Delivered n · Queued n · **Failed n** — red when > 0.
- **Payouts to AIMS** panel: one row per event (employee, amount, paid date, state, attempts, last error, delivered at) with **Retry** and **Retry all failed**; filter by month/state.
- Reconciliation line: HRMS paid total for the month vs AIMS-confirmed total; any difference is listed by employee.
- Undo-payment shows a confirm: "This also tells AIMS the payment is reversed."

**AIMS (theirs):** `Salaries` category in Accounting → Expenses, entries appear on the existing expense list/totals. We design nothing here; the owner decides category list, monthly totals and who can edit. Today AIMS has no Salaries rows and no category for them.

## 6. Plan (phases; nothing started)
0. **Decisions (you + AIMS owner):** A, B, C or D · who owns AIMS · endpoint/secret owner · reversal behaviour · Cash/UPI/Bank mapping. *Blocks everything after 1.*
1. **Data & IDs (HRMS, ~0.5 day):** month key from `paidDate`; employee ↔ AIMS user mapping from email (stop relying on the alias table); one-off fix for the 1 existing outbox doc (`Current_30-Day_Cycle` → `2026-10` or discard).
2. **Server trigger (HRMS, ~1 day):** Cloud Function on `hrms_payroll/{id}` write: status becomes Paid → create outbox event; status leaves Paid → reversal event. Idempotent by `payoutId`; browser stops writing the outbox. Rules: outbox write only by the function.
3. **Delivery worker (HRMS, ~1 day):** on new outbox event POST to AIMS with HMAC signature; success → `delivered`, failure → backoff retries (scheduled every 15 min, max 8), then `failed` + notification to HR. Dry-run mode first: log only, send nothing.
4. **Dashboard (HRMS, ~1 day):** section 5. Dashboard only shows server state, never invents "Delivered".
5. **AIMS receiver (AIMS owner, ~0.5–1 day, outside this repo):** verify signature, validate, upsert `expenses` by `hrmsPayoutId`, return AIMS doc id.
6. **Tests (~1 day):** emulator suites: pay → one event; double click / retry → still one; undo → reversal; save fails → no event; AIMS down → retries then failed → Retry works; month rollover → two distinct events; amount rounding; wrong employee ID → rejected, flagged on dashboard. Contract test shared with AIMS owner.
7. **Rollout:** deploy dry-run → shadow for one pay cycle with AIMS receiver in log-only → compare with the accountant's manual entries → switch on. No rules deploy without your explicit yes.

HRMS-side effort ≈ 4–5 days build + tests once decisions land; the AIMS side is separate.

## 7. Open questions (need your answer)
1. Who owns AIMS code and can add the receiver? (Option A/B depend on it.)
2. Is a salary expense in AIMS meant to be **net pay** (what the employee received) or gross cost to the company?
3. On undo-payment: delete the AIMS expense, or post a negative counter-entry?
4. Should Cash / UPI / Bank Transfer be kept as paid, or does AIMS only use its own list?
5. Do you want the manual fallback (D) from day one?
