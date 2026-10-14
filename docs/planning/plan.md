# Plan — Letter email + personal email field, Candidate rating + Talent Pool

## Feature 1: Send letter to email, with a personal-email field

**Data**: new field `personalEmail` on `hrms_employees/{id}` doc, sibling to the existing
`email` (company/login) field. HR types/clears it on the employee profile.

**Files**:
- `web/src/modules/hrms/schemas/hrmsSchemas.js` — add optional `personalEmail` validation.
- `web/src/modules/hrms/components/employee/EmployeeProfile.jsx` — add field to
  state, save payload, and UI (new editable row next to company Email).
- `functions/package.json` + `functions/index.js` — new `nodemailer` dependency,
  `defineSecret('GMAIL_APP_PASSWORD')`, new `sendLetterEmail` onCall function.
  Sends an HTML-formatted email (no PDF attachment for v1 — a real PDF needs
  puppeteer, a much heavier dependency; revisit only if the client insists on
  a literal attached file after seeing the HTML version).
- `web/src/modules/hrms/components/letters/HRLetters.jsx` — "Send to Email"
  button next to Print (history row + view modal). Recipient resolves to
  `personalEmail` first, falls back to company `email`, blocks with a clear
  error if neither exists.

**Blocked on the user**: a Gmail account + App Password (needs 2FA enabled)
to actually send. Code ships ready; sending needs that secret set via
`firebase functions:secrets:set GMAIL_APP_PASSWORD` before deploy.

## Feature 2: Candidate rating + Talent Pool

**Data**: new fields `rating` (1-5), `ratingNote`, `ratedAt` directly on
`hrms_candidates/{id}` — no subcollection, no rules change (admin write rule
already covers new fields on that collection).

**Files**:
- `web/src/modules/hrms/services/HrmsFirestoreAdapter.js` — new
  `updateCandidateRating(id, rating, note)`, same pattern as `updateCandidateStage`.
- `web/src/modules/hrms/HrmsAdminPortal.jsx` — `handleCandidateRatingChange`,
  passed down as `onRatingChange`.
- `web/src/modules/hrms/components/recruitment/RecruitmentModule.jsx` —
  star-rating + note control in `ApplicationModal`; a "Pipeline / Talent Pool"
  tab switcher.
- `web/src/modules/hrms/components/recruitment/TalentPool.jsx` (new) —
  rejected candidates, sorted by rating desc, with rating/position filters,
  reusing `CandidateCard.jsx` if its markup fits.
- `web/tests/greybox/careers-ats.cjs` — one new assertion: rating persists.

Rejected candidates are already fetched and kept in the store today (no
existing filter drops them) — confirmed, no query change needed.

## Order
1. ✅ Candidate rating + Talent Pool — done, built, tested (256/256).
2. ✅ personalEmail field on employee profile — done, built, tested.
3. ✅ "Send to Email" — final version, fully client-side, no Cloud Function,
   no secret, no deploy needed. Two approaches were tried and rejected first:
   - Server-side send (Cloud Function + nodemailer + puppeteer PDF) — worked
     in principle but needs a Gmail App Password (2FA setup) and a Secret
     Manager API enablement the project didn't have; user asked to go back
     to manual send instead.
   - Gmail-compose-link only, no attachment — Gmail's compose URL cannot
     carry a file at all; a hard Google security restriction, not fixable
     from any website's code.

   **What actually ships**: clicking "Send to Email" (1) generates a real
   PDF of the letter client-side with `jsPDF` and triggers a download, and
   (2) opens Gmail compose in a new tab, pre-filled with the recipient
   (personal email → falls back to company email), a subject/intro that
   varies by letter type, and instructs HR to drag the just-downloaded PDF
   into the draft before hitting Send. Manual send, real PDF, zero backend.
4. Build hit one snag: jsPDF's optional SVG support pulls in `canvg`, which
   isn't installed and isn't needed (only plain text PDFs are generated) —
   fixed by marking `canvg` external in `vite.config.js`. Build clean,
   256/256 tests pass.
