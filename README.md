# CloudWise

## 1. Project overview

**Manish Kumar Yadav** · 2500320100687 · CSE-22 · ABES Engineering College  
Fundamental Cloud Computing (25VA302) · Problem 2

Compare cloud service models, estimate monthly costs and simulate scaling for an hourly workload.

## 2. System parameters

[lib/config.mjs](lib/config.mjs) holds the identity, all system parameters, fictional prices and four presets. The supplied Problem 2 PDF assigns the same values to all students. The announcement mentions a variant, but the PDF gives no roll-number formula.

| Setting | Value |
| --- | --- |
| Utilisation target | 70% |
| Minimum instances | 1, even at zero load |
| Scale-up delay | 1 hour |
| Month | The same 24-hour curve repeated for 30 days |
| Small, medium, large IaaS | 2/4/8 vCPUs, 4/8/16 GB RAM, 100/200/400 req/s and ₹4/8/16 per hour |
| Reserved IaaS | 40% off, charged for all 720 hours |
| PaaS | ₹6 per instance-hour at 150 req/s |
| SaaS | ₹150 per user per month, unlimited throughput |
| On-premise | 400 req/s per server, ₹2,40,000 over 36 months and ₹3,000 upkeep per server-month |
| Storage and data out | ₹2 per GB-month and ₹5 per outbound GB |

### Calculation choices

The brief specifies the rates and sizing formula. The following choices make the remaining modelling assumptions reproducible.

- Hourly demand is `max(1, ceil(rps / (capacity × 0.70)))`. On-demand and PaaS monthly quotes use planned hourly demand multiplied by the hourly price and 30 days. The user can select the IaaS size. Reserved IaaS covers the peak for the entire month.
- Cloud plans, including SaaS, have separate storage and transfer charges. On-premise uses the same target utilisation for peak sizing. Its hardware and upkeep include local storage and transfer because no separate local rates were provided. Subscriptions and amortised hardware appear under compute.
- The simulator models planned capacity and a delayed, reactive controller separately. A scale-up serves traffic from the following hour. Scale-down is immediate. Midnight follows the previous day's 23:00. A target miss means fewer instances than planned. An SLA breach means requests exceed the active machines' full throughput. Both sets of hours are returned.
- Waste is `100 × (fixed hours − planned hours) / fixed hours`. Savings use the planned schedule to avoid counting unserved traffic as a benefit. The API separately exposes reactive compute cost.
- Recommendations prioritise OS control, campus residency, subscription cost and shared governance. The **How we decide** tab shows all rules. A cheap option may fail a user requirement.
- The mixed-plan optimiser checks zero and every distinct demand level. Between adjacent levels the cost changes linearly, so an endpoint is optimal. The break-even chart compares cumulative cloud charges with purchase plus maintenance. It reports the first strictly cheaper month within the equipment's 36-month life.
- Example for College ERP with a Small VM: 410 req/s needs 6 instances at peak. The day uses 68 planned VM-hours. Monthly IaaS costs ₹8,160 + ₹240 + ₹1,200 = ₹9,600. The mixed plan costs ₹8,448. The two overloaded hours are 07:00 and 08:00.

## 3. Technical architecture

![CloudWise architecture](docs/CloudWise-Architecture.png)

[Download the vector diagram](docs/CloudWise-Architecture.pdf)

| Layer | Service and model | Purpose |
| --- | --- | --- |
| Browser | React, Tailwind CSS, Recharts and jsPDF served through Vercel, PaaS | The user receives a SaaS-style advisor. The dashboard recalculates locally without a server call on every keystroke. |
| API | Next.js route handlers on Vercel Functions, serverless PaaS | Stateless validation, estimates, health checks and database access. |
| Data | Supabase Postgres, managed database (DBaaS / PaaS) | Keeps immutable workloads independently of application restarts. No object storage is needed. |
| Source | GitHub, SaaS | Public source, real Git history and deployment integration. |

The hosted app uses public cloud infrastructure. Its recommendation may describe a different deployment for the simulated workload. No real machines are provisioned. UI and API share [lib/estimate.mjs](lib/estimate.mjs).

Cloud scenarios are immutable. An exact UUID is needed to open one. Anyone who receives the URL can read it. Never save confidential inputs. Postgres denies direct anonymous table access and exposes two narrowly scoped SQL functions. The browser retains the 50 most recent links. Opening a shared URL restores the underlying snapshot from the database on a new device.

## 4. Proof of zero cost

