# Hiring-form lead tracking: plan (not built)

Date: 2026-10-15. For: Ambrits HRMS. Status: **plan only, awaiting client answers (section 9).**

## 1. What the client asked

Track every person who interacts with the hiring form (`hrms.ambrits.com/apply/...`):
how many viewed, when, from where, who, which Meta ad brought them. Show it inside HRMS
as a small "Form leads" section. Possibly connect to the separate Ambrits lead-management app.

## 2. What is possible and what is not (read first)

| Wanted | Possible? | How / why not |
|---|---|---|
| How many viewed, when | **Yes** | Log one "view" event per visit |
| Which ad / campaign / source | **Yes** | UTM tags + Meta `fbclid` on the link (partly exists already) |
| Device, browser, page it came from | **Yes** | From the browser on page load |
| **City / region / country** | **Yes, approximate** | From the visitor's IP on the server. City-level only, often wrong on mobile data (shows the operator's hub city). Exact GPS location needs a permission popup, which kills conversions. Not recommended |
| **Name / phone of someone who only viewed** | **No** | A visitor is anonymous until they type their details. No website can know a viewer's name. Anyone who says otherwise is selling something illegal |
| Name of someone who started but did not submit | **Possible, with consent** | Save "partial lead" when they finish the phone field, with a visible notice. Legal risk under India's DPDP Act 2023 if done silently. Recommend **only with the notice** |
| Name / phone of everyone who submitted | **Already works** | Every submission is already a candidate in Recruitment |
| Leads from **Meta Lead Ads** (the form *inside* Facebook/Instagram) | **Yes, separate setup** | Needs a Meta app + webhook. See section 6 |

The honest headline for the client: **views are counted, not named. Names come from people who
type them.**

## 3. Today's state (checked in code, 2026-10-15)

- Public form: `hrms-web/src/modules/hrms/components/recruitment/ApplyPage.jsx`.
  Loads the form at **line 94** (`useEffect` → `findForm`), submits at **line 166** (`submit`).
- Source tagging already exists: `sourceTag()` in `applyChecks.js` **line 19** reads
  `src` / `utm_source` / `utm_campaign` and detects `fbclid` ("Meta ad (auto-detected)").
  It is read at `ApplyPage.jsx` **line 190**.
- But the candidate card stores a fixed `source: 'Careers Site'` (**line 204**). The detailed
  tag is not on the card, so HR cannot filter candidates by ad.
- **No view tracking at all.** No analytics, no Meta Pixel (checked: no `fbq`, `gtag`,
  `getAnalytics` anywhere in `hrms-web`).
- New-application alert already exists: `onApplicationSubmitted` in
  `functions-alerts/index.js` **line 64**.

## 4. Design

One new collection, **`hrms_form_events`**, one document per event:

```
{ type: 'view' | 'start' | 'partial' | 'submit',
  jobId, formTitle, linkName,            // which form
  visitId,                               // random id per browser tab (sessionStorage)
  at: serverTimestamp,
  source, campaign, adset, ad, fbclid,   // from the URL
  referrer, device, browser, lang,       // from the browser
  city, region, country,                 // added by the server from IP; IP itself NOT stored
  candidateId,                           // only on 'submit', links to the candidate card
  name, phone }                          // only on 'partial' (with consent) and 'submit'
```

Why one collection with a `type` field: the HRMS screen needs a funnel
(views → started → submitted) per form and per ad. One collection makes that one query.

Why `visitId`: links the view, the start and the submission of the same visit, so
"this candidate came from ad X after 2 visits" is answerable.

Why the server adds location: the browser cannot see its own IP. The server can, and it
must drop the IP after the lookup so no personal data is kept for anonymous visitors.

### Flow

```
Visitor opens /apply/trainer?utm_source=meta&utm_campaign=oct-trainers
   │
   ├─ page load ──► POST /api/form-event {type:'view', ...}  (Hosting rewrite → Cloud Function)
   │                  function: IP → city/region/country, drop IP, write hrms_form_events
   │
   ├─ first answer typed ──► {type:'start'}
   ├─ phone field complete, consent ticked ──► {type:'partial', name, phone}   (optional)
   └─ submit (existing code) ──► candidate card + {type:'submit', candidateId}
```

