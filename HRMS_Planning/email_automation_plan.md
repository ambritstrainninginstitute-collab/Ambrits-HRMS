# Email automation plan — offer/any letter + asset assignment via Hostinger SMTP

Plan only. No code written. Author: 2026-10-13 (rev 2).

## 0. Decisions locked
- **Mailbox:** the client's **Hostinger HR mailbox** (e.g. `hr@ambrits.com`). Credentials being handed over.
- **Letters:** HR clicks **Send** on an offer letter **or any letter type** → the stored PDF goes to the recipient through the Hostinger HR mail automatically. No manual Gmail step.
- **Assets:** the moment an asset (laptop, books, etc.) is assigned to an employee → that employee is emailed "these assets are assigned to you on this date".

## 1. What we have today
- **Letters** (`HRLetters.jsx`): PDF built in the browser (jsPDF, letterhead + stamp + signature). "Send email" today only downloads the PDF and opens a pre-filled Gmail draft — HR sends by hand. Per-type subject/intro copy already exists (`LETTER_EMAIL_COPY`). Status field already supports Draft / Sent by email / Sent manually.
- **Assets** (`AssetManagement.jsx`): assigning sets `assignedTo`. No email.
- **No mail server.** Only `functions-alerts` (FCM push on new application). No SMTP.
- **One infra block:** the mailbox password must live in **Secret Manager**, which is not enabled on the project yet (same block the HR-alert secret hit). Enabling it is a 2-minute toggle; project is already on Blaze.

## 2. Faster design (fewer moving parts than rev 1)
Two paths, each the simplest that fires at the right moment:

### A. Letters — callable function (instant, user-clicked)
```
HR clicks Send
  → browser makes the PDF (existing jsPDF, unchanged) → base64 (offer PDFs are < 1 MB)
  → calls Cloud Function  sendLetterEmail({ to, kind, subject, body, pdfBase64, fileName, letterId })
  → function sends it over Hostinger SMTP (nodemailer) with the PDF attached,
      using the mailbox password from Secret Manager
  → returns { ok, error? } synchronously (HR sees the result in ~2–4 s, button shows a spinner)
  → on ok: letter marked "Sent by email" + sentAt + sentBy; audit logged
  → on error: "Email failed — download & send manually", the existing Gmail fallback stays
```
Why callable, not a Storage+queue+trigger: HR gets an **immediate** success/fail, there is **no Storage upload, no queue collection, no new rules, no trigger cold-start lag**. Callable request limit is 10 MB; letter PDFs are well under it.

### B. Assets — Firestore trigger (fires on every assignment path)
```
onWrite(hrms_assets/{id})
  → if assignedTo changed to a NEW employee (empty/other → employee)
      and that employee has an email
      and we have not already emailed this exact assignment
  → send an asset-assigned email over the same SMTP (plain HTML, no attachment)
  → stamp the asset doc: assignedEmailAt + assignedEmailedTo = <employeeId>  (de-dupe)
  → audit logged
```
Why a trigger, not a click handler: assets get assigned from the **assign modal, the transfer modal, a plain edit, and CSV import** — a trigger covers all of them, so no assignment is ever missed, and the de-dupe stamp stops a second email when an unrelated field is edited later.

### Shared
- One SMTP helper (nodemailer transport from Secret Manager creds) used by both. Added to the existing `functions-alerts` codebase; deployed with the same one-line command already in use. Never load the broken main `functions` codebase.
- "From": `Ambrits Training Hub <hr@ambrits.com>`, reply-to from the client.

## 3. All conditions / pain points (nothing skipped)

