# Careers form — link & embed guide (for HR)

For each published vacancy, the Recruitment screen gives two buttons:

- **Copy apply link** — a plain URL. Good for WhatsApp, or a "Apply" link/button
  on the careers page that opens in a new tab.
- **Copy embed code** — an `<iframe>` snippet. Paste it directly into the job
  posting on the client website (via the website's own admin) so the form
  appears inline on the page, with no redirect.

## To embed a form on the website
1. In HRMS, publish the vacancy and pick its screening form.
2. Click **Copy embed code** on that vacancy.
3. In the website's admin, open (or create) that job's page and paste the
   code into it.
4. Paste `embed.js` (this folder) once anywhere on the site — it makes the
   embedded form resize itself, so it never scrolls inside a fixed box.

## Turning it on or off
- **From the website:** hide or delete the job posting there, as usual.
- **From HRMS:** press **Close** on the vacancy. The embedded form immediately
  shows "This role is no longer accepting applications" — even if the old
  code is still sitting on the website page. Closing in HRMS is what actually
  stops new applications; the website side is just what candidates see.

## What this is
No separate "job feed" to sync — each vacancy has its own link/embed, and the
website's own admin decides where and how it's listed. HRMS only owns the
form itself and where applications go.
