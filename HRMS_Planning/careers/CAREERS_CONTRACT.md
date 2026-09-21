# Careers page ↔ HRMS — integration contract

For: the developer building the careers page on the client's website.
Working example: `sample.html` in this folder. Open it with `?emulator=1`
against a local emulator, or paste the real web config and open it as-is.

You need the **Firebase JS SDK v10** and the web config we send you. No login,
no server, no API key of your own. The database rules enforce everything
below: a request that breaks them is refused.

## 1. List open vacancies

```js
query(collection(db, 'hrms_job_postings'), where('status', '==', 'published'))
```

The `where` is **required**. Without it the read is refused, because drafts
and closed roles are private.

Fields per vacancy: `title`, `department`, `location`, `employmentType`,
`openings`, `experience`, `salaryBand`, `description`, and the lists
`responsibilities[]`, `requirements[]` and `benefits[]`. Also `screeningSet`
and `publishedAt`.

## 2. Vacancy page and apply link

HR shares links in the form `<your careers URL>?job=<vacancyId>`. Read that
id and load `doc(db, 'hrms_job_postings', id)`. If the read fails or the
document is missing, show "vacancy closed".

**Send us your careers page URL.** HR's "Copy apply link" button builds links
from it.

## 3. The application form

Load `doc(db, 'hrms_screening_sets', vacancy.screeningSet)`. It contains
`title`, `intro[]` and `declaration`. It also contains `sections[]`, and each
section has `questions[]`. Every question has `id`, `label`, `type` and
`required`. Render them in order.

| type | render as | answer value |
|---|---|---|
| `short` | text input | string |
| `paragraph` | textarea | string |
| `choice` | radio buttons from `options[]` | string (the chosen option) |
| `multi` | checkboxes from `options[]` | array of strings |
| `scale` | radios `min`..`max`, with `lowLabel` / `highLabel` at the ends | number |
| `file` | file picker | none (see §4) |
| `checkbox` | one tick box | `true` |

- `allowOther: true` means you also show an "Other" text box. Its text
  becomes the answer, or is added to the array for `multi`.
- Show the scale's `lowLabel` and `highLabel` exactly as given. **Polarity
  differs between the forms.** On the counselor communication scale,
  1 = Excellent.
- Some options contain `/` or `,`. Never split them.
- Never re-key answers by position. Always use the question `id`.

## 4. Submit

1. Create the document reference first:
   `const appRef = doc(collection(db, 'hrms_candidates'))`.
2. Upload each file to `careers_uploads/<appRef.id>/<questionId>-<fileName>`.
   The limits are **10 MB** and **PDF, DOCX, JPG or PNG** only. Uploads are
   create-only: you cannot read, replace or delete them afterwards.
3. `setDoc(appRef, {...})` with **exactly** these fields:

| field | value |
|---|---|
| `name` | string, 1–100 characters (from the `fullName` answer) |
| `email` | string, ≤ 200 characters |
| `phone` | string, ≤ 20 characters (from `mobile`, or else `whatsapp`) |
| `position` | the vacancy's `title`, unchanged |
| `jobId` | the vacancy id |
| `screeningSet` | the vacancy's `screeningSet`, unchanged |
| `answers` | map of `questionId → value`, at most 60 entries |
| `files` | map of `questionId → storage path`, at most 5 entries (optional) |
| `status` | `'Applied'` |
| `source` | `'Careers Site'` |
| `submittedAt` | `serverTimestamp()` |

The database refuses the write if any extra field is present, if the vacancy
is not published, or if `position` or `screeningSet` do not match the vacancy.

After a successful write, show a thank-you message. The applicant cannot view
or edit the application later, by design.

## 5. What happens next (our side)

The application appears straight away in HRMS under **Recruitment → Candidate
Pipeline**, in the Applied column. From there HR opens it and works through
Screening, Shortlisted, Interview, Selected, Offer and Joined, or rejects it.
Joined creates the employee record and starts the onboarding checklist.

## 6. Known limits

- Nothing rate-limits submissions yet. If spam appears, we will add Firebase
  App Check, and you will add one script tag.
- Do not cache the vacancy list longer than a few minutes, because HR closes
  roles.
