# R. Ebuka Complete Kitchen — Security Specification

## 1. Data Invariants
1. A user profile at `/users/{userId}` can only be read, created, or updated by the authenticated owner (`request.auth.uid == userId`) or a verified admin; `uid`, `email`, and `createdAt` are immutable after creation.
2. Wishlist items at `/users/{userId}/wishlist/{productId}` require parent user ownership (`request.auth.uid == userId`) and matching `userId` and valid `productId` format.
3. Orders at `/orders/{orderId}` contain customer PII (`customerPhone`, `deliveryAddress`) and can only be read (`get`/`list`) by the order owner (`resource.data.userId == request.auth.uid`) or a verified admin.
4. Once an order reaches the terminal state `status == 'delivered'`, non-admin users cannot update it. Non-admin owners can only advance status (`confirmed` -> `preparing` -> `dispatched` -> `delivered`) and modify `['status', 'statusNote', 'updatedAt']`.
5. Product reviews at `/reviews/{reviewId}` contain no PII and are publicly readable, while `create` requires authentication, matching `userId == request.auth.uid`, integer rating `1..5`, and bounded text lengths.
6. Push notifications at `/notifications/{notificationId}` are strictly private to `resource.data.userId == request.auth.uid` and only `read` may be updated by the user.
7. Live store inventory at `/inventory/{productId}` contains no PII and is publicly readable for storefront display, while all writes (`create`, `update`, `delete`) are strictly limited to verified admins (`isAdmin()` requiring `email_verified == true`).
8. Physical store POS sales and receipts at `/posSales/{saleId}` contain customer/cashier transaction details and are strictly readable and writable only by verified admins (`isAdmin()`).
9. All `createdAt` and `updatedAt` timestamps must equal `request.time`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Identity Spoofing on Order Create**: Authenticated user A creates `/orders/o1` with `userId: "user_B"`. Expected: `PERMISSION_DENIED`.
2. **Unverified Admin Email Spoof**: User with `email_verified: false` tries to claim admin privileges or mutate `/inventory` or `/posSales`. Expected: `PERMISSION_DENIED`.
3. **Shadow Field Injection on Profile Update**: Owner updates `/users/{uid}` adding `{ isAdmin: true }`. Expected: `PERMISSION_DENIED`.
4. **PII Read Leak on Users**: User A tries `get` on `/users/user_B`. Expected: `PERMISSION_DENIED`.
5. **PII List Leak on Orders**: User A runs `list` on `/orders` without owner filter or targeting User B's orders. Expected: `PERMISSION_DENIED`.
6. **Terminal State Violation on Order**: Owner attempts to revert a `delivered` order back to `confirmed`. Expected: `PERMISSION_DENIED`.
7. **Immutable Field Mutation on Order**: Owner modifies `total: 0` or `pointsEarned: 99999` during order status update. Expected: `PERMISSION_DENIED`.
8. **ID Poisoning**: Attacker creates `/orders/bad$id..with..chars` or a 500-char ID. Expected: `PERMISSION_DENIED`.
9. **Resource Exhaustion (1MB Review Comment)**: Attacker posts a review with a 2000-char comment or invalid rating `99`. Expected: `PERMISSION_DENIED`.
10. **Timestamp Forgery**: Attacker creates an order or POS sale with backdated `createdAt`. Expected: `PERMISSION_DENIED`.
11. **Non-Admin Inventory Tampering**: Shopper attempts to update `/inventory/cyl-pro-lpg` price to `1`. Expected: `PERMISSION_DENIED`.
12. **Non-Admin POS Sale Read/Spoof**: Non-admin user attempts `list` on `/posSales` or creates a receipt. Expected: `PERMISSION_DENIED`.
