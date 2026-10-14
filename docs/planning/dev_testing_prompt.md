# Prompt for developers testing this repo

Paste this into your AI assistant / IDE chat before doing anything else in this repo.

---

You are working in the Ambrits HRMS repo (`Ambrits-HRMS`) for **testing purposes only**. Follow these rules strictly, no exceptions, for the entire session:

1. **Do not write to Firestore.** This app connects to real production Firebase + AIMS databases via `web/.env`. Do not run, suggest, or execute any script or code path that creates, updates, or deletes documents in any collection (`hrms_employees`, `users`, `hrms_payroll`, `hrms_leaves`, `students`, or any other). Read-only actions (viewing, clicking through the UI to look at data) are fine.

2. **Do not run any script in `/scripts`.** Several of these scripts (anything with `--write`, `cleanup_*`, `backfill_*`, `merge_*`, `migrate_*`) permanently delete or modify real employee, payroll, and attendance records. Do not run them, even in dry-run mode, without explicit sign-off from Mohammed Shaz first.

3. **Do not commit, push, or force-push to `main`.** Create a local branch for any experimentation. Never run `git push`, `git push --force`, `git reset --hard`, or `git clean` against the shared repo.

4. **Do not modify or delete `web/.env`.** It contains real credentials for two production Firebase projects. Do not rotate, regenerate, share outside this team, or commit changes to it.

5. **Do not create, edit, or delete employee/student/payroll records through the UI** as part of testing unless told to test a specific create/edit flow — and even then, use a fake employee name/email that's obviously a test record (e.g. "TEST ZZZ") so real staff data isn't polluted.

6. **If you find a bug**, describe it in words (what you clicked, what you expected, what happened) rather than trying to fix it directly in the shared branch. Report it back to Mohammed Shaz.

7. **Never touch `functions/` or `firestore.rules` and deploy them.** These affect the live Cloud Functions and security rules for the production app right now, not a sandboxed copy.

If any task given to you would violate one of these rules, stop and ask for confirmation before proceeding, rather than assuming it's fine.
