# Pre-offer document verification ("BGV"): build spec, taken from YUVA HRMS code

> **For the Claude Code that reads this:** this is a build specification. Part A describes exactly how YUVA HRMS does it today, with real file paths, functions and code excerpts from its repository (commit `42326790`, 14 Dec 2026). Part B turns that into a step-by-step build for **your** app (React + Vite, Firebase: Firestore, Storage, Cloud Functions, Auth), including the extra rules your app needs (6 months of payslips, employer entries, a gate before the offer letter).
>
> Labels used throughout:
> - **[YUVA]**: what the YUVA code really does. Copy the logic.
> - **[NOT IN YUVA]**: YUVA has no such feature. Part B gives a recommended design. Confirm it with your product owner before building.
> - **[RECOMMENDED]**: a design choice for the Firebase build, not taken from YUVA.

---

# PART A: How YUVA HRMS does it (from the real code)

## A1. The big picture

YUVA has **no separate "BGV" module.** Document verification is the middle part of **Onboarding**:

```
HR creates the new hire ─▶ invite email (Employee ID + temporary password)
      ─▶ new hire signs in, sets own password
      ─▶ fills details + uploads documents (each document = "pending")
      ─▶ SUBMIT (blocked until every mandatory item is present)
      ─▶ HR reviews each document: Verified / Rejected (+ reason)
            └─ HR can "Send back" the whole onboarding with a note ─▶ candidate fixes ─▶ submits again
      ─▶ OFFER LETTER RELEASE (server refuses until every mandatory document is VERIFIED)
      ─▶ candidate uploads the signed copy ─▶ HR approves ─▶ ACTIVATE (more checks) ─▶ employee
```

Stack (for context only; you will rebuild this on Firebase):

| Layer | YUVA |
|---|---|
| Front end | React 19, Vite, TypeScript, TanStack Query, React Router, React Hook Form + Zod |
| Back end | FastAPI (Python 3.13), SQLAlchemy 2, Pydantic v2 |
| Database | PostgreSQL 16, Alembic migrations |
| Files | Server disk (random names, outside the web root) **or** SharePoint via Microsoft Graph |
| Jobs | Built-in scheduler, `python -m app.jobs` |

Key files:

| Purpose | Path |
|---|---|
| All onboarding/verification logic | `backend/app/services/onboarding.py` (1,187 lines) |
| HTTP endpoints | `backend/app/api/v1/onboarding.py` |
| Request/response shapes | `backend/app/schemas/onboarding.py` |
| Upload, file checks, download, delete | `backend/app/services/employees.py` (`upload_document`, `_sniff`, `remove_document`, `download_document`, `relation`, `get_visible`) |
| Storage (disk or SharePoint) | `backend/app/core/storage.py`, `backend/app/core/sharepoint.py` |
| Auth guards | `backend/app/core/deps.py` (`current_user_onboarding`, `current_user`, `require`) |
| Permissions list | `backend/app/core/permissions.py` (`onboarding.manage`) |
| Email templates | `backend/app/services/email.py` |
| Scheduled jobs | `backend/app/jobs.py` |
| Document list migration | `backend/alembic/versions/0020_fresher_experience_and_documents.py` |
| Cancel and retention migrations | `0018_onboarding_cancel.py`, `0021_cancelled_doc_retention.py` |
| Candidate page | `frontend/src/features/onboarding/NewHirePage.tsx` |
| HR list and review page | `frontend/src/features/onboarding/HrOnboarding.tsx` (`OnboardingListPage`, `OnboardingReviewPage`) |
| Offer letter editor | `frontend/src/features/onboarding/OfferLetterEditor.tsx` |
| Front-end API calls | `frontend/src/api/onboarding.ts` |
| Routes and guards | `frontend/src/App.tsx` |

---

## A2. Statuses and transitions [YUVA]

### A2.1 Case status: `employees.onboarding_status`

From the docstring at the top of `services/onboarding.py`:

```
invited          created by HR; temporary password emailed; hasn't signed in yet
in_progress      set their own password; filling in details
submitted        sent for review; read-only for the candidate
offer_released   HR verified everything and emailed the offer letter; read-only
offer_signed     candidate uploaded the signed offer letter; HR approves it to finish
returned         HR sent it back with a note; editable again
active           HR verified everything; full access
cancelled        HR cancelled (candidate withdrew / not joining)   (added in migration 0018)
```

Groups used in the code:

```python
EDITABLE   = {OnboardingStatus.in_progress, OnboardingStatus.returned}
UNFINISHED = {OnboardingStatus.invited, OnboardingStatus.in_progress, OnboardingStatus.returned}
```

### A2.2 Allowed transitions (each one enforced by a service function)

| From | To | Who | Function | Server guard |
|---|---|---|---|---|
| (none) | `invited` | HR | `employees.create_employee` | joining date ≥ today + 3 days (`require_three_day_notice`) |
| `invited` | `in_progress` | Candidate | first password change (users service) | none |
| `in_progress` / `returned` | `submitted` | Candidate | `submit` | `_require_editable` + no `submit_blockers` |
| `submitted` | `returned` | HR | `return_for_changes` | status must be `submitted`; HR can't act on themselves |
| `submitted` | `offer_released` | HR | `release_offer` | no `release_blockers` (**this is the gate**) |
| `offer_released` | `offer_signed` | Candidate | `upload_signed_offer` | status must be `offer_released` |
| `offer_signed` | `offer_released` | HR | `return_signed_offer` | status must be `offer_signed` |
| `offer_signed` | `active` | HR | `activate` | no `activate_blockers` |
| `offer_released` / `offer_signed` | `submitted` | HR (date change) | `void_offer_if_any` via `change_joining_date` | new hire only; new date ≥ today + 3 |
| any except `active` / `cancelled` | `cancelled` | HR | `cancel_onboarding` | new hire only |

### A2.3 Document status: `employee_documents.review_status`

