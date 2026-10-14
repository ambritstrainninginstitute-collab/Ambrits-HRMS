# Universal iOS IPA Cloud Compilation Manual
## Setting Up and Compiling Standalone iOS IPAs Without a Mac Using Expo and EAS Build

This technical manual explains how to set up, configure, and compile a standalone iOS binary (`.ipa`) completely in the cloud—**bypassing the need for physical macOS hardware or Xcode**—using Expo Application Services (EAS Build). It serves as a repeatable blueprint for developers and engineers working on Windows, Linux, or non-macOS workstations to build iOS products.

---

## 📁 Document Context & Target Locations
* **File Output Format:** Markdown (`.md`)
* **Saved Path:** `C:\Users\SHAZ\OneDrive\Desktop\attendance\EXPO_IPA_GENERATION_MANUAL.md`
* **Objective:** Guide developers on other products through the exact local configuration, Apple credentials handshake, EAS settings, and terminal workflows required to produce an iOS `.ipa` file entirely in the cloud.

---

## 🛠️ PART 1: The Concept — How Cloud Compiling Bypasses macOS

Apple strictly requires a macOS environment with Xcode tools to compile React Native code into a native iOS binary (`.ipa`). Under standard workflows, this enforces a strict hardware requirement.

The cloud compilation workflow replaces local hardware with virtualized infrastructure:

```
+------------------------+                  +-------------------------+
| Local Workstation      |  Bundles Assets  | EAS Cloud Infrastructure|
| (Windows / Linux PC)   | ===============> | (Remote macOS Builders) |
| Writes JS/TS & Assets  |                  | Compiles native code    |
+------------------------+                  +-------------------------+
            ^                                            ||
            || Downloads finished .ipa                   || Cryptographically
            || or registers via QR                       || signs the binary
            v                                            v
+------------------------+                  +-------------------------+
| Physical iOS Device    | <=============== | Apple Developer Portal  |
| Installs & Runs App    |   Delivers IPA   | (Certs & Prov Profiles) |
+------------------------+                  +-------------------------+
```

### How It Works:
1. **EAS CLI (Command Line Interface):** A Node.js utility running locally on the Windows/Linux machine. It bundles the JavaScript code, images, and config files, then packages them into a lightweight archive.
2. **Remote Compilation (EAS Build):** The CLI uploads this archive to **Expo Application Services (EAS)** cloud servers. EAS spins up an isolated, dedicated macOS container pre-loaded with Xcode, cocoa-pods, and target iOS SDKs.
3. **Automated Signing Handshake:** The cloud runner connects to the Apple Developer Portal using your authenticated session. It automatically registers the bundle ID, generates the required Distribution Certificates, builds the Provisioning Profile, signs the native binary, and packages it as an `.ipa` file.
4. **Binary Delivery:** Expo hosts the compiled `.ipa` file on secure AWS S3 buckets and outputs a download URL and an installation QR code.

---

## 💰 PART 2: EAS Build Pricing, Limits, & Free Quotas

EAS Build utilizes cloud resources to compile binaries. Understanding the limits is key to managing development cycles:

| Plan | Price | Free Builds / Month | Compilation Queue Priority | Max Concurrent Builds |
| :--- | :--- | :--- | :--- | :--- |
| **Free Plan** | $0/mo | **15 iOS builds** + **15 Android builds** | Shared / Low Priority (may queue during peak hours) | 1 build at a time |
| **Starter Plan** | $29/mo | ~30 high-priority builds (uses credit system) | Priority Queue (starts compiling immediately) | 2 concurrent builds |
| **Production Plan**| $99/mo | ~100 high-priority builds | Priority Queue (dedicated faster compilation workers) | 4 concurrent builds |

> [!NOTE]
> The free tier quota resets on the first day of every month. For teams working on small to medium internal projects, the free tier of **15 monthly iOS builds** is usually sufficient, provided that builds are only triggered for milestone testing rather than small design updates.

---

## ⚙️ PART 3: Developer Prerequisites & Station Setup

Every developer workstation must execute this setup once to prepare their machine for cloud builds:

### 1. Install Node.js
Download and install **Node.js (LTS Version 18 or 20)**.

### 2. Install EAS CLI Globally
Open a command prompt (PowerShell or Command Prompt on Windows) and run:
```bash
npm install -g eas-cli
```

### 3. Initialize EAS Project
Navigate to the root directory of your React Native / Expo project and initialize the connection:
```bash
eas project:init
```
*This command links your local folder to a cloud project on expo.dev and adds a unique `projectId` to the `extra.eas` section of your `app.json` file.*

---

## 📝 PART 4: Project Configuration Files

Two files in your project root control the native identity and compilation profile of the iOS build:

### 1. Project Specifications (`app.json`)
Configure your app's core native details inside `app.json`. You must specify the **Bundle Identifier** (which acts as a globally unique fingerprint for your app) and request the required iOS hardware permissions (e.g., location background services or Bluetooth if applicable):

```json
{
  "expo": {
    "name": "Your App Name",
    "slug": "your-app-slug",
    "version": "1.0.0",
    "ios": {
      "bundleIdentifier": "com.yourcompany.productname",
      "supportsTablet": false,
      "infoPlist": {
        "NSBluetoothAlwaysUsageDescription": "This app uses Bluetooth to detect check-in beacons.",
        "NSLocationAlwaysAndWhenInUseUsageDescription": "This app uses location to detect the office boundaries.",
        "UIBackgroundModes": [
          "location",
          "remote-notification"
        ]
      }
    }
  }
}
```

