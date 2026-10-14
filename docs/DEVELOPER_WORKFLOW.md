# Developer Workflow & Publishing Context

This document provides essential context for all development assistants (including Claude Code) regarding the development pipeline, developer accounts, and client-approval policies.

---

## 👥 App Manager & Developer Account Context

1. **Google Play Console Developer Account:**
   - The developer account is owned and registered by **Ambrits** / the client.
   - Access to the Play Console and app publishing is managed by the **App Manager**.
   
2. **App Management & Access:**
   - Standard developers and AI assistants do not have direct API credentials to the Google Play Developer Account.
   - The App Manager handles the upload of production builds (`.apk` or `.aab`) to the Google Play Console testing tracks (Internal/Closed testing) and production.

3. **Keystore & Signing Security:**
   - Release signing is done using the `release.keystore` file, which is secured and loaded using environment variables.
   - **Never hardcode or commit** `KEYSTORE_PASSWORD`, `KEY_ALIAS`, or `KEY_PASSWORD` to the codebase. These must remain local to the environment of the build machine.

---

## 🚫 Client Approval & Build Policy (CRITICAL)

To prevent wasting compilation resources, build time, and to ensure design alignment, follow this strict development rule:

### **"Client Likes it First" Workflow**
1. **Design & Mockups:**
   - Present UI layouts, screen flows, and interactive mockups to the client first.
   - Use dev server previews (`npm run dev` for Vite, or metro bundler locally) to show features in a sandbox or emulator environment.
2. **No Proactive Production Builds:**
   - Do **NOT** run production builds (`npm run build:android` or Vite PWA builds) automatically after every code change.
   - Production compiles are slow, expensive, and unnecessary during the design/feedback loop.
3. **Explicit Client Approval:**
   - **ONLY** build and package the production binary (`app-release.apk` / web `dist/` bundle) when the client explicitly reviews the preview, confirms they like the design/functionality, and gives the instruction to build.
4. **App Manager Handoff:**
   - Once a build is approved and compiled, hand off the `.apk` or `.aab` to the App Manager, who will upload it to the developer account.

---

## 🛠️ Summary of Dev Commands

* **Local Web Development:** `npm run dev` (run from the `hrms-web/` folder)
* **Local Mobile Development:** `npm run start` / `npm run android` (run from the root folder)
* **Web Production Build (Only upon approval):** `npm run build` (run from the `hrms-web/` folder)
* **Android Release Build (Only upon approval):** `npm run build:android` (runs pre-build validation and builds signed release APK)
