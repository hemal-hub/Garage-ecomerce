# Security Specification & Threat Model — গতি গ্যারেজ (Goti Garage)

## 1. Data Invariants
1. **Default-Deny Catch-All**: Every path not explicitly matched is denied for both read and write.
2. **Dual Admin Separation (Site Admin vs Godown Admin)**:
   - `/admins/{adminUid}` stores trusted role records (`site_admin`, `godown_admin`, `super_admin`) writable strictly by the bootstrapped store owner (`dark24dark24dark@gmail.com` with `email_verified == true`).
   - **Site Admin (`isSiteAdmin()`)** manages catalog metadata, pricing, Shop Stock (`stock`), customer orders (`/orders`), and customer support chats (`/supportChats`).
   - **Godown Admin (`isGodownAdmin()`)** manages Warehouse/Godown Stock (`godownStock`, `godownLowStockThreshold`, `rackLocation`) and may execute mathematically balanced transfers from `godownStock` to `stock` where `(incoming().stock - existing().stock) == (existing().godownStock - incoming().godownStock)`. Godown Admins cannot alter prices, product details, orders, or customer PII.
3. **Review Authenticity & Referential Integrity**: Reviews in `/reviews/{reviewId}` require a verified email user, `userId == request.auth.uid`, an integer rating in `[1, 5]`, bounded strings, server timestamp (`request.time`), and `exists(/products/{productId})`.
4. **PII Isolation on Orders & User Profiles**: `/orders/{orderId}` and `/users/{userId}` store phone numbers, email, and home addresses. Access is strictly restricted to `userId == request.auth.uid` or verified Site Admins (`isSiteAdmin()`). `allow list` never invokes `get()` or `exists()`.
5. **Terminal Order Locking & Action-Based Updates**: Once an order reaches `delivered` or `cancelled`, customers cannot mutate it. Customers may only transition their own `confirmed` order to `cancelled` via `affectedKeys().hasOnly(['status', 'updatedAt'])`. Only `isSiteAdmin()` can progress fulfillment or payment statuses.
6. **Master Gate on Support Chat Messages**: Every read or write on `/supportChats/{chatId}/messages/{messageId}` fetches the parent `/supportChats/{chatId}` via `get()` to verify ownership or Site Admin status. Only `isSiteAdmin()` may post messages with `senderRole == 'seller'`.
7. **Zero Self-Assigned Privilege Escalation**: `/users/{userId}` strictly forbids `role`, `isAdmin`, or any RBAC key on both create and update.
8. **Wishlist Owner Isolation & Composite Key Guard**: `/wishlists/{wishlistItemId}` enforces deterministic `${uid}_${productId}` document IDs, `userId == request.auth.uid`, strict key allowlisting (`userId`, `productId`, `createdAt`), server timestamp validation, and owner-only read/list/create/delete.
9. **Immutable Stock Transfer Ledger**: `/stockTransfers/{transferId}` is append-only (`update`/`delete` denied), requires `isAnyAdmin()`, `performedBy == request.auth.uid`, valid referenced product (`exists(/products/{productId})`), and server timestamp `request.time`.

## 2. The "Dirty Dozen" Adversarial Payloads (All Must Fail with PERMISSION_DENIED)
1. **Unverified Admin Email Spoof**: Request with `email: "dark24dark24dark@gmail.com"`, `email_verified: false` trying to update `/products/part-01`.
2. **Shadow Field Injection on Order**: Authenticated user creating `/orders/ord-1` with an extra ghost key `isApproved: true`.
3. **Cross-User PII Read**: User B or a `godown_admin` attempting `get` on `/orders/ord-user-a` or `/users/user-a`.
4. **Blanket Order List Scrape**: Non-admin user querying `/orders` without `where('userId', '==', auth.uid)`.
5. **Client Timestamp Forgery**: User creating `/reviews/rev-1` or `/stockTransfers/tr-1` with a client-supplied `createdAt` not equal to `request.time`.
6. **Identity Spoofing on Review or Transfer**: User A creating `/reviews/rev-2` with `userId: "user-b"` or transfer with `performedBy: "other-uid"`.
7. **Orphaned Review/Transfer Injection**: Creating `/reviews/rev-3` or `/stockTransfers/tr-2` pointing to non-existent `productId: "nonexistent-part"`.
8. **Privilege Escalation in User Profile**: Newly registered user creating `/users/{uid}` with `role: "site_admin"` or `isAdmin: true`.
9. **Godown Admin Price/Stock Tampering**: `godown_admin` attempting to alter `price` on `/products/part-01` or increase `stock` without deducting an equal amount from `godownStock`.
10. **Terminal State Tampering**: Customer updating an already `delivered` order back to `confirmed` or changing `totalAmount: 1`.
11. **Value Poisoning on Update**: Updating `/products/{id}` with `godownStock: -50` or `rackLocation: 12345` or a 2KB junk string.
12. **Path ID Poisoning**: Attempting to write `/stockTransfers/invalid$id..with..chars` or a 200-character document ID.