`pending` → `verified` or `rejected` (HR, `review_document`). HR can change a decision later: the function sets whatever status is posted.

### A2.4 How each document *type* gets a status: `requirements()`

A candidate can upload several files for one type (for example several payslip files). The type's status is worked out from all its live files, best first:

```python
# backend/app/services/onboarding.py :: requirements()
for t in active document types, ordered by position:
    if t.experienced_only and emp.is_fresher:
        continue                                  # freshers never see experience documents
    effective_mandatory = t.is_mandatory or (t.mandatory_when_address_differs and emp.address_differs_from_aadhaar)
    states = {d.review_status for d in files_of_this_type if d.deleted_at is None}
    if   ReviewStatus.verified in states: status = "verified"
    elif ReviewStatus.pending  in states: status = "pending"
    elif ReviewStatus.rejected in states: status = "rejected"
    else:                                 status = "missing"
```

> Note for your build: in YUVA, **one verified file is enough to mark the type verified**. For "6 months of payslips" this is too loose. Part B changes it.

---

## A3. Creating the case and the invite [YUVA]

- Trigger: **manual.** HR fills "Add employee" (`create_employee` in `services/employees.py`). There is no automatic start.
- Inputs include `is_fresher`, `experience_years`, `experience_months` (cleared when fresher), roles, joining date, department, designation and an optional reporting manager (must hold the `manager` role).
- `skip_onboarding=true` ("Already works here") makes the person `active` straight away, with no documents. A **rehire cannot skip**.
- A login (`users` row) is created with a **temporary password valid 72 hours** and `must_change_password=true`. The invite email has the Employee ID and the temporary password.

**How the candidate is limited (`core/deps.py`):**

```python
def current_user_onboarding(...):          # used ONLY by /onboarding/me* endpoints
    user = _load_user(token, db)           # valid JWT, active user, token_version matches
    if user.must_change_password:
        raise forbidden("password_change_required", ...)
    return user

def current_user(user = Depends(current_user_onboarding)):   # used by EVERY other endpoint
    if user.employee.onboarding_status != OnboardingStatus.active:
        raise forbidden("onboarding_incomplete", "Finish your onboarding first.")
    return user
```

So until `active`, the candidate can reach **only** their own onboarding endpoints. The front end mirrors this in `App.tsx` (a non-active user is redirected to `/onboarding`), but the **server** is the real guard.

Other security around the login (YUVA): Argon2 hashes, lockout for 15 minutes after 5 failures, rate limits per IP, a 15-minute JWT, a 7-day refresh cookie, and `token_version` bumped on cancel so sessions die at once.

---

## A4. The document list (configurable) [YUVA]

Table `document_types`: `name`, `description`, `category`, `is_mandatory`, `experienced_only`, `mandatory_when_address_differs`, `is_active`, `position`. HR manages it through `POST /document-types` and `PATCH /document-types/{id}`. Names must be unique (case-insensitive), and every change is audited.

Seeded list (migration `0020` and `seed.py`), as `(name, category, mandatory, experienced_only, mandatory_when_address_differs)`:

```
Passport-size photograph                          photo          T F F
Aadhaar card                                      id_proof       T F F
PAN card                                          id_proof       T F F
Address proof (only if different from Aadhaar)   address_proof  F F T
10th marks sheet                                  education      T F F
12th / Diploma marks sheet                        education      T F F
Graduation degree and marks sheets                education      T F F
Post-graduation degree and marks sheets           education      F F F
Previous company offer / appointment letter       experience     T T F
Previous company relieving and experience letter  experience     T T F
Last 3 months' payslips                           experience     T T F
Bank proof (cancelled cheque or passbook)         other          T F F
UAN number                                        other          F F F
Passport                                          id_proof       F F F
```

Rules:
- `experienced_only` types are **hidden** for freshers (not just optional).
- Address proof becomes mandatory only when the candidate ticks `address_differs_from_aadhaar`.
- There is no per-job-role list. **[NOT IN YUVA]**

---

## A5. Upload handling [YUVA]

### A5.1 Endpoint and size check
`POST /onboarding/me/documents` (multipart: `file`, `document_type_id`) → `api/v1/onboarding.py :: upload_my_document`:

```python
async def _read_upload(file: UploadFile) -> bytes:
    limit = get_settings().max_upload_mb * 1024 * 1024          # max_upload_mb = 10
    data = await file.read(limit + 1)                           # read 1 byte over to detect "too big"
    if len(data) > limit:
        raise bad_request("file_too_large", ...)
    return data
```

### A5.2 Service: `onboarding.upload_self`
```python
def upload_self(db, emp, *, data, filename, type_id, actor, meta):
    _require_editable(emp)            # only in_progress / returned; "submitted" gives a clear message
    t = db.get(DocumentType, type_id)
    if t is None or not t.is_active:
        raise bad_request("invalid_choice", "Choose a document type from the list.")
    emp_service.upload_document(db, emp, data=data, filename=filename, category=t.category, title=t.name,
                                actor=actor, meta=meta, document_type_id=t.id,
                                review_status=ReviewStatus.pending)      # every candidate upload starts pending
```

