# Application forms: plan (v2, reviewed)

## Requirements (confirmed by the user, 2026-09-21)
| # | Requirement |
|---|---|
| R1 | HR creates a **form** in HRMS: the role name, details and questions (fields, types, options, required). |
| R2 | The form has a **link**. HR pastes it on the Apply button of the job HR creates on the client website. HRMS never publishes vacancies. |
| R3 | **Open / Closed** switch in HRMS. A closed form's link says "applications closed". |
| R4 | The applicant opens the link without logging in, fills the form, uploads files and submits. |
| R5 | The application lands in the HRMS **hiring section** with the role, the answers and the files. |
| R6 | Pipeline → hire → onboarding → offboarding. **Already built.** |
| R7 | **Duplicate** a form for another role, which gives a new link. |

## Have vs missing
| Have | Missing |
|---|---|
| `hrms_job_postings` doc with title, details and a `draft`/`published`/`closed` status, plus the New / Edit / Publish / Close screen | A question editor. A form's questions are a reference to one of 2 fixed templates. |
| Public page `/apply/:jobId` and the Copy link / Copy embed buttons | The public page reads questions only from the template. |
| Rules: public read of published forms, public create of a validated application | Duplicate button |
| Hiring board shows answers grouped by section (from the template) | Hiring board for forms that have their own questions |
| 2 templates (`hrms_screening_sets`) | Preview of a draft; wording still says "vacancy" |

## Design decision
- **Each form owns its questions:** `sections`, `intro` and `declaration` are stored on the `hrms_job_postings` doc itself.
- **Templates only seed a new form.** Shared templates would let an edit for one role silently change every other role's form.
- **Old forms carry on:** a form that has no `sections` yet still reads its template. Opening it in the editor copies the template's questions into the form.
- **Rules change:** none. `position == title` and `screeningSet == form.screeningSet` still hold. A new blank form stores `screeningSet: ''`.

## Phases
1. **`formRules.js` + unit test**
   - `newQuestion(type)` with an id that is unique and never reused.
   - Locked contact fields: `fullName`, `email`, and `mobile` or `whatsapp`.
   - `validateForm`: requires a title and one question; every question needs a label; choice and multi need at least 2 options; at most 60 questions and 5 files; the locked fields must be present.
2. **`FormEditor.jsx`**
   - Sections: add, rename, move up/down.
   - Questions: label, type, required, options (one per line), allow Other, scale labels, move up/down.
   - Delete a question when the form has no applications; hide it once it does. Locked fields cannot be deleted or hidden.
3. **Recruitment screen**
   - Rename to "Application Forms"; Publish/Close become **Open / Close**.
   - The editor goes inside the existing modal. A new form starts from Blank, Trainer or Counselor.
   - Add **Duplicate** and **Preview** buttons.
   - The hiring board reads each form's own questions, and answers to hidden questions show "(retired)".
4. **Public page**
   - Reads the form's own questions and skips hidden ones.
   - `?preview=1` lets HR view a draft; submit is disabled there.
   - Static imports (tidy-up).
5. **Tests**
   - New `forms.cjs` suite covering the whole flow:
     1. Build a form in the UI and save it.
     2. Open the form.
     3. Apply as a signed-out applicant (real keystrokes).
     4. The application shows in the hiring board.
     5. Duplicate the form.
     6. Close the form and see "closed".
   - It replaces `apply-embed.cjs`.
   - Unit test for `formRules`.
   - Regression: careers-ats, job-postings, rules.
6. **Build, commit, notes.**

## Review: mistakes found in v1 and fixed here
1. **The "save bug" was a false alarm in the test.** The trainer form's intro says "Thank you for your interest…", so the check for "Thank you" passed on the intro text. The required questions were never filled, so validation blocked the submit. Fix: the new test asserts the real thank-you line and types every answer with real keystrokes. Playwright's `fill()` does not update React-controlled inputs.
2. **v1 edited shared templates in place.** That leaks edits across roles. Each form now owns its copy.
3. **The trainer form has `whatsapp`, not `mobile`.** A locked `mobile` would break it. The phone rule is now "mobile or whatsapp".
4. **HR could not preview a draft.** Added `?preview=1` for signed-in HR; rules already let admins read drafts.
5. **v1 had a live-preview pane.** Dropped: the Preview button opens the real page. That is less code and shows exactly what applicants see.

## Not doing (say if needed)
Drag-and-drop, conditional questions, a separate form-template library screen, App Check. Subagents are not used: each one re-reads the context, which costs more tokens than it saves on this size of change.
