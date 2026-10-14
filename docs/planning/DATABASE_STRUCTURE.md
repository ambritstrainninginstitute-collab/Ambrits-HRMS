# HRMS database structure (Firebase project `ambrits-attendance`)

All HRMS data lives in the same Firebase project as the attendance app, in
collections prefixed `hrms_`. Attendance collections are untouched.

## Hiring (careers forms → applications)

One application is split into 3 docs that share the **same document id**
(`applicationId`). Look up any one, and you can open the other two directly.

| Collection | One doc = | Key fields | Who can read |
|---|---|---|---|
| `hrms_job_postings/{formId}` | One application form / vacancy | `title`, `department`, `location`, `status` (draft / published / closed), `sections[]` (questions), `theme` (logo, colours, button names), `description`, `requirements[]` | Public: published only. HR: all |
| `hrms_screening_sets/{id}` | A reusable question template (`admin_counselor`, `trainer`) | `title`, `sections[]` | Public (read) |
| `hrms_candidates/{applicationId}` | The candidate card on the hiring board | `name`, `email`, `phone`, `position`, `jobId` → form, `status` (Applied → Screening → Shortlisted → Interview → Selected → Offer → Joined / Rejected), `source`, `documents[]` (ids of uploaded files), `submittedAt` | HR |
| `hrms_application_answers/{applicationId}` | Everything the candidate answered | `applicationId`, `jobId`, `responses[]` = `{ questionId, section, question, answer }`, `submittedAt` | HR |
| `hrms_application_files/{applicationId}` | Uploaded CV / photo list | `applicationId`, `jobId`, `files{ questionId: { question, name, path, type, size } }`, `submittedAt` | HR |
| `hrms_interviews/{id}` | A scheduled interview | `candidateId`, date/time, panel, feedback | HR |

`answer` is a string, number (1–5 scales), boolean (declaration) or a list (checkboxes).

## Files (Firebase Storage)

| Path | What | Access |
|---|---|---|
| `careers_uploads/{applicationId}/{questionId}-{fileName}` | CV, photo (PDF/DOCX/JPG/PNG, ≤10 MB) | Public upload only; HR reads/deletes |
| `form_assets/{timestamp}-{fileName}` | Form logo / banner images (≤5 MB) | Public read; HR uploads |

## After hiring

| Collection | One doc = |
|---|---|
| `hrms_employees/{id}` | An employee (created when a candidate is moved to Joined) |
| `hrms_onboarding/cand-{applicationId}` | Onboarding checklist for that hire |
| `hrms_offboarding/{id}` | Exit process |

## Other HRMS collections

`hrms_leaves`, `hrms_payroll`, `hrms_helpdesk`, `hrms_shifts`, `hrms_shift_swaps`,
`hrms_departments`, `hrms_teams`, `hrms_designations`, `hrms_documents`,
`hrms_letters`, `hrms_expenses`, `hrms_assets`, `hrms_settings`,
`hrms_performance_goals`, `hrms_performance_feedback`, `hrms_appraisals`,
`hrms_audit_log`.

## Example: read one full application (Admin SDK)

```js
const id = 'mbycxdNxxjrlct0VVjOA';
const [card, answers, files] = await Promise.all(
  ['hrms_candidates', 'hrms_application_answers', 'hrms_application_files']
    .map((c) => db.collection(c).doc(id).get()));
```

Security rules: `firestore.rules` (search `hrms_candidates`) and `storage.rules`.
