# Legacy attendance app (RETIRED)

The original **React Native / Expo Android app** for employee attendance. It is **not in
use and not shipped**. The live product is the web PWA in [`../hrms-web/`](../hrms-web/),
which covers everything this app did.

Kept in the repo for reference only: the biometric punch logic, the BLE attendance
module and the screens here predate the web app and are occasionally useful history.

## Status

| | |
|---|---|
| Built / released | No. No build has shipped since the web PWA took over |
| Firebase project | Same one (`ambrits-attendance`) — it reads the same Firestore data |
| Safe to delete? | Not yet. Decide at handover; see the root README |

## If you ever need to run it again

The React Native CLI expects `package.json`, `app.json` and `metro.config.js` to sit in
the **same** folder. This app's manifest (`package.json`, `package-lock.json`,
`node_modules`) stayed at the repo root during the October 2026 restructure, because the
shared test tooling depends on it. So `npx react-native start` will **not** work from
here as-is.

To revive it, do one of:

1. Move `package.json` / `package-lock.json` from the repo root into this folder, and
   give the root a small manifest of its own for the emulator and rules tests; or
2. Set this folder up as an npm workspace of the root package.

Then from this folder: `npm install`, `npx react-native run-android`.

## Config

`.env` here is a **copy** of `../hrms-web/.env` so this folder is self-contained. Both are
gitignored. Values live in the credentials register (see the root README's Secrets table).

## What moved where (October 2026)

Everything in this folder was previously at the repo root: `src/`, `android/`,
`plugins/`, `app.json`, `babel.config.js`, `metro.config.js`, `eas.json`, `tsconfig.json`,
`jest.setup.js`, `wdio.conf.js`, `stryker.conf.json`, `__tests__/`, `__e2e__/`,
`install.cmd`. Nothing was deleted; the moves are recorded as renames in git history.