### A5.3 Shared upload: `employees.upload_document`
```python
_SIGNATURES = (
    (b"%PDF-",             "application/pdf", ".pdf"),
    (b"\x89PNG\r\n\x1a\n", "image/png",       ".png"),
    (b"\xff\xd8\xff",      "image/jpeg",      ".jpg"),
)
def _sniff(data):                      # the TYPE comes from the file's first bytes, never from its name or the browser
    for sig, ctype, ext in _SIGNATURES:
        if data.startswith(sig): return ctype, ext
    return None

def _safe_filename(name):
    base = PurePath(name or "document").name
    base = re.sub(r"[^\w.\- ()]+", "_", base).strip(" .") or "document"
    return base[:200]

def upload_document(db, emp, *, data, filename, category, title, actor, meta, document_type_id=None, review_status=None):
    if len(data) == 0:           raise bad_request("empty_file", ...)
    if len(data) > limit:        raise bad_request("file_too_large", ...)
    sniffed = _sniff(data)
    if sniffed is None:          raise bad_request("unsupported_file", "Upload a PDF, JPG or PNG.")
    ctype, ext = sniffed
    clean_name  = _safe_filename(filename)
    clean_title = " ".join((title or "").split())[:150] or PurePath(clean_name).stem[:150]
    try:
        key = storage.save_employee_document(
            data, local_prefix=f"employees/{emp.id}", extension=ext, folder=emp.employee_code,
            filename=f"{clean_title} - {emp.employee_code} - {today.isoformat()}{ext}", content_type=ctype)
    except storage.StorageUnavailable:
        raise storage_unavailable(saving=True)      # HTTP 503, nothing saved
    doc = EmployeeDocument(employee_id=emp.id, category=category, title=clean_title, original_filename=clean_name,
                           content_type=ctype, size_bytes=len(data), storage_key=key, uploaded_by_id=actor.id,
                           document_type_id=document_type_id, review_status=review_status)
    db.add(doc); db.flush()
    audit.record(db, "employee.document.uploaded", ...)
    db.commit()
```

- No compression and no virus scan. **[NOT IN YUVA]**
- No image resizing. The bytes are stored as received.

### A5.4 Storage: `core/storage.py`
- **Disk mode (default):** key = `employees/<employee uuid>/<random uuid hex><ext>`. The original filename exists only in the database. A path-traversal check is built in (`_path()` refuses any key that resolves outside the root). Files are **never served directly**.
- **SharePoint mode** (`SHAREPOINT_ENABLED=true`): the path is `Employee-Docs/<Employee ID>/<title> - <Employee ID> - <yyyy-mm-dd>.<ext>`. If the name is taken, the file gets " (2)", " (3)", up to 20 tries. The key is stored as `sharepoint:<path>`. If SharePoint is unreachable, the upload fails with a 503 and **nothing is saved**.
- `storage.delete()` never deletes SharePoint files.

### A5.5 Candidate removing an upload: `remove_self`
Allowed only while editable, only for **their own** upload, and **never** once it is verified. It is a soft delete (`deleted_at` set) and the file is kept.

---

## A6. Submitting [YUVA]

`POST /onboarding/me/submit` → `submit()`:

```python
def submit(db, emp, actor, meta):
    _require_editable(emp)
    v = view(db, emp, actor, "self")
    if v.submit_blockers:
        raise AppError(400, "onboarding_incomplete", "Some details are still missing.", {"onboarding": " ".join(v.submit_blockers)})
    emp.onboarding_status = OnboardingStatus.submitted
    emp.onboarding_submitted_at = now
    audit.record(db, "onboarding.submitted", ...)
    notify every user holding "onboarding.manage" (in-app bell), link /hr/onboarding/<id>
```

`submit_blockers` come from `checklist()`. Each item lists exactly what is missing:

```python
personal   : date_of_birth
contact    : mobile
address    : address_line1, city, state, postal_code
emergency  : at least one emergency contact
bank       : bank account (encrypted), IFSC, bank name
documents  : every effective-mandatory type whose status is "missing" or "rejected"
```

Note: **pending counts as present** for submitting. A rejected mandatory document blocks re-submission until a new file is uploaded.

---

## A7. HR review [YUVA]

### A7.1 Endpoints (all require the `onboarding.manage` permission and an active HR account)
```
GET  /onboarding?status=&q=                      list (filters: invited, in_progress, submitted, offer_released,
                                                  offer_signed, returned, overdue, cancelled)
GET  /onboarding/summary                         counts per status
GET  /onboarding/{employee_id}                   full view (details, checklist, requirements, blockers)
POST /onboarding/{employee_id}/documents/{doc_id}/review   body {status: "verified"|"rejected", note?}
POST /onboarding/{employee_id}/return            body {note} (3–1000 chars): send the whole case back
```

### A7.2 Reviewing one document: `review_document`
```python
def review_document(db, emp, doc_id, status, note, actor, meta):
    if actor.employee_id == emp.id:
        raise forbidden("self_change_not_allowed", "You can't verify your own documents.")
    doc = db.get(EmployeeDocument, doc_id)
    if doc is None or doc.employee_id != emp.id or doc.deleted_at is not None or doc.review_status is None:
        raise not_found("Document not found.")
    if status == "rejected" and not note:
        raise bad_request("note_required", "Say what's wrong so they can fix it.")
    doc.review_status = ReviewStatus(status)
    doc.review_note   = note if status == "rejected" else None
    doc.reviewed_by_id, doc.reviewed_at = actor.id, now
    audit.record(db, f"onboarding.document.{status}", ..., details={"title": doc.title, "note": note})
```

Rejecting one document does **not** email the candidate by itself. HR then clicks **Send back** (`return_for_changes`). That sets the status to `returned`, saves `onboarding_note`, emails the `onboarding_returned` template with HR's note, and rings the candidate's bell. This makes the candidate's form editable again.

### A7.3 Viewing files
HR opens files inside the page, without downloading, through a permission-checked endpoint (`GET /employees/{id}/documents/{doc_id}/download`, `fetchFile` in `frontend/src/api/onboarding.ts`), shown from a blob. Every download is written to the audit log (`employee.document.downloaded`). Responses carry `Cache-Control: no-store` and `X-Content-Type-Options: nosniff`.

### A7.4 Not in YUVA
Reference emails to previous employers, referee forms, OCR, name matching, date-gap checks, salary checks, BGV vendor APIs (AuthBridge, IDfy etc.), and any score. **[NOT IN YUVA]**

---

## A8. THE GATE: offer letter blocked until verified [YUVA]

Enforced on the **server**, in `view()` → `release_blockers`, and re-checked inside `release_offer()`:

