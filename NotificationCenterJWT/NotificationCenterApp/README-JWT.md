# Notification Center React JWT demo

## What changed
- The React app now signs in through `/api/auth/login`
- The JWT is stored in local storage
- All REST calls send `Authorization: Bearer <token>`
- SignalR connects with the same JWT through `accessTokenFactory`
- Different browsers can stay logged in as different demo users

## Demo password
All demo users share the password from the backend config:

`Pass@123`


## Browser push notifications added

After login:
1. Click **Enable System Notifications**
2. Accept the browser permission prompt
3. Keep testing from another browser/session by sending Admin notifications
4. You should receive a Windows/browser notification even when the tab is not open in the foreground
