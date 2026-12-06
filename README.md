# TaskPay

Complete tasks, earn money, withdraw with confidence. A rewarded-tasks platform (offerwalls, surveys, simple online tasks) with a transparent locked-wallet model.

## How the money works

- Users earn only from tasks they complete — **no deposits, no recruitment income**
- Every earning is credited as **locked** and unlocks after **31 days** (matches when our advertising partners pay us and when clawback risk expires)
- Minimum withdrawal **₦5,000**, paid to the user's bank after admin review
- All amounts stored in **kobo** (integers) — no floating-point money

## Stack

- **Backend**: Node.js + Express + MongoDB (Mongoose), JWT auth, ESM
- **Frontend**: plain HTML + Tailwind CDN, no framework — `js/api-config.js` is the single source of truth for API URLs
- **Database**: separate Atlas database (`taskpay_db`), own `.env`

## Project layout

```
TaskPay/
├── Backend/
│   ├── Server.js              # entrypoint: middleware, routes, static serving, DB connect
│   ├── Routes/                # auth, wallet, tasks, withdrawals, admin, offerwall
│   ├── Controller/            # route handlers
│   ├── Model/                 # User, Earning, Withdrawal, Task, Submission
│   ├── Middleware/             # auth (JWT), admin (role), rate limits, sanitize, errorHandler
│   └── Utils/
│       ├── walletService.js   # 31-day lock logic, balance math, idempotent crediting
│       └── createAdmin.js     # npm run seed:admin
└── Frontend/
    ├── index.html             # landing page
    ├── js/
    │   ├── api-config.js      # API URL source of truth
    │   └── tp.js              # shared auth/fetch/naira helpers
    └── Pages/                 # login, register, dashboard, tasks, wallet, admin
```

## Run locally

```bash
cd Backend
npm install
cp .env.example .env   # set MONGO_URI, JWT_SECRET, PORT=4100
npm run seed:admin     # creates admin@taskpay.local
npm run dev            # http://localhost:4100
```

Admin credentials are printed by the seed script — change the password after first login.

## API overview

| Method | Route | Auth | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` | — | create account |
| POST | `/api/auth/login` | — | get JWT (7d) |
| GET | `/api/auth/me` | user | current user |
| GET | `/api/wallet/balance` | user | available / locked / paid (flips due locks first) |
| GET | `/api/wallet/earnings` | user | earning history with unlock dates |
| GET | `/api/tasks` | user | task wall + my submission status |
| POST | `/api/tasks/:id/submit` | user | submit proof (one per task) |
| POST | `/api/withdrawals` | user | request payout (min ₦5,000) |
| GET/DELETE | `/api/withdrawals` | user | history / cancel pending |
| POST | `/api/offerwall/postback` | HMAC | server-to-server credit (idempotent) |
| * | `/api/admin/*` | admin | stats, users, tasks, submission review, withdrawal payouts, manual credit |

## Security notes

- Offerwall postbacks require HMAC-SHA256 signature (`OFFERWALL_SECRET`); returns 503 if unset so credits can never be spoofed
- Duplicate provider transactions are rejected by a unique index
- Rate limits: 300/15min general, 20/15min auth, 120/min postback
- Request body sanitization (script/on* stripping) on all routes
- Central error handler — no stack traces leaked to clients

## Roadmap

1. **Phase 1 (done)**: auth, task wall, 31-day locked wallet, withdrawal queue, admin dashboard
2. **Phase 2**: offerwall integration (AdGate/Ayet), surveys, daily tasks, referral bonus
3. **Phase 3**: B2B task board (companies post paid data/review tasks)
