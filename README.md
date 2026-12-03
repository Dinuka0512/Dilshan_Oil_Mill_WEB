# Dilshan Oil Mill

A Next.js business dashboard for Dilshan Oil Mill, backed by Firebase Authentication and Cloud Firestore.

## Getting started

```bash
npm install
cp .env.example .env.local   # then fill in your Firebase web config
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). You will see a brief splash screen and then be redirected to `/login` until you sign in.

## Firebase setup

The web app reads its Firebase web configuration from environment variables
(`NEXT_PUBLIC_FIREBASE_*`). Copy `.env.example` to `.env.local` and fill in the
values from **Firebase Console → Project settings → Your apps → Web app**:

```bash
NEXT_PUBLIC_FIREBASE_API_KEY=...
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=...
NEXT_PUBLIC_FIREBASE_PROJECT_ID=...
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=...
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=...
NEXT_PUBLIC_FIREBASE_APP_ID=...
NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID=...
```

`.env.local` is git-ignored; `.env.example` is committed as the template. The
Firebase web config is public by design (it ships in the browser bundle), so
security depends on Firestore rules and Authentication, not on hiding these
values.

In the [Firebase console](https://console.firebase.google.com/):


1. Open **Authentication → Sign-in method** and enable:
   - **Google**
   - **Email/Password**
2. Open **Firestore Database** and create a database if it does not exist yet.
3. Allow signed-in users to read the mirror collections. The web dashboard is read-only:

```js
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read: if request.auth != null;
    }
  }
}
```

4. In **Authentication → Settings → Authorized domains**, make sure the domain you deploy to is listed (`localhost` is included by default).

The app reads everything from Firestore and does not seed or fall back to sample data. Empty collections show empty/zero values, and an unreachable or blocked Firestore shows an error banner until data can be loaded. Data is written by the Coconut Oil Mill desktop POS; the web app mirrors it.

## Firestore layout (POS mirror)

The desktop POS mirrors its local MySQL tables one way into these collections. Document IDs are prefixed with the POS machine ID (`<machineId>_<localId>`), and soft-deleted rows are skipped by the web app (`isDeleted: true`). The web app also shows only the documents from the machine that synced most recently (`cloudSyncedAt`), so documents left behind by an old POS install/machine ID cannot reappear on the dashboard.

| Collection | Contents |
| --- | --- |
| `customers` | `id`, `name`, `contact`, `dueAmount`, `isDeleted` |
| `suppliers` | `id`, `name`, `contact`, `isDeleted` |
| `products` | `id`, `itemcode`, `name`, `priceQty`, `price`, `qty`, `supplierId`, `isDeleted` |
| `orders` | `id`, `date`, `customerId`, `amountPaid`, `discount`, `tax`, `taxRate`, `balance`, `paymentMethod`, `billCustomerName`, `billContact`, `isDeleted` |
| `orderProductDetails` | `id`, `orderId`, `productId`, `quantity`, `unitPrice`, `isDeleted` |
| `orderPayments` | `id`, `orderId`, `method`, `amount`, `bankId`, `bankName`, `checkNo` |
| `duePayments` | `id`, `date`, `customerId`, `orderId`, `amount`, `note`, `type` |
| `gifting` | `id`, `date`, `customerId`, `note`, `isDeleted` |
| `giftingProductDetails` | `id`, `giftingId`, `productId`, `quantity`, `unitPrice`, `isDeleted` |
| `tax` | `id`, `tax` |
| `bankAccounts` | `id`, `bankName`, `accountNumber`, `holderName`, `branch`, `isDeleted` |

The web app derives the rest:

- **Order total** = `amountPaid - balance`, matching the POS bill total. A positive balance is change given; a negative balance is an outstanding due.
- **Invoice items and split payments** are joined from `orderProductDetails` and `orderPayments`.
- **Product stock tiers** are parsed from `priceQty` (`[[price, qty], ...]`); total stock is the sum of the tier quantities.
- **Customer dues** come from `customer.dueAmount`, falling back to open order balances.
- **Weekly sales** are grouped from order dates for the last seven days.

## Data layer

- `lib/firebase/client.ts` initializes the Firebase app, Auth and Firestore.
- `lib/firebase/auth-provider.tsx` exposes Google, email/password and registration sign-in.
- `lib/data.ts` defines the POS-aligned view models and money/order helpers.
- `lib/derived.ts` calculates today's totals, net cash/card/cheque, dues collected, top products and stock figures.
- `lib/firebase/data-provider.tsx` loads the POS mirror collections and maps them into `AppData`.
- `lib/firebase/auth-gate.tsx` sends signed-out visitors through the `/splash` screen before `/login`.
- Firebase Analytics only initializes in the browser (`components/firebase-analytics.tsx`).
- Instant-navigation validation runs in manual mode (`experimental.instantInsights.validationLevel: "manual-warning"`) because every dashboard page loads Firebase data on the client behind auth, so none can render an instant static shell. The `(app)` layout also declares `instant = false`.

## Scripts

```bash
npm run dev      # development server
npm run lint     # ESLint
npm run build    # production build
npm run start    # production server
```

## Deploy

This app can be deployed on [Vercel](https://vercel.com/new) or any platform that supports Next.js. Add the deployment domain to Firebase Authentication's authorized domains before signing in.
