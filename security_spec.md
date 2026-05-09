# Security Specification for LiquidStock

## Data Invariants
1. A user can only access their own profile and alerts.
2. Stock symbols in watchlists and alerts must be non-empty strings.
3. Alerts must have a valid numerical price and an active status.
4. Timestamps must be set by the server.

## The Dirty Dozen Payloads (Target: Access Denied)
1. **Identity Theft**: User A tries to read User B's watchlist.
2. **Alert Injection**: User A tries to create an alert in User B's subcollection.
3. **Schema Corruption**: Sending a string as the `price` in an alert.
4. **Shadow Field**: Adding a `role: "admin"` field to the user profile.
5. **ID Poisoning**: Using a 2KB string as a document ID.
6. **Time Spoofing**: Sending a manual `updatedAt` instead of `request.time`.
7. **Size Attack**: Sending a 500-symbol watchlist.
8. **Null Path**: Trying to read `/users//`.
9. **Unverified Bypass**: User with `email_verified: false` trying to write.
10. **State Shortcut**: Trying to update `createdAt` after document creation.
11. **Malicious ID**: Creating an alert with document ID `../../../etc/passwd`.
12. **Blanket Query**: Querying all users without a UID filter.

## The Test Runner
A `firestore.rules.test.ts` would verify these scenarios using the Firebase Emulators. (Note: Implementation omitted as per environment limits, but logic will be enforced in rules).