### 2. Compilation Targets (`eas.json`)
Create an `eas.json` file in the root folder to define compile-time profiles. Set up a `preview` profile for custom internal distribution and testing:

```json
{
  "cli": {
    "version": ">= 7.0.0"
  },
  "build": {
    "preview": {
      "distribution": "internal",
      "ios": {
        "simulator": false,
        "image": "latest"
      }
    },
    "production": {
      "distribution": "store",
      "ios": {
        "simulator": false,
        "image": "latest"
      }
    }
  }
}
```

* `"distribution": "internal"` configures the build for Ad-Hoc testing, allowing sideloading directly to whitelisted iPhones.
* `"distribution": "store"` prepares the binary strictly for official App Store submissions.

---

## 🚀 PART 5: Step-by-Step Compilation Workflow

Follow this exact terminal flow to compile the binary from your Windows or Linux workstation:

### Step 1: Log In to Expo
Authenticate your terminal with your Expo credentials:
```bash
eas login
```

### Step 2: Trigger the Build
Run the following build command targeting the iOS platform and using the `preview` profile:
```bash
eas build --platform ios --profile preview
```

### Step 3: Complete the Interactive Apple Authentication Handshake
EAS CLI will request details to generate security signatures automatically. Respond to the prompts as follows:

1. **Apple Account Credentials:** Enter the email and password of your active Apple Developer Account.
2. **Two-Factor Authentication (2FA):** Apple will prompt a 2FA request on your trusted Apple device. **Type the 6-digit code directly into your Windows terminal prompt when requested.**
3. **EAS Credentials Consent:** When asked: *"Do you want EAS to manage your iOS credentials?"*, type **`Y`** (Yes) and hit Enter. 

*EAS will automatically register the App ID on Apple’s portal, generate the necessary iOS Distribution Certificate, and bind a Provisioning Profile without requiring Xcode.*

### Step 4: Monitor and Retrieve the Compiled IPA
* The terminal will output an **Expo build tracking URL** (e.g., `https://expo.dev/accounts/.../builds/...`).
* You can safely close your local terminal. The compilation runs in the cloud.
* When finished, the build tracking page will provide a direct download link to save the compiled **`.ipa`** file to your PC, along with a direct installation QR code.

---

## 📑 PART 6: Sideloading Distribution Methods (Other Than Diawi/InstallOnAir)

If you do not want to use third-party tools like Diawi or InstallOnAir to distribute the compiled `.ipa` file, iOS offers three major direct alternatives:

### 1. The EAS Direct Installation Flow
Expo provides an integrated, out-of-the-box OTA installer that completely bypasses any other third-party services:
* Instruct the tester to open their iPhone camera and **scan the QR Code displayed on the finished EAS Build dashboard**.
* Safari will open the Expo build portal.
* The tester taps **"Install"**, and iOS natively installs the application directly from Expo's secure servers.

### 2. Apple TestFlight (Official Beta Pathway)
TestFlight is Apple’s official sandbox distribution utility. It does not require manual device registration (UDIDs) and supports up to 10,000 external testers.
* **Requirements:** Standard Apple Developer Account ($99/yr) + the App Store Connect suite.
* **Workflow:**
  1. Compile using the production profile:
     ```bash
     eas build --platform ios --profile production
     ```
  2. During the compilation flow, tell EAS to upload the binary directly to Apple:
     * EAS will upload the finished `.ipa` straight to App Store Connect.
  3. Log in to [appstoreconnect.apple.com](https://appstoreconnect.apple.com).
  4. Navigate to **TestFlight**, select your build, and add testers by email (either under internal testers or external testing groups).
  5. Testers install the **TestFlight** app from the App Store and instantly download the app securely.

### 3. Apple Unlisted App Distribution (Private App Store Hosting)
If you want to distribute a finished utility app to employees, clients, or partners without maintaining test Whitelists or using public storefronts:
* Submit the app through App Store Connect for final App Store review.
* File a request for **"Unlisted App Distribution"** under Apple’s developer support panel.
* Once approved, the app is hosted on the App Store but is **completely invisible** to search results, storefront listings, and charts. Anyone with the direct link can install it on any iPhone without limits.

---

## ⚠️ PART 7: Critical Sideloading Rule: Whitelisting UDIDs

> [!CAUTION]
> **THE SIDELOADING DEVICE LIMITATION:** Under Ad-Hoc / Internal (`eas build --profile preview`) distribution rules, the compiled `.ipa` file **will refuse to install** on an iPhone unless that specific device's Unique Identifier (**UDID**) was registered inside the provisioning profile *at the moment of compilation*.

### How to Automatically Register Tester Devices:
1. Open the EAS Build tracking page or send the **EAS build invite link** to your testers.
2. The tester opens the link in **Safari** on their iPhone.
3. EAS will prompt them to download a temporary mobile profile to automatically register their device UDID to your Expo team.
4. Once registered, run the device sync command on your local terminal:
   ```bash
   eas device:create
   ```
5. Trigger a fresh build to compile the updated device registry into your new binary:
   ```bash
   eas build --platform ios --profile preview
   ```
6. The updated `.ipa` will now install flawlessly on the new device.

---

*This guide serves as a repeatable technical blueprint. Retain this Markdown file in your product directories to onboard new developers to cloud-based iOS pipelines.*