```python
# view(): what HR needs before releasing the offer letter
review_blockers = []
if emp.onboarding_status != OnboardingStatus.submitted:
    review_blockers.append("The employee hasn't submitted their onboarding yet.")
pending = count of documents with review_status == "pending"
if pending:
    review_blockers.append(f"Review {pending} uploaded document(s) first.")
for r in requirements:
    if r.type.is_mandatory and r.status != "verified" and r.status != "pending":
        review_blockers.append(f"{r.type.name} is required and hasn't been verified.")
# (pending files are already blocked by the line above, so in effect: every mandatory type must be VERIFIED
#  and nothing may be left pending)

if cancelled:          release_blockers = ["This onboarding has been cancelled."]
elif not new_hire:     release_blockers = ["Only new hires get an offer letter."]
else:
    release_blockers = list(review_blockers)
    if not _signatory_ready(db):     # Director name, designation and signature image saved in settings
        release_blockers.append("Add the Director's name, designation and signature in Onboarding settings ...")

# release_offer(): the real enforcement
def release_offer(db, emp, content, actor, meta):
    if actor.employee_id == emp.id: raise forbidden(...)
    v = view(db, emp, actor, "hr")
    if v.release_blockers:
        raise AppError(400, "cannot_release_offer", "The offer letter can't be released yet.",
                       {"onboarding": " ".join(v.release_blockers)})
    pdf = build PDF on letterhead      # stops if a {{marker}} can't be filled or storage is unreachable
    save PDF as a document (category offer_letter) -> emp.offer_letter_id
    emp.onboarding_status = offer_released; clear signed copy; clear note
    queue email "offer_released" with the PDF attached; bell notification; audit "onboarding.offer.released"
```

The same `view()` returns `can_release_offer` and `release_blockers` to the UI, so the button is disabled **and** the reasons are listed. But the server check runs on every call. There is no database-level rule: it is application logic.

**Override or skip: [NOT IN YUVA].** There is no bypass. HR's only options are verify, send back, change the joining date or cancel.

### After the offer (also server-enforced)
`activate_blockers` (new hire): status must be `offer_signed`, plus an active reporting manager with the Manager role, an effective yearly CTC on or before max(today, joining date), complete bank fields, and **finished new-joiner training**.

---

## A9. Change of joining date, cancel, retention [YUVA]

- `change_joining_date`: new hires only, not when `active` or `cancelled`; new date ≥ today + 3 and different from the current one. Recalculates probation, **voids the offer** (`void_offer_if_any` moves `offer_released`/`offer_signed` back to `submitted`), notifies the candidate and audits the before and after.
- `cancel_onboarding` (reason required, 3–1000 chars): new hires only, not when `active`. Clears the offer, sets `cancelled`, sets employment to `exited`, **switches off the login, bumps `token_version` and revokes refresh tokens**, and audits the reason.
- Retention job `process_cancelled_onboarding_retention` (hourly):
  - on day 5 after cancel, it emails every HR user (`onboarding_docs_purge_warning`) once and sets `onboarding_docs_warned_at`;
  - on day ≥ 7, **and** at least 2 days after the warning, it soft-deletes all documents, deletes the files from disk (not SharePoint), sets `onboarding_docs_purged_at` and audits `onboarding.documents.purged`;
  - rows are locked with `FOR UPDATE SKIP LOCKED`, so parallel runs are safe;
  - the employee row, Employee ID and audit history are kept, so the ID is never reused.
- Non-cancelled people's documents are **never deleted.** **[NOT IN YUVA]:** no retention limit, no consent record.

---

## A10. Notifications [YUVA] (`services/email.py`, `services/notifications.py`)

| Template / event | Trigger | To | Content (YUVA text, shortened) |
|---|---|---|---|
| `invite` | HR creates | Candidate | Employee ID + temporary password |
| invite reminder / new invite | HR button | Candidate | Reminder with no password, or a new password |
| `onboarding_reminder` | job: joining date + `reminder_offset_days` ≤ today, still unfinished, once only | Candidate | "Your joining date is X. Your onboarding isn't finished yet. Sign in … submit them for HR to review." |
| bell `onboarding_submitted` | candidate submits | All HR | "<name> submitted their onboarding for review" |
| `onboarding_returned` + bell | HR sends back | Candidate | "HR has reviewed your onboarding and needs a few changes. HR's note: … Sign in, make the changes and submit again." |
| `offer_released` (PDF attached) + bell | HR releases | Candidate | "HR has verified your details and documents. Your offer letter is attached …" |
| bell `offer_signed` | candidate uploads signed copy | All HR | "<name> uploaded their signed offer letter" |
| `offer_signed_returned` + bell | HR rejects signed copy | Candidate | "HR couldn't accept the signed offer letter … HR's note: …" |
| `onboarding_completed` + bell | activate | Candidate | Welcome |
| `onboarding_manager_new_joiner` | activate | Manager | Joiner name, ID, designation, department, date, experience |
| `onboarding_docs_purge_warning` | job, day 5 after cancel | All HR | Name, ID, cancel date, purge date, reason |
| bell `onboarding_joining_date_changed` | date change voids offer | Candidate | "Your joining date is now X. HR will send a revised offer letter." |

- Emails are queued in the transaction, logged to `email_logs` (the body is never stored), and delivered in the background with retries.
- Bell notifications never contain PAN, bank details or pay, and are kept 90 days.
- SLA: the HR list has an **overdue** filter (`UNFINISHED` and joining date < today). There is no per-step SLA timer and no repeated reminders. **[NOT IN YUVA]**

---

## A11. Permissions [YUVA]

- `onboarding.manage` ("Run onboarding and verify documents") is held by the HR Admin role. Every HR onboarding endpoint uses `Depends(require("onboarding.manage"))`.
- `relation(viewer, emp)` in `services/employees.py` returns `"hr"` if the viewer has `employees.read`, `"self"` for one's own record, and `"manager"` for a direct report. Documents are visible only to `hr` and `self` (`can_view_documents=rel in ("hr","self")`). **Managers never see documents.**
- **Nobody verifies themselves.** Review, return, release, activate, change date and cancel all refuse when `actor.employee_id == emp.id`.
- PAN and bank account are encrypted with Fernet (`core/crypto.py`), masked in responses, and every reveal is audited.
- Audit log (`audit_logs`): append-only `action`, `actor_user_id`, `entity_type`, `entity_id`, `ip`, `user_agent`, `details` (jsonb).

