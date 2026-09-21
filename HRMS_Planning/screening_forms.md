# Pre-screening forms — index

The client runs two separate Google Forms, one per role family. Each has its own
file holding a verbatim capture (Part A) and the build spec derived from it
(Part B). Those two files are the source of truth; this page is only the index.

| Set id | Form | File |
|---|---|---|
| `admin_counselor` | Admission Counselor Job Enquiry Form | [form_admin_counselor.md](form_admin_counselor.md) — 30 questions, 7 sections |
| `trainer` | Trainer Pre-Screening Form — Ambrits Training Hub | [form_trainer.md](form_trainer.md) — 31 items, 6 sections |

Response sheets, kept for a possible one-off import of past applicants:
- admin/counselor — https://docs.google.com/spreadsheets/d/1ruRGGtSs5qSNmcZ0ZDkElYouFAqAkOD1I7Z4Iplph6Q
- trainer — https://docs.google.com/spreadsheets/d/1fDdWMfQLUqhlcz30jQviCohhLl5ITtpEXr8o-AD2dzM

## What both forms force on the design

- **Question sets are data, not code** (`hrms_screening_sets/{setId}`). The client
  edits these forms often, and the careers site is built by another developer —
  he renders whatever the set contains, so a new question needs no deploy on
  either side.
- **Types needed**: short, paragraph, choice, multi, scale 1–5, file, checkbox,
  plus an "Other:" free-text flag on choice and multi.
- **`required` is per question.** The trainer set has two genuinely optional
  questions; the counselor set has none.
- **Scale polarity is per question.** Trainer scales run 1 = worst; the counselor
  communication scale runs 1 = Excellent. A shared "4 and above is good" filter
  would rank the wrong people in one of the two sets.
- **Options are arrays, never split strings.** Real options contain "/" and ","
  inside them (`Fee collection / receipts`, `Yes, IELTS`,
  `Attended any TTT programs by IELTS/PTE/TOEFL`).
- **Answers are a map keyed by question id**, never by position, so inserting a
  question in the middle cannot change the meaning of older applications.
- **Uploads**: Google allows 100 MB, we cap at 10 MB. Applicant files are private
  to HR, and the careers page uploads under an anonymous Firebase session so an
  unauthenticated stranger cannot write into the bucket at will.
- **Consent is stored**, not just displayed: `declarationAccepted` with a
  timestamp.

## Open questions for the client

1. Trainers give only a WhatsApp number; counselors give mobile **and** WhatsApp.
   Should trainers be asked for a mobile number too?
2. Trainer `ownScore` ("Your IELTS/PTE/... score (if applicable)") is required,
   but a fresher has no score. Accept "N/A", or make it optional?
3. The counselor form shows the declaration as text; the trainer form makes it a
   required tick box. Make it a tick box on both?
4. The trainer form has a typo — "coverting" instead of "converting". Fix it on
   our form or keep his wording?