## 5. Changes, file by file

### 5.1 `hrms-web/src/modules/hrms/components/recruitment/applyChecks.js`
- **Line 19, `sourceTag()`**: keep it (other code uses it), and add `readUtm(search)` next to it,
  returning `{source, campaign, adset, ad, fbclid}`.
  **Why:** today only a joined text is kept. The leads screen needs each part separately to
  filter by campaign or ad.
- Add `visitId()`: random id kept in `sessionStorage`, wrapped in try/catch.
  **Why:** links events of one visit without cookies or login.

### 5.2 `hrms-web/src/modules/hrms/services/formEvents.js` (new, ~30 lines)
- `sendFormEvent(type, data)` posts to `/api/form-event` with `navigator.sendBeacon`
  (falls back to `fetch keepalive`). Never throws, never blocks the form.
  **Why:** tracking must never stop someone from applying. `sendBeacon` still delivers when
  the visitor closes the tab.

### 5.3 `ApplyPage.jsx`
- **After line 98** (form found): `sendFormEvent('view', …)` once, **skipped when `preview`**
  (line 77). **Why:** HR previews must not count as visitors.
- **First change of any answer**: `sendFormEvent('start')` once.
- **Optional, phone field blur**: if the consent box is ticked, `sendFormEvent('partial', {name, phone})`.
  Add one line of notice text above the phone field. **Why:** legal, see section 2.
- **Line 204**: replace `source: 'Careers Site'` with
  `source: tag ? \`Careers Site · ${tag}\` : 'Careers Site'`, and add `visitId`.
  **Why:** HR sees the ad on each candidate card. Needs the matching rules change (5.6).
- **After line 225** (batch committed): `sendFormEvent('submit', {candidateId: id})`.

### 5.4 `functions-alerts/index.js` (new function `formEvent`, ~60 lines)
- `onRequest`, POST only, body ≤ 2 KB, fields whitelisted and length-capped, `type` from the
  fixed list, `jobId` must be a published form.
- Reads the client IP from `x-forwarded-for`, looks up city/region/country, **does not store
  the IP**, writes the event with the Admin SDK.
- Rate limit per IP: 60 events/hour (reuse the pattern in `functions/src/rateLimit.js`).
  **Why in a function and not a direct Firestore write:** location needs the IP (server only),
  and a function can validate and rate-limit, so bots cannot flood the database.
  **Why in `functions-alerts`:** that codebase deploys safely on its own
  (`firebase deploy --only functions:alerts`), away from the biometric webhook.
- IP lookup choice: **ipinfo.io Lite** (free, country-level) or **ipapi.co** (free tier
  ~1,000/day, city-level). Decide by volume. Key goes in Secret Manager as `IP_LOOKUP_TOKEN`.

### 5.5 `firebase.json`
- In `hosting.rewrites`, **before** the `"/apply/**"` rule (line 44):
  `{ "source": "/api/form-event", "function": { "functionId": "formEvent", "region": "us-central1" } }`.
  **Why:** same-origin URL, so no CSP change and no CORS setup.

### 5.6 `firestore.rules`
- New block next to `hrms_application_files` (**line 319**):
  `match /hrms_form_events/{id} { allow read: if isAttendanceAdmin(); allow write: if false; }`
  **Why:** only the function writes (Admin SDK bypasses rules); only HR reads.
- **Line 274–276** (`hrms_candidates` create `hasOnly` list): add `'visitId'`.
  **Why:** otherwise the extra field on the candidate card is rejected and the application fails.
  This is the riskiest line in the plan: test it in the emulator first.