---

## A12. Lessons from building it [YUVA progress log]

1. Cancel and change-date at first worked on **current employees** (marking them exited). Fix: `is_new_hire()` guard (`onboarding_completed_at is None`).
2. The 3-day joining rule was bypassable through a later date change. Fix: `require_three_day_notice` on every change too.
3. Any unfinished training blocked activation. Fix: only `source == new_joiner` assignments count.
4. Documents could be deleted without the HR warning. Fix: purge only ≥ 2 days after `onboarding_docs_warned_at`.
5. HR had to download files to check them, which was slow and left copies on laptops. Fix: in-page viewer.
6. Rejecting a document and notifying the candidate are separate actions, and HR sometimes forgot to click "Send back". **Do better: see B5.**
7. The back end supported "Experienced only" / "Address differs" before the settings screen did. Build both together.
8. With SharePoint on, uploads stop when SharePoint is down, and SharePoint site members can open ID files directly.

---

# PART B: Build it in your app (Firebase)

Everything below is **[RECOMMENDED]**. It copies YUVA's logic (Part A) and adds your extra requirements. The golden rule from YUVA is: **every state change and every gate runs in a Cloud Function. The client never writes statuses.**

## B1. Where it plugs into your pipeline

```
Applied → Shortlisted → Interview → Selected ──▶ [HR clicks "Start BGV"] ──▶ BGV ──▶ BGV passed ──▶ Offer Letter
```

- Start BGV **manually** from a **Selected** candidate (YUVA is manual too). Recommended function: `bgvStart`.
- If `settings/app.requireBackgroundVerification == false`, the offer-letter function skips the BGV check. Read the setting **on the server**, inside the function.
- Statuses (`bgv.status` on the candidate):

```
not_started → docs_requested → in_progress → submitted → under_review
     under_review → returned (HR sends back) → in_progress → submitted ...
     under_review → passed        (all required items verified)     ← unlocks the offer letter
     under_review → failed        (HR decision, reason required)
     any open     → on_hold       (HR, reason required) → back to previous status
     any open     → cancelled     (candidate withdrew)
```

Map to YUVA: `docs_requested`≈`invited`, `in_progress`≈`in_progress`, `submitted`/`under_review`≈`submitted`, `returned`≈`returned`, `passed`≈ the moment YUVA's `release_blockers` becomes empty. `failed` and `on_hold` are **[NOT IN YUVA]**: add them only if HR wants them.

## B2. Firestore data model

```
settings/app
  requireBackgroundVerification: true
  bgv: { linkValidityHours: 72, reminderEveryDays: 2, maxReminders: 3, slaDays: 7,
         payslipMonthsRequired: 6, purgeAfterDaysForRejected: 30 }

bgvDocumentTypes/{typeId}                     // HR-configurable (like YUVA document_types)
  name, description, category: "id"|"education"|"experience"|"payslip"|"other"
  isMandatory: bool
  experiencedOnly: bool                       // hidden for freshers (YUVA rule)
  mandatoryWhenAddressDiffers: bool
  perEmployer: bool                           // NEW: required once per previous employer
  isPayslip: bool                             // NEW: month-tagged, count rule applies
  roleIds: string[] | null                    // NEW (optional): limit to job roles; null = all
  isActive, position, createdAt, updatedAt

candidates/{candidateId}                      // your existing record
  ...pipeline fields...
  bgv: {
    status, isFresher, addressDiffersFromId,
    startedAt, startedBy, submittedAt, decidedAt, decidedBy,
    returnNote, failReason, holdReason, previousStatus,
    passedAt, overriddenBy?, overrideReason?,
    lastReminderAt, reminderCount, dueAt,
    consent: { accepted: true, textVersion: "v1", at, ip, userAgent }
  }

candidates/{candidateId}/bgvDocuments/{docId}
  typeId, typeName, employerId?: string, month?: "2026-07"   // payslip month (YYYY-MM)
  storagePath, originalName, contentType, sizeBytes, sha256,
  uploadedAt, uploadedBy,
  reviewStatus: "pending"|"verified"|"rejected", reviewNote, reviewedBy, reviewedAt,
  deletedAt: null | timestamp, replacesDocId?: string        // versions: never overwrite

candidates/{candidateId}/bgvEmployers/{employerId}          // NEW (not in YUVA)
  company, designation, fromDate, toDate | null, isCurrent: bool,
  lastCtcAnnual, reasonForLeaving,
  hrContact: { name, email, phone }, managerContact: { name, email, phone },
  doNotContactYet: bool, companyClosed: bool,
  reference: { status: "not_sent"|"sent"|"responded"|"skipped", sentAt, respondedAt,
               tokenHash?, response?: {...}, skippedReason? }

candidates/{candidateId}/bgvAudit/{autoId}                  // append-only, written by functions only
  action, actorUid, at, ip, details
bgvAccessTokens/{tokenHash}                                 // only if you use a link instead of login
  candidateId, expiresAt, usedCount, revokedAt
```

Sample document entry:
```json
{ "typeId": "payslip", "typeName": "Payslips (last 6 months)", "employerId": "emp1", "month": "2026-08",
  "storagePath": "bgv/cand_8f2/payslip/2026-08_3b91c0.pdf", "originalName": "Aug payslip.pdf",
  "contentType": "application/pdf", "sizeBytes": 213004, "sha256": "…",
  "reviewStatus": "rejected", "reviewNote": "Name on payslip does not match", "deletedAt": null }
```

On joining, **link, don't copy**: the employee record stores `candidateId`, and BGV data stays under the candidate. YUVA avoids copying by using one record throughout.

