# Biometric sync bridge (LIVE)

`hikvision-sync-service.js` is the bridge between the **Hikvision access-control device**
on the office LAN and the HRMS backend. It is **live infrastructure**, not part of either
app, which is why it sits in its own folder.

```
Hikvision device (office LAN)
      │  ISAPI poll, every 5 minutes
      ▼
hikvision-sync-service.js        ← runs on an office PC / Raspberry Pi
      │  HTTPS POST
      ▼
hikvisionWebhook  (functions/index.js)
      │
      ▼
Firestore  →  HRMS web app
```

## Where it runs

On a machine inside the office network that can reach the device. It is **not** deployed
to Firebase. If attendance punches stop arriving, check that this process is still running
on that PC before looking at the cloud functions.

## Things to know

- It keeps the **last synced timestamp** on disk, so a restart does not re-import or skip
  punches.
- The device address and credentials are configured at the top of the file. Treat them as
  secrets: they belong in the credentials register, not in chat or email.
- **Webhook secret:** the deployed webhook does not require a shared secret *yet*. The
  code in `functions/index.js` does: once that version is deployed, this service must send
  the secret as an `x-webhook-secret` header, or every punch is rejected with 401. The
  value is Secret Manager's `HIKVISION_WEBHOOK_SECRET`. Configure both together.
- One device today. The scan payload carries a device serial, so a second branch can be
  added later without changing how punches are matched to people.
