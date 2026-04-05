# Zorvyn Finance Dashboard

Frontend-only finance dashboard assignment built with Next.js App Router, TypeScript, and Tailwind CSS.

## Project Scope

- This project is intentionally **not backend-dependent**.
- Data is seeded in code and persisted in browser `localStorage`.
- There are no API routes, database calls, or server-side data dependencies.

## Tech Stack

- Next.js 16 (App Router)
- React 19
- TypeScript
- Tailwind CSS 4
- `react-hot-toast` for action feedback

## Why This Tech Stack

This stack was chosen to match the assignment goals: fast delivery, strong type safety, clean UI iteration, and production-ready build output without backend dependency.

- **Next.js (App Router)**: gives a reliable project structure, built-in production build pipeline, and simple deployment path while still working well for a frontend-only assignment.
- **React**: ideal for interactive dashboards with dynamic forms, filters, sorting, role-gated UI actions, and reusable components.
- **TypeScript**: reduces runtime bugs by enforcing strict data contracts for transactions, filters, roles, and derived metrics.
- **Tailwind CSS**: speeds up responsive UI delivery with consistent utility classes while keeping styling maintainable.
- **react-hot-toast**: lightweight feedback system for user actions (save, update, delete, permission errors) without adding heavy UI dependencies.

### Trade-offs Considered

- Global state libraries (Redux/Zustand/Context) were intentionally skipped because this is a single-page, local-first app; `useState` + `useMemo` kept the solution simpler and easier to reason about.
- No backend/database was added to respect the assignment constraint ("not backend dependent"); persistence is handled via browser `localStorage`.
- Charting was implemented with native SVG instead of a chart library to avoid extra dependencies and keep behavior fully controlled.

## Getting Started

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Production Commands

```bash
npm run build
npm run start
```

`npm run build` and `npm run start` were validated successfully in this repository on **April 5, 2026**.

## Available Scripts

- `npm run dev` - start development server
- `npm run build` - create optimized production build
- `npm run start` - run production server from `.next`
- `npm run lint` - run ESLint checks

## Implemented Features

### Dashboard KPIs

- Net Balance
- This Month Income
- This Month Expense
- **Expense Ratio** (expense-to-income percentage)

### Transactions

- Search by description or category
- Filter by transaction type and category
- Sort by newest, oldest, highest amount, lowest amount
- Create and edit transactions
- Delete transactions (admin only)
- Export currently filtered results to CSV or JSON

### Role-Based UI

- `Viewer`: read-only experience
- `Analyst`: add/edit transactions and export data
- `Admin`: full access including delete and monthly budget updates

### Insights and Visualization

- Monthly cashflow chart (income vs expense, last 6 months)
- Expense composition by top categories
- Budget variance and supporting analytical signals

### UX

- Responsive layout for mobile/tablet/desktop
- Light/Dark theme toggle
- Toast notifications for successful and blocked actions
- Subtle motion and hover transitions

## Data and State Model

- Core types and finance utilities live in `src/lib/finance.ts`.
- App state is managed client-side in `src/app/page.tsx` via `useState`.
- Derived datasets and KPIs use memoized selectors (`useMemo`).
- Persistence uses `safeStorageRead` / `safeStorageWrite` with defensive merging through `mergeStoredState`.

## Repository Layout

```text
finance-dashboard/
|-- src/
|   |-- app/
|   |   |-- favicon.ico            # App favicon
|   |   |-- globals.css            # Theme tokens, shared UI styles, animations
|   |   |-- layout.tsx             # Root layout + metadata + font setup
|   |   `-- page.tsx               # Main dashboard UI and interactions
|   `-- lib/
|       `-- finance.ts             # Domain types, seed data, selectors, helpers, exports, storage logic
|-- public/                        # Static assets
|-- package.json                   # Scripts + dependencies
|-- tsconfig.json                  # TypeScript config
|-- next.config.ts                 # Next.js configuration
|-- eslint.config.mjs              # ESLint config
|-- postcss.config.mjs             # PostCSS/Tailwind integration
`-- README.md
```

## Assumptions and Constraints

- Currency is displayed in INR (`en-IN` locale formatting).
- Budget tracking compares current month expense against configured monthly budget.
- Delete permission is restricted to admin by design.
- This is a frontend implementation; persistence is browser-local only.