## B3. Candidate access

Two options. Recommend **A**, because it matches YUVA and is safer.

**A. Firebase Auth login (YUVA-style).** `bgvStart` creates an Auth user for the candidate's email with a custom claim `{ role: "candidate", candidateId }` and emails a **sign-in link** (`generateSignInWithEmailLink`), so there is no password to email. Every candidate function checks `context.auth.token.candidateId`.

**B. One-time token link.** Generate 32 random bytes, store only `sha256(token)` in `bgvAccessTokens` with `expiresAt = now + 72h`, and email `https://app/bgv/<token>`. A callable function `bgvExchangeToken` swaps it for a **custom Auth token** with the same claims. Resending revokes old tokens.

Either way, the candidate can reach only `/bgv` and their own data (YUVA's `current_user_onboarding` idea).

## B4. Required-documents logic (port of YUVA `requirements()` + your rules)

```ts
// functions/src/bgv/requirements.ts
export function computeRequirements(c: Candidate, types: DocType[], docs: BgvDoc[], employers: Employer[], s: Settings) {
  const live = docs.filter(d => !d.deletedAt);
  const out: Requirement[] = [];
  for (const t of types.filter(t => t.isActive).sort(byPosition)) {
    if (t.experiencedOnly && c.bgv.isFresher) continue;                          // YUVA rule
    if (t.roleIds && !t.roleIds.includes(c.jobRoleId)) continue;                 // optional, per role
    const mandatory = t.isMandatory || (t.mandatoryWhenAddressDiffers && c.bgv.addressDiffersFromId);
    if (t.perEmployer) {
      for (const e of employers.filter(e => !e.companyClosed || t.category !== "experience")) {
        out.push(rollUp(t, mandatory, live.filter(d => d.typeId === t.id && d.employerId === e.id), e.id));
      }
    } else if (t.isPayslip) {
      out.push(payslipRequirement(t, mandatory, live.filter(d => d.typeId === t.id), s.payslipMonthsRequired, employers));
    } else {
      out.push(rollUp(t, mandatory, live.filter(d => d.typeId === t.id)));
    }
  }
  return out;
}

function rollUp(t, mandatory, files, employerId?) {        // YUVA order: verified > pending > rejected > missing
  const st = new Set(files.map(f => f.reviewStatus));
  const status = st.has("verified") ? "verified" : st.has("pending") ? "pending" : st.has("rejected") ? "rejected" : "missing";
  return { typeId: t.id, name: t.name, mandatory, status, employerId, files };
}
```

### "Last 6 months' payslips" (NEW; YUVA has only "last 3", not checked by month)

```ts
function payslipRequirement(t, mandatory, files, monthsRequired, employers) {
  // The months needed: the N calendar months before the current employer's end (or before today if still working there).
  const latest = mostRecentEmployer(employers);                     // isCurrent, else the latest toDate
  const anchor = latest?.isCurrent || !latest?.toDate ? startOfMonth(today()) : startOfMonth(latest.toDate);
  const needed = Array.from({ length: monthsRequired }, (_, i) => yyyymm(addMonths(anchor, -(i + 1))));
  const perMonth = needed.map(m => {
    const fs = files.filter(f => f.month === m);
    return { month: m, ...rollUp(t, true, fs) };
  });
  const status = perMonth.every(p => p.status === "verified") ? "verified"
               : perMonth.some(p => p.status === "missing" || p.status === "rejected") ? (perMonth.every(p => p.status === "missing") ? "missing" : "rejected")
               : "pending";
  return { typeId: t.id, name: t.name, mandatory, status, months: perMonth };
}
```

Rules:
- **One file per month**, tagged with `month` (YYYY-MM) by the candidate when uploading. A combined PDF is allowed: the candidate tags it with several months (store it once, with `months: string[]`), and HR verifies it per month.
- A month is covered only when its file is **verified** by HR. The month tag is checked by a human, not by OCR.
- **Substitute:** if a month's payslip is missing, allow a type "Bank statement showing salary credit" tagged to the same month. HR's verification counts it for that month. Make this a setting, because it's a business decision.

### Employer entries (NEW)
The candidate adds 1..n employers: company, designation, from/to (YYYY-MM), "currently working here", last CTC, reason for leaving, HR contact, manager contact, "don't contact yet" and "company closed". Validation in the function:
- `fromDate <= toDate`;
- at most **one** `isCurrent` employer;
- no overlapping dates, unless HR accepts them.

Types with `perEmployer=true` (offer letter, relieving letter) are required **for each employer**. Exceptions:
- `isCurrent`: the relieving letter is not required yet (the candidate is still employed). Instead, require a resignation acceptance or proof of current employment, if HR wants it.
- `companyClosed`: HR may mark the requirement "waived" with a reason (audited).

## B5. Cloud Functions (all callable functions, region asia-south1)

| Function | Caller | Does |
|---|---|---|
| `bgvStart({candidateId, isFresher})` | HR | candidate must be `Selected` and `bgv.status ∈ {not_started, cancelled}`; set `docs_requested`, `dueAt = now + slaDays`; create access; email the invite; audit |
| `bgvSaveProfile({...})` | Candidate | only when `in_progress`/`returned`; employers, address flag, consent |
| `bgvGetUploadSlot({typeId, employerId?, months?, fileName, size})` | Candidate | checks editable, type allowed, size ≤ 10 MB; returns the storage path `bgv/{cid}/{typeId}/{yyyymm or employerId}_{uuid}.{ext}` |
| `onBgvFileFinalized` (Storage trigger) | system | **sniffs magic bytes** (YUVA `_sniff`: `%PDF-`, PNG, JPEG), deletes and marks failed if wrong, computes sha256, writes the `bgvDocuments` entry `reviewStatus:"pending"` |
| `bgvRemoveDoc({docId})` | Candidate | own upload, editable, **not verified** → set `deletedAt` (YUVA `remove_self`) |
| `bgvSubmit()` | Candidate | must be editable; consent present; **no submit blockers** (all mandatory items not `missing`/`rejected`); set `submitted`; notify HR |
| `bgvReviewDoc({candidateId, docId, status, note})` | HR | not self; `note` required when rejecting; set the review fields; audit |
| `bgvReturn({candidateId, note})` | HR | from `submitted`/`under_review` → `returned`; **email lists every rejected document with its note** (fixes YUVA lesson 6) |
| `bgvDecide({candidateId, result: "passed"|"failed", reason?})` | HR | `passed` only when `computeRequirements` shows **every mandatory item verified and nothing pending** (YUVA `release_blockers`); `failed` needs a reason |
| `bgvHold / bgvResume / bgvCancel` | HR | reasons required; cancel disables the candidate's Auth user and revokes refresh tokens (YUVA `cancel_onboarding`) |
| `bgvSendReference({candidateId, employerId})` | HR | refused if `doNotContactYet`; emails the referee a one-time form link |
| `bgvReferenceSubmit({token, answers})` | Public (token) | stores the response once; the token expires in 7 days |
| `offerLetterRelease({candidateId, ...})` | HR | **THE GATE**, below |
| `bgvScheduler` (scheduled, hourly) | system | reminders, overdue flags, purge |

### The gate (copy this pattern)
```ts
// functions/src/offer/release.ts
export const offerLetterRelease = onCall(async (req) => {
  const uid = requireRole(req, ["hr_admin", "super_admin"]);
  const { candidateId } = req.data;
  return db.runTransaction(async (tx) => {
    const cRef = db.doc(`candidates/${candidateId}`);
    const c = (await tx.get(cRef)).data() as Candidate;
    if (!c) throw new HttpsError("not-found", "Candidate not found.");
    if (c.hrUid === uid) throw new HttpsError("permission-denied", "You can't act on your own record.");
    const settings = (await tx.get(db.doc("settings/app"))).data()!;
    const blockers: string[] = [];
    if (c.stage !== "Selected") blockers.push("Candidate is not in Selected.");
    if (settings.requireBackgroundVerification) {
      if (c.bgv?.status !== "passed") blockers.push("Background verification hasn't passed.");
      // defence in depth: recompute, don't trust the stored status alone
      const reqs = computeRequirements(c, await getTypes(tx), await getDocs(tx, candidateId), await getEmployers(tx, candidateId), settings.bgv);
      for (const r of reqs) if (r.mandatory && r.status !== "verified") blockers.push(`${r.name} isn't verified.`);
    }
    if (blockers.length) throw new HttpsError("failed-precondition", "The offer letter can't be released yet.", { blockers });
    // ...build PDF, store, email, set offer fields, audit "offer.released"...
  });
});
```

Also add a **`getOfferBlockers`** read function that returns the same list, so the UI can disable the button and show the reasons, as YUVA's `view()` does.

### Override [NOT IN YUVA]: only if the business asks for it
`bgvOverride({candidateId, reason})`: Super Admin only, reason ≥ 20 characters. It sets `bgv.status="passed"`, `overriddenBy` and `overrideReason`, writes an audit entry and emails all HR admins. The gate then accepts `passed` without recomputing when `overriddenBy` is set.

## B6. Security rules

**Firestore:** the client can read, but only functions write statuses.
```
rules_version = '2';
service cloud.firestore {
  match /databases/{db}/documents {
    function isHR() { return request.auth != null && request.auth.token.role in ['hr_admin','super_admin']; }
    function isCandidate(cid) { return request.auth != null && request.auth.token.role == 'candidate'
                                      && request.auth.token.candidateId == cid; }

    match /settings/{id}            { allow read: if isHR(); allow write: if false; }
    match /bgvDocumentTypes/{id}    { allow read: if request.auth != null; allow write: if false; } // via function, audited
    match /candidates/{cid} {
      allow read: if isHR() || isCandidate(cid);
      allow write: if false;                                     // all changes go through functions
      match /bgvDocuments/{d}  { allow read: if isHR() || isCandidate(cid); allow write: if false; }
      match /bgvEmployers/{e}  { allow read: if isHR() || isCandidate(cid); allow write: if false; }
      match /bgvAudit/{a}      { allow read: if isHR();          allow write: if false; }
    }
    match /bgvAccessTokens/{t}      { allow read, write: if false; }
  }
}
```
Managers and interviewers get **no** access to BGV data (YUVA: managers never see documents). Your existing pipeline rules for other candidate fields must be checked so they don't open `bgv` to everyone. If they must, split BGV into a separate top-level collection `bgvCases/{candidateId}`.

**Storage:** the candidate uploads only to a path the function issued, and nobody downloads directly.
```
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /bgv/{cid}/{rest=**} {
      allow create: if request.auth != null && request.auth.token.role == 'candidate'
                    && request.auth.token.candidateId == cid
                    && request.resource.size <= 10 * 1024 * 1024
                    && request.resource.contentType.matches('application/pdf|image/jpeg|image/png');
      allow read, update, delete: if false;     // HR views through a short-lived signed URL from a function
    }
  }
}
```
The `contentType` check in the rules is only a first filter, because the client sets it. The **real** type check is the magic-byte sniff in `onBgvFileFinalized` (YUVA `_sniff`).

**Viewing:** `bgvGetViewUrl({docId})` (HR or the owner) returns a **5-minute V4 signed URL** with `responseDisposition: inline` and writes an audit entry, like YUVA's `employee.document.downloaded`.

**Sensitive IDs:** store only the last 4 digits of the Aadhaar and PAN numbers in Firestore if you capture numbers at all. The full image stays in Storage. YUVA encrypts PAN and bank account with Fernet, and **[NOT IN YUVA]** masks Aadhaar.

**Consent [NOT IN YUVA]:** a required checkbox before the first upload, with versioned text. Store `{accepted, textVersion, at, ip, userAgent}`, using `req.rawRequest.ip` in the function.

## B7. Front end

```
src/features/bgv/
  CandidateBgvPage.tsx        // /bgv: checklist with progress, employer list, upload per type/month, submit
  EmployerForm.tsx
  UploadSlot.tsx              // getUploadSlot → uploadBytesResumable → wait for the finalize trigger
  PayslipMonthGrid.tsx        // N months, each: missing / pending / verified / rejected (+ note)
  HrBgvList.tsx               // /hr/bgv: filters by status, overdue, pending count
  HrBgvReview.tsx             // /hr/bgv/:id: preview iframe/img, Verify / Reject (+reason), Send back, Decide
  BgvSettings.tsx             // document types (incl. experiencedOnly, perEmployer, isPayslip), SLA, reminders
  OfferGateBanner.tsx         // shows blockers from getOfferBlockers on the Offer Letter screen