### 5.7 `hrms-web/.../recruitment/RecruitmentModule.jsx`
- **Lines 944–945**: add a third button, **"Form leads"**, next to Pipeline / Past Candidates.
- New component `FormLeads.jsx`:
  - Filters: form, date range, source/campaign.
  - Funnel cards: Views → Started → Partial → Submitted, with conversion %.
  - Table: time, form, source, campaign, city, device, and name/phone when known, plus a
    link to the candidate.
  - Export CSV.
  **Why here:** HR already lives in Recruitment; a separate module adds navigation for nothing.

### 5.8 Data retention
- Scheduled function (daily) deletes `view`/`start` events older than **180 days**, and
  `partial` older than **90 days** unless they became a candidate.
  **Why:** DPDP Act requires keeping personal data only as long as needed; it also keeps
  Firestore cost flat.

## 6. Meta: two different things

### 6a. Ads that link to our form (works now, needs only discipline)
Every ad link must carry UTM tags, e.g.
`https://hrms.ambrits.com/apply/trainer?utm_source=meta&utm_campaign=oct-trainers&utm_content={{ad.name}}`
Meta fills `{{ad.name}}` automatically. Nothing to build beyond section 5.

Optional **Meta Pixel + Conversions API**: lets Meta optimise ads for "applied" instead of
"clicked". Needs the Pixel ID and a CAPI access token from the client's Meta Business Manager,
a cookie-consent notice, and a CSP change (`connect.facebook.net`, `www.facebook.com`).
Recommend **later**, only if they spend real money on ads.

### 6b. Meta Lead Ads (the form inside Facebook/Instagram)
Leads never touch our site. To bring them into HRMS:
1. Client creates a **Meta app** in their Business Manager, connects their Page.
2. Permissions `leads_retrieval`, `pages_manage_metadata`, `pages_show_list`
   (needs Meta **App Review**, a few days to weeks).
3. New function `metaLeadWebhook` (in `functions-alerts`): verifies Meta's signature with
   `META_APP_SECRET`, fetches the lead with `META_PAGE_TOKEN`, writes a candidate +
   a `submit` event with `source: 'Meta Lead Ad'`.
4. Secrets: `META_APP_SECRET`, `META_PAGE_TOKEN`, `META_VERIFY_TOKEN`.
**Only build this if they run Lead Ads.** If their ads link to our form, 6a is enough.

## 7. The separate lead-management app

Built by another developer; we have not seen it. Three ways to connect, from cheapest:

| Option | How | Needs from them |
|---|---|---|
| A. HRMS is the source, they read | Give their app a **read-only** Firebase account for `hrms_form_events` + `hrms_candidates` (same pattern as our AIMS bridge) | Nothing to build on our side beyond a rules entry |
| B. HRMS pushes to them | On each submit, our function POSTs to their webhook/API | Their API URL, auth method, field format |
| C. They push to us | They call an HRMS endpoint | Same as B, other direction |

**Recommend A** (no coupling, no new API to maintain). Needs their answers in section 9.

## 8. Effort and cost

| Part | Effort |
|---|---|
| 5.1–5.3 form tracking (client side) | 0.5 day |
| 5.4–5.6 function, rewrite, rules + emulator tests | 1 day |
| 5.7 Form leads screen (phone + desktop) | 1 day |
| 5.8 retention job | 0.25 day |
| 6b Meta Lead Ads webhook | 1 day, **plus** Meta App Review wait |
| 7 lead-app link (option A) | 0.25 day |

Running cost at 1,000 views/day: about 30k Firestore writes/month (well inside the free
50k/day) plus function invocations (free tier). Effectively **₹0**. IP lookup free tier covers
this volume.

## 9. Questions for the client before building

1. Do the ads **link to our form**, or use **Meta Lead Ads** (form inside Facebook)? Or both?
2. Do they want **partial leads** (people who typed a phone but did not submit)? Requires a
   visible notice on the form.
3. Is city-level location enough? (Exact location is not practical; see section 2.)
4. The lead-management app: what is it built on, who owns it, and does it have an API?
   Can its developer read from a Firebase project?
5. How long should view data be kept? (Proposed: 180 days.)
