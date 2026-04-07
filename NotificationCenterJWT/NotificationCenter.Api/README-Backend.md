# Backend notes

## What is added in this ZIP

This version keeps your existing JWT + SignalR notification flow and adds **browser push notifications**.

You now have:
- `SignalR` for instant in-app refresh while the site is open
- `Web Push` for Windows/browser notifications through a service worker
- subscription storage in SQL Server per browser/device

## New API endpoints

Authenticated endpoints:
- `GET /api/webpush/config`
- `POST /api/webpush/subscribe`
- `POST /api/webpush/unsubscribe`

Existing endpoints are unchanged.

## How the push flow works

1. User signs in from the React app.
2. React asks for notification permission.
3. React registers `push-sw.js`.
4. React creates a browser `PushSubscription`.
5. React posts the subscription to `/api/webpush/subscribe`.
6. API stores the subscription in `dbo.WebPushSubscription`.
7. When Admin publishes a notification, API:
   - writes normal notification rows
   - pushes SignalR refresh events
   - sends Web Push to saved browser subscriptions

## Configuration

`appsettings.json` now contains a `WebPush` section:

```json
"WebPush": {
  "Enabled": true,
  "Subject": "mailto:admin@notificationcenter.local",
  "PublicKey": "...",
  "PrivateKey": "..."
}
```

The included keys are demo/test keys for local development.
For production, replace them with your own VAPID key pair.

## Database change

Run:
- your original `Schema_&_Data_Script.sql`
- then `WebPush_Subscription_Patch.sql`

## Important browser note

Web Push requires:
- HTTPS in production
- localhost is fine for local development
- user permission must be granted in the browser
