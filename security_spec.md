# R. Ebuke Complete Kitchen — Security Specification

## 1. Data Invariants
1. A user profile at `/users/{userId}` can only be read, created, or updated by the authenticated verified owner (`request.auth.uid == userId`) or an admin; `uid`, `email`, and `createdAt` are immutable after creation.
2. Wishlist items at `/users/{userId}/wishlist/{productId}` require parent user ownership (`request.auth.uid == userId`) and matching `userId` and valid `productId` format.
3. Orders at `/orders/{orderId}` contain customer PII (`customerPhone`, `deliveryAddress`) and can only be read (`get`/`list`) by the order owner (`resource.data.userId == request.auth.uid`) or an admin.
4. Once an order reaches the terminal state `status == 'delivered'`, non-admin users cannot update it. Non-admin owners can only advance status (`confirmed` -> `preparing` -> `dispatched` -> `delivered`) and modify `['status', 'statusNote', 'updatedAt']`.
5. Product reviews at `/reviews/{reviewId}` contain no PII and are publicly readable, while `create` requires verified authentication, matching `userId == request.auth.uid`, integer rating `1..5`, and bounded text lengths.
6. Push notifications at `/notifications/{notificationId}` are strictly private to `resource.data.userId == request.auth.uid` and only `read` may be updated by the user.
7. All `createdAt` and `updatedAt` timestamps must equal `request.time`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Identity Spoofing on Order Create**: Authenticated user A creates `/orders/o1` with `userId: "user_B"`. Expected: `PERMISSION_DENIED`.
2. **Unverified Email Write**: User with `email_verified: false` tries to create a review or order. Expected: `PERMISSION_DENIED`.
3. **Shadow Field Injection on Profile Update**: Owner updates `/users/{uid}` adding `{ isAdmin: true }`. Expected: `PERMISSION_DENIED`.
4. **PII Read Leak on Users**: User A tries `get` on `/users/user_B`. Expected: `PERMISSION_DENIED`.
5. **PII List Leak on Orders**: User A runs `list` on `/orders` without owner filter or targeting User B's orders. Expected: `PERMISSION_DENIED`.
6. **Terminal State Violation on Order**: Owner attempts to revert a `delivered` order back to `confirmed`. Expected: `PERMISSION_DENIED`.
7. **Immutable Field Mutation on Order**: Owner modifies `total: 0` or `pointsEarned: 99999` during order status update. Expected: `PERMISSION_DENIED`.
8. **ID Poisoning**: Attacker creates `/orders/bad$id..with..chars` or a 500-char ID. Expected: `PERMISSION_DENIED`.
9. **Resource Exhaustion (1MB Review Comment)**: Attacker posts a review with a 2000-char comment or invalid rating `99`. Expected: `PERMISSION_DENIED`.
10. **Timestamp Forgery**: Attacker creates an order with backdated `createdAt`. Expected: `PERMISSION_DENIED`.
11. **Unbounded Order Items Array**: Attacker creates an order with `items: []` or > 20 items or non-map first element. Expected: `PERMISSION_DENIED`.
12. **Admin Email Spoof**: User with `email: 'uzorbenny51@gmail.com'` and `email_verified: false` attempts admin read on `/orders`. Expected: `PERMISSION_DENIED`.
