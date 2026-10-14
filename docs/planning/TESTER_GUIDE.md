# Ambrits HRMS — Tester Guide

Everything you test now runs on a **practice copy** on this machine. Nothing you
click can reach the real client system, real staff attendance, or real salaries.

Break things on purpose. That is the point.

---

## Why this changed

Until now, testing happened against the live client app. That meant a test leave
request became a **real** leave request in the client's system, and approving
something in a test actually approved it.

The practice copy removes that risk entirely. It is wiped clean every time it
starts, so nothing you do there lasts or matters.

---

## Starting it up

Three commands. Open three separate terminal windows and leave each running.

**Window 1 — start the practice database**

```
npm run emulator
```

Wait until it says `All emulators ready`. Leave this window open.

**Window 2 — fill it with test staff and attendance**

```
npm run emulator:seed
```

This finishes in a few seconds and prints the logins. Run it again any time you
want a clean slate.

**Window 3 — start the app**

```
cd web
npm run dev:emulator
```

It prints a line like `Local: http://localhost:3000/`. Open that address in your
browser. **Use the address it prints** — it is sometimes 3000 and sometimes 3001.

---

## Logins

| Who | Email | Password | Notes |
|---|---|---|---|
| Admin / Director | `admin@ambrits.test` | `TestAdmin123!` | Full access |
| Habiba | `habiba@ambrits.test` | `TestEmp123!` | **10-minute grace**, not 15 |
| AL Hannan | `alhannan@ambrits.test` | `TestEmp123!` | Manager |
| Safa Mahveen | `safa@ambrits.test` | `TestEmp123!` | Trainer |
| SYID | `syid@ambrits.test` | `TestEmp123!` | |
| Sabita | `sabita@ambrits.test` | `TestEmp123!` | |

### Habiba's grace period matters

Habiba gets **10 minutes** of grace for check-in. Everyone else gets **15**.

This is a real client rule, not a bug. A check-in at 8:07 against her 8:00 shift
is **on time**. At 8:11 she is **late**. The fingerprint machine sometimes
stamps her "late" anyway — the app is supposed to correct that on screen.

A previous bug report assumed everyone had 15 minutes. That report was wrong and
cost real time. **If something looks wrong with lateness, check whose shift it
is first.**

---

## How to tell an employee's view from an admin's

If you log in as admin and click into the employee area, you are still an admin
— that is not what an employee sees. Use the **Viewing Persona** dropdown in
the employee portal header to switch, or log out and log in as Habiba directly.

Logging in as an employee and being taken straight to the employee portal is
**correct behaviour**, not a bug.

---

## What is already covered by automated tests

These paths are checked automatically on every run, including that the data
actually saves to the database — not just that the screen looks right:

- Salary raised and lowered, allowances and bonus, salary hikes
- Attendance for today, yesterday, and a month back
- Leave applied, approved through both stages, and rejected, for every employee
- Leave balances moving the correct amount, and **not** moving on rejection
- Document upload, including a disguised `.exe` being refused
- Expense claims through submit → manager → finance → reimbursed, and rejection
- An employee being unable to read or change another employee's salary

**Testing these again by hand is not wasted** — automated tests only check what
someone thought to check. But the highest-value thing you can do is try what
nobody anticipated.

---

## What is not covered yet

Worth your attention, because nothing automated is watching these:

- Performance reviews and goals
- Helpdesk tickets
- Assets
- HR letters
- Onboarding and offboarding checklists
- Two people doing the same action at the same time
- Clicking a button rapidly several times
- Closing the tab or losing the network halfway through saving

---

## What makes a report useful

The most valuable reports name what you did, in order, and what you expected.

**Please include:**
1. Which login you used
2. What you clicked, step by step
3. What you expected, and what happened instead
4. A screenshot

**Especially valuable:** if something says it saved, then shows a different
value after you refresh the page. That exact pattern has been the source of most
real bugs in this system — the button works, the screen updates, and nothing was
actually saved. It is very hard to spot without refreshing.

---

## One known limitation

**File uploads will fail with an error message.** File storage is not switched
on for this project yet. That failure is expected and honest — it used to
pretend to succeed while saving nothing, which was worse.

Documents and expense receipts will not upload until that is enabled. Everything
else works normally.

---

## If something goes wrong with the setup

**The app says it cannot reach the database**
The practice database in Window 1 has probably stopped. Restart it, then run
`npm run emulator:seed` again.

**"It seems that you are running multiple instances"**
An old copy is still running. Close all three windows, wait a few seconds, and
start again from Window 1.

**The staff list is empty**
Run `npm run emulator:seed` in Window 2.

**You want a clean slate**
Run `npm run emulator:seed` again. It wipes test leave requests, expenses,
documents and salary edits back to the starting state.