### Letters
- **No recipient email on file** → block before sending, clear message, keep manual fallback. (Offer uses the candidate's application email; other letters use the employee's profile email.)
- **Letter not linked to an employee** → use the typed recipient if present, else block.
- **Double-click / rapid resend** → disable Send while in flight (idempotent; no double email).
- **SMTP auth fails** (wrong/rotated password) → do NOT mark Sent; surface "mail server rejected login".
- **SMTP timeout / transient** → one automatic retry, then error.
- **Attachment too big** (won't happen, but guard) → validate size before the call.
- **"Any letter"** → all KIND types (offer, appointment, increment, experience, relieving, salary, CoC, R&R, blank) reuse the one callable; subject/body per kind (copy exists; blank/CoC get a neutral default).
- **Bounce after send** (bad address the server accepted) → SMTP can't report this synchronously; note it as a known limit of plain SMTP. A transactional service (later) adds bounce webhooks if the client ever needs delivery proof.
- **Audit**: every send writes who/to/when/which letter to `hrms_audit_logs`.

### Assets
- **Assigned via any path** (assign, transfer, edit, import) → trigger catches all.
- **Unassigned** (assignedTo cleared) → no email.
- **Reassigned A → B** → email the new custodian B. (Optional later: notify A that it was returned — not in scope unless asked.)
- **Employee has no email** → skip send, log it, flag the asset row as "not notified" so HR can follow up.
- **Duplicate/retried trigger** (Firestore may re-fire) → the `assignedEmailedTo` stamp makes it idempotent; the same assignment is emailed once.
- **Bulk import assigning many assets at once** → each doc triggers one email; to respect Hostinger's hourly cap, the trigger sends with a small concurrency limit / short spacing. Note: Hostinger business mail typically caps a few hundred emails/hour — fine for normal HR use; a transactional service removes that ceiling if bulk onboarding is ever large.
- **Asset email body**: asset name, category, serial number, assigned date, custodian name, and "report any issue to HR".

### Deliverability (both)
- Mail from a fresh mailbox can hit spam until **SPF + DKIM** are set for the domain. Hostinger sets these for its own mailboxes — confirm they're on before go-live with one test send.

## 4. What is required FROM THE CLIENT
1. **Hostinger HR mailbox credentials**: the **email address**, its **password**, and the **SMTP host + port** (Hostinger is usually `smtp.hostinger.com`, port 465 SSL or 587 TLS). *(In hand / being sent.)*
2. **"From" display name and reply-to address** (e.g. `Ambrits Training Hub <hr@ambrits.com>`).
3. **OK to enable the Secret Manager API** on the Firebase project (free at this volume, we toggle it).
4. **Approve the email wording** — one subject + short body per letter type and for the asset email (drafts already exist; confirm or tweak).
5. **Confirm SPF/DKIM are active** on the Hostinger mail (they usually are) — avoids spam folder.
6. **Rough volume** (letters/day, assets/day) — confirms Hostinger SMTP is enough vs. a transactional service.
   *(Employee/candidate emails already captured — no new data needed; blanks are skipped and flagged.)*

## 5. Duration (faster than rev 1 — letters drop Storage+queue+rules)
Clock starts when credentials + Secret Manager OK are in hand.

| Step | Time |
|---|---|
| Enable Secret Manager, store the Hostinger password as a secret | 0.5 hr |
| `sendLetterEmail` callable — nodemailer over Hostinger SMTP, per-kind subject/body, PDF attach, 1 retry, audit | 3 hr |
| Browser Send flow — make PDF → base64 → call → spinner → mark Sent/err, disable while sending | 2 hr |
| Asset-assigned Firestore trigger — detect new assignment, de-dupe stamp, skip-if-no-email, audit | 2.5 hr |
| Config (from/reply-to, SMTP host/port) + minimal rules check | 0.5 hr |
| Tests — unit (payload/recipient builder, skip-if-no-email), emulator (callable sends via a fake SMTP; trigger fires once per assignment, not on edits), **one real send to a live inbox** | 2.5 hr |
| Deploy (hosting + the one function) + verify a real email lands, SPF/DKIM check | 0.5 hr |

**Build total: ~11.5 hours ≈ 1.5–2 working days**, over **2–3 calendar days** including one wording round and a live-inbox check.

**Critical path = the client credentials, not the build.** Once the Hostinger details arrive and Secret Manager is on, the automation itself is ~2 days. One pipeline, so appointment/increment/relieving letters all get the same auto-send for free.