```

UI rules copied from YUVA:
- Show **why** something is blocked (the blocker list), not just a grey button.
- The candidate form is read-only when not editable.
- A "Reject" reason is required, and a "Send back" note is 3–1000 characters.
- Use in-page preview, not downloads.
- Show a count of pending documents on each list row.

## B8. Scheduler (port of YUVA `jobs.py`, hourly)

1. **Reminders:** cases in `docs_requested`/`in_progress`/`returned` where `now - (lastReminderAt ?? startedAt) ≥ reminderEveryDays` and `reminderCount < maxReminders` → email the candidate and increment the count. (YUVA sends one reminder only.)
2. **Overdue:** `now > dueAt` and still open → set `overdue: true` and notify HR once.
3. **Purge:** cases `cancelled` or `failed` → warn HR on day `purgeAfterDays - 2`, then delete the Storage files and set `deletedAt` on the entries on day `purgeAfterDays`. Keep the case row and audit (YUVA: 7 days, cancelled only).
4. Make every job idempotent: use a transaction per case and re-check the state inside it (YUVA uses `FOR UPDATE SKIP LOCKED` for the same reason).

## B9. Sequence: Selected → offer released

```
HR ─ bgvStart ─▶ Fn: check Selected; status=docs_requested; Auth user + claims; email sign-in link; audit
Candidate ─ open link ─▶ signed in (role=candidate) ─▶ /bgv; status=in_progress
Candidate ─ consent + employers ─ bgvSaveProfile ─▶ Fn validates dates/one current employer
Candidate ─ per file: bgvGetUploadSlot ─▶ upload to Storage ─▶ onBgvFileFinalized sniffs, writes doc (pending)
Candidate ─ bgvSubmit ─▶ Fn: no submit blockers → submitted; notify HR
HR ─ open case ─▶ status=under_review; preview via signed URL (audited)
HR ─ bgvReviewDoc (verify/reject+reason) for each file/month
   ├─ any rejected ─ bgvReturn(note) ─▶ returned; email lists the rejected items ─▶ candidate re-uploads (new doc, old kept) ─▶ submit again
   └─ optional: bgvSendReference per employer (skipped if doNotContactYet)
