# Automatic deploy from GitHub

A push to `main` now deploys itself, after the tests pass. Nothing else deploys automatically.

## What happens

1. You push (or merge) to `main`.
2. **CI & E2E Validation** runs: unit tests, domain checks, build, security rules tests on the emulator, mail tests.
3. If CI is **green**, **Deploy to Firebase** (`.github/workflows/deploy.yml`) runs on that same commit:
   1. builds the website with the real Firebase settings and checks `dist/hrms.html` exists,
   2. deploys the website (hosting),
   3. deploys the Firestore rules,
   4. deploys the Storage rules,
   5. checks `/hrms`, `/apply/x` and `/bgv/x` on hrms.ambrits.com answer 200. If not, the run fails and GitHub emails you.
4. If CI is red, or the push is on any other branch or a pull request, **nothing is deployed**.

Cloud Functions are **not** deployed this way. Deploy them by hand, one at a time (see `DEPLOY_RUNBOOK.md`).

## One-time setup (the job skips itself until both secrets exist)

In GitHub: **Settings, Secrets and variables, Actions, New repository secret**.

**1. `FIREBASE_SERVICE_ACCOUNT`** (the key that may deploy)
1. Google Cloud console, project `ambrits-attendance`, **IAM and admin, Service accounts, Create service account**. Name it `github-deploy`.
2. Give it these roles: **Firebase Hosting Admin**, **Firebase Rules Admin** and **Service Usage Consumer**. These are the usual minimum for hosting and rules, but they were not tested against this project. If a deploy step fails with "permission denied", the error names the missing role: add that one role and re-run the workflow. Avoid the all-powerful Owner or Editor roles.
3. Open it, **Keys, Add key, Create new key, JSON**. A file downloads.
4. Paste the **whole file content** as the secret value, then delete the downloaded file.

**2. `HRMS_WEB_ENV`** (the real website settings)
1. On the PC, open `hrms-web/.env` (it is not in git on purpose).
2. Paste its **whole content** as the secret value.
3. It must not contain `VITE_USE_EMULATOR=true`. The job refuses to build if it does.

Optional but recommended: **Settings, Branches, Add rule** for `main`: require the **build-and-test** check before merging.

## Turn it off or roll back

- Off: delete the `FIREBASE_SERVICE_ACCOUNT` secret. The job then skips.
- Bad deploy: `git revert <commit>` and push to `main`. It redeploys the previous version after CI passes. For an emergency, deploy by hand from the PC as before.
- Re-run without a new push: **Actions, Deploy to Firebase, Run workflow** (only works on `main`).