The intended plans are GitHub Free, Vercel Hobby and Supabase Free. No card was entered and no paid resource was started during preparation and local testing. ABES Cloud figures are fictional. Verify the selected account plans during deployment. Stop if a provider requests payment details.

## 5. Scaling to 800 users

Static assets can be served from Vercel's CDN. Every user computes the charts locally. The estimate API is stateless, so requests can be served by different function instances. Opening or saving a snapshot adds one indexed database read or write. Concurrent writes, database throughput or function quotas are more likely to constrain the app than the 24-point calculation. This is a design assessment, not an 800-user load-test result.

Use the managed HTTP data API to avoid a separate persistent database connection per function. Keep scenarios immutable, rate-limit writes if the app is made widely available and show a retry message on database errors. Monitor free-tier consumption. Do not upgrade during the hackathon.

## 6. Setup and API

Use Node.js 22 or 24 with npm. From the directory containing `package.json` run the following commands.

```sh
npm ci
npm test
npm run dev
```

Open http://localhost:3000. For a production build, stop the development server and run `npm run build` followed by `npm start`. The tests run locally and include the SQL migration using a disposable PostgreSQL engine.

### Cloud setup

1. In a dedicated Supabase Free project, run [supabase/schema.sql](supabase/schema.sql) in the SQL Editor. Use the project's HTTPS URL and its **publishable** key. A service-role key is unnecessary.
2. Copy `.env.example` to `.env.local` for local cloud testing. Set `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY`. Restart Next.js. Never commit environment files containing values.
3. Import the public GitHub repo into Vercel Hobby as a Next.js project at the repository root. Set the same two variables for production before building. Retain automatic system variables for `VERCEL_GIT_COMMIT_SHA`. Optional `LOCAL_GIT_SHA` is used only outside Vercel.
4. Test the final production domain in a private window. Use `npm run verify -- https://YOUR-PRODUCTION-DOMAIN` from the matching Git checkout. Without Git history, append the expected commit SHA as the second argument. This creates one synthetic snapshot and checks it.
5. The local preview without both database settings uses browser storage for rehearsal only. On Vercel missing settings disable saves with a warning. A working estimate alone does not prove persistence.

### HTTP routes

| Method | Route | Contract |
| --- | --- | --- |
| GET | `/` | Estimator, scenario list, comparison and rules |
| GET | `/health` | JSON with `roll_no`, `problem`, `commit` (first 7 SHA characters) and the configured storage mode. Check a real save to verify the database. |
| POST | `/api/estimate` | Validated workload in, full recommendation, monthly cost breakdown, scaling rows, mixed plan and break-even data out |
| POST | `/api/scenarios` | JSON containing `name` and `workload`. Returns HTTP 201, ID, timestamp and `url`. |
| GET | `/api/scenarios/{id}` | Restores one saved workload, or HTTP 404 for an unknown UUID |
| GET | `/scenario/{id}` | Shareable UI for that saved snapshot |

Use `Content-Type: application/json`. Example for `POST /api/estimate` follows.

```json
{
  "users": 100,
  "storageGB": 120,
  "dataOutGB": 240,
  "size": "small",
  "osControl": false,
  "onCampus": false,
  "community": false,
  "traffic": [19,14,9,8,10,24,55,135,260,350,410,370,275,225,315,390,350,215,145,115,90,70,52,31]
}
```

`size` defaults to `small` and `community` to `false`. Traffic requires exactly 24 numbers between 0 and 1,000,000. Users must be a positive integer no greater than 10,000,000. Storage and data out accept 0 to 10,000,000 GB. Invalid input returns HTTP 400. A storage failure returns HTTP 503. Monetary fields are INR rounded to two decimal places.

The response's `costs.demand` contains the following fields for the example.

```json
{"label":"On-demand IaaS","compute":8160,"storage":240,"transfer":1200,"total":9600}
```

## 7. Important links

| Item | Location |
| --- | --- |
| Live demo | Pending Vercel deployment |
| Health endpoint | Production domain followed by `/health` |
| Source | [Manish5227/CloudWise](https://github.com/Manish5227/CloudWise) |
| Video | Pending upload to an accessible Drive or unlisted YouTube link |

Evaluator access is public. No username or password is required.

## 8. Declaration

This is an individual assessment. ChatGPT (Codex) assisted with reading the brief, designing and writing the implementation, testing, documentation, architecture diagram and demo preparation. The student must review the implementation, disclose the actual assistance received and personally attest to authorship and understanding only if accurate.