HR ─ bgvDecide(passed) ─▶ Fn recomputes: all mandatory verified, none pending → passed; audit
HR ─ offerLetterRelease ─▶ Fn GATE: Selected + setting on → bgv.status==passed + recompute → build PDF, email, audit
```

## B10. Edge cases

| Case | Handling |
|---|---|
| Fresher | `isFresher=true` hides `experiencedOnly` types and the employer section (YUVA rule) |
| Current employer, don't contact | `doNotContactYet` blocks `bgvSendReference`; the relieving letter is not required for `isCurrent` |
| Missing payslips | allow a bank-statement substitute per month if the setting is on; otherwise HR returns the case |
| Employer closed | `companyClosed` lets HR waive that employer's documents with an audited reason |
| Suspected fake/edited file | HR rejects with a reason, or puts the case `on_hold`; keep the sha256 to spot the same file reused across candidates |
| Candidate withdraws | `bgvCancel`: disable login, revoke tokens, purge files after N days with a warning to HR (YUVA pattern) |
| Re-upload | always a **new** doc entry (`replacesDocId` → the old one); the old one stays visible to HR as history |
| HR is also the candidate | every HR function refuses when the actor is the subject (YUVA `self_change_not_allowed`) |

## B11. Tests to write (mirroring YUVA's `tests/test_onboarding.py` focus)

- Gate: release is refused when the setting is on and any mandatory item is pending, rejected or missing; allowed when all are verified; allowed when the setting is off.
- The client can't write `bgv.status` (rules unit test with the emulator).
- The candidate can't read another candidate's docs; a manager role can't read any.
- Upload: a renamed `.exe` → `.pdf` is rejected by the sniff; an 11 MB file is rejected; a 0-byte file is rejected.
- Payslips: 5 of 6 months verified → not passed; a combined PDF covering 6 months, verified → passed.
- Reject without a note → error. Self-review → error.
- A cancelled case blocks every candidate function; the purge runs only after the warning.
- Reminder job is idempotent: running it twice sends one email.

## B12. Minimum version to copy (build in this order)

1. `bgvDocumentTypes` + seed (YUVA's list with the payslip type set to 6 months, and `experiencedOnly`).
2. `candidates/{id}.bgv` + the `bgvDocuments` subcollection, with **all writes in functions** and the Firestore/Storage rules above.
3. `bgvStart` + candidate sign-in limited to `/bgv`.
4. Upload slot + the Storage trigger with the magic-byte sniff, 10 MB limit and pending status.
5. `bgvSubmit` with submit blockers.
6. HR review page: preview, Verify/Reject with a reason, Send back (email lists the rejected items).
7. `computeRequirements` + `bgvDecide(passed)`.
8. **The gate in `offerLetterRelease`** + `getOfferBlockers` for the UI.
9. Audit subcollection for every action.
10. Later: employer entries, per-month payslips, references, reminders/SLA, consent, purge, override.
