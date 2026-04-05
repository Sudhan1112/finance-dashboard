export type UserRole = "viewer" | "analyst" | "admin";
export type TransactionType = "income" | "expense";
export type SortMode = "newest" | "oldest" | "highest" | "lowest";
export type ThemeMode = "light" | "dark";

export interface Transaction {
  id: string;
  date: string;
  description: string;
  category: string;
  type: TransactionType;
  amount: number;
}

export interface Filters {
  query: string;
  type: "all" | TransactionType;
  category: string;
  sort: SortMode;
}

export interface FinanceState {
  role: UserRole;
  theme: ThemeMode;
  budget: number;
  filters: Filters;
  transactions: Transaction[];
}

export interface RoleConfig {
  label: string;
  canAdd: boolean;
  canEdit: boolean;
  canDelete: boolean;
  canExport: boolean;
  canSetBudget: boolean;
}

export interface SummaryMetrics {
  totalIncome: number;
  totalExpense: number;
  netBalance: number;
  savingsRate: number;
  averageExpense: number;
}

export interface MonthlyCashflow {
  monthKey: string;
  monthLabel: string;
  income: number;
  expense: number;
  net: number;
}

export interface MonthStats {
  income: number;
  expense: number;
  net: number;
}

export const STORAGE_KEY = "zorvyn-finance-dashboard-v1";

export const ROLE_CONFIG: Record<UserRole, RoleConfig> = {
  viewer: {
    label: "Viewer",
    canAdd: false,
    canEdit: false,
    canDelete: false,
    canExport: false,
    canSetBudget: false,
  },
  analyst: {
    label: "Analyst",
    canAdd: true,
    canEdit: true,
    canDelete: false,
    canExport: true,
    canSetBudget: false,
  },
  admin: {
    label: "Admin",
    canAdd: true,
    canEdit: true,
    canDelete: true,
    canExport: true,
    canSetBudget: true,
  },
};

const seedTransactions: Transaction[] = [
  {
    id: "tx-001",
    date: "2026-03-29",
    description: "Monthly salary",
    category: "Salary",
    type: "income",
    amount: 5100,
  },
  {
    id: "tx-002",
    date: "2026-03-28",
    description: "Apartment rent",
    category: "Rent",
    type: "expense",
    amount: 1450,
  },
  {
    id: "tx-003",
    date: "2026-03-26",
    description: "Freelance landing page",
    category: "Freelance",
    type: "income",
    amount: 820,
  },
  {
    id: "tx-004",
    date: "2026-03-25",
    description: "Groceries and household",
    category: "Groceries",
    type: "expense",
    amount: 248.8,
  },
  {
    id: "tx-005",
    date: "2026-03-21",
    description: "Mutual fund SIP",
    category: "Investments",
    type: "expense",
    amount: 500,
  },
  {
    id: "tx-006",
    date: "2026-03-18",
    description: "Utilities bill",
    category: "Utilities",
    type: "expense",
    amount: 141.75,
  },
  {
    id: "tx-007",
    date: "2026-02-28",
    description: "Monthly salary",
    category: "Salary",
    type: "income",
    amount: 5100,
  },
  {
    id: "tx-008",
    date: "2026-02-22",
    description: "Dining and weekend spend",
    category: "Lifestyle",
    type: "expense",
    amount: 189.6,
  },
  {
    id: "tx-009",
    date: "2026-02-11",
    description: "Taxi and metro",
    category: "Transport",
    type: "expense",
    amount: 76.5,
  },
  {
    id: "tx-010",
    date: "2026-01-30",
    description: "Annual bonus",
    category: "Bonus",
    type: "income",
    amount: 1400,
  },
  {
    id: "tx-011",
    date: "2026-01-17",
    description: "Medical appointment",
    category: "Health",
    type: "expense",
    amount: 120,
  },
  {
    id: "tx-012",
    date: "2025-12-30",
    description: "Year-end travel booking",
    category: "Travel",
    type: "expense",
    amount: 670,
  },
];

export const initialFinanceState: FinanceState = {
  role: "analyst",
  theme: "light",
  budget: 3000,
  filters: {
    query: "",
    type: "all",
    category: "all",
    sort: "newest",
  },
  transactions: seedTransactions,
};

export const currencyFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2,
});

export function formatCurrency(value: number): string {
  return currencyFormatter.format(value);
}

export function parseAmount(value: number): number {
  return Number(value.toFixed(2));
}

export function computeSummary(transactions: Transaction[]): SummaryMetrics {
  const totalIncome = transactions
    .filter((tx) => tx.type === "income")
    .reduce((sum, tx) => sum + tx.amount, 0);

  const totalExpense = transactions
    .filter((tx) => tx.type === "expense")
    .reduce((sum, tx) => sum + tx.amount, 0);

  const netBalance = totalIncome - totalExpense;
  const savingsRate = totalIncome > 0 ? (netBalance / totalIncome) * 100 : 0;
  const expenseTx = transactions.filter((tx) => tx.type === "expense");
  const averageExpense =
    expenseTx.length > 0 ? totalExpense / expenseTx.length : 0;

  return {
    totalIncome: parseAmount(totalIncome),
    totalExpense: parseAmount(totalExpense),
    netBalance: parseAmount(netBalance),
    savingsRate: Number(savingsRate.toFixed(1)),
    averageExpense: parseAmount(averageExpense),
  };
}

export function getCategories(transactions: Transaction[]): string[] {
  return Array.from(new Set(transactions.map((tx) => tx.category))).sort();
}

export function filterAndSortTransactions(
  transactions: Transaction[],
  filters: Filters,
): Transaction[] {
  const normalizedQuery = filters.query.trim().toLowerCase();

  const filtered = transactions.filter((tx) => {
    const matchesQuery =
      normalizedQuery.length === 0 ||
      tx.description.toLowerCase().includes(normalizedQuery) ||
      tx.category.toLowerCase().includes(normalizedQuery);

    const matchesType = filters.type === "all" || tx.type === filters.type;
    const matchesCategory =
      filters.category === "all" || tx.category === filters.category;

    return matchesQuery && matchesType && matchesCategory;
  });

  return filtered.sort((a, b) => {
    switch (filters.sort) {
      case "oldest":
        return new Date(a.date).getTime() - new Date(b.date).getTime();
      case "highest":
        return b.amount - a.amount;
      case "lowest":
        return a.amount - b.amount;
      case "newest":
      default:
        return new Date(b.date).getTime() - new Date(a.date).getTime();
    }
  });
}

export function getCategorySpending(transactions: Transaction[]): Array<{
  category: string;
  amount: number;
  percent: number;
}> {
  const expenseTx = transactions.filter((tx) => tx.type === "expense");
  const total = expenseTx.reduce((sum, tx) => sum + tx.amount, 0);

  const grouped = expenseTx.reduce<Record<string, number>>((acc, tx) => {
    acc[tx.category] = (acc[tx.category] ?? 0) + tx.amount;
    return acc;
  }, {});

  return Object.entries(grouped)
    .map(([category, amount]) => ({
      category,
      amount: parseAmount(amount),
      percent: total > 0 ? Number(((amount / total) * 100).toFixed(1)) : 0,
    }))
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 6);
}

function toMonthKey(date: string): string {
  const parsed = new Date(date);
  const year = parsed.getFullYear();
  const month = String(parsed.getMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
}

function monthLabelFromKey(key: string): string {
  const [year, month] = key.split("-").map(Number);
  return new Date(year, month - 1).toLocaleString("en-US", {
    month: "short",
  });
}

export function monthKeyFromDate(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function getRecentMonthKeys(monthCount = 6): string[] {
  const now = new Date();
  const keys: string[] = [];
  for (let i = monthCount - 1; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    keys.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`);
  }
  return keys;
}

export function getMonthlyExpenses(transactions: Transaction[]): Array<{
  monthKey: string;
  monthLabel: string;
  amount: number;
}> {
  const expenseTx = transactions.filter((tx) => tx.type === "expense");
  const monthKeys = getRecentMonthKeys(6);

  const grouped = expenseTx.reduce<Record<string, number>>((acc, tx) => {
    const monthKey = toMonthKey(tx.date);
    acc[monthKey] = (acc[monthKey] ?? 0) + tx.amount;
    return acc;
  }, {});

  return monthKeys.map((monthKey) => ({
    monthKey,
    monthLabel: monthLabelFromKey(monthKey),
    amount: parseAmount(grouped[monthKey] ?? 0),
  }));
}

export function getMonthlyCashflow(
  transactions: Transaction[],
  monthCount = 6,
): MonthlyCashflow[] {
  const monthKeys = getRecentMonthKeys(monthCount);

  const grouped = transactions.reduce<
    Record<string, { income: number; expense: number }>
  >((acc, tx) => {
    const monthKey = toMonthKey(tx.date);
    if (!acc[monthKey]) {
      acc[monthKey] = { income: 0, expense: 0 };
    }

    if (tx.type === "income") {
      acc[monthKey].income += tx.amount;
    } else {
      acc[monthKey].expense += tx.amount;
    }

    return acc;
  }, {});

  return monthKeys.map((monthKey) => {
    const income = parseAmount(grouped[monthKey]?.income ?? 0);
    const expense = parseAmount(grouped[monthKey]?.expense ?? 0);

    return {
      monthKey,
      monthLabel: monthLabelFromKey(monthKey),
      income,
      expense,
      net: parseAmount(income - expense),
    };
  });
}

export function getMonthStats(
  transactions: Transaction[],
  monthKey: string,
): MonthStats {
  const scoped = transactions.filter((tx) => toMonthKey(tx.date) === monthKey);
  const income = scoped
    .filter((tx) => tx.type === "income")
    .reduce((sum, tx) => sum + tx.amount, 0);
  const expense = scoped
    .filter((tx) => tx.type === "expense")
    .reduce((sum, tx) => sum + tx.amount, 0);

  return {
    income: parseAmount(income),
    expense: parseAmount(expense),
    net: parseAmount(income - expense),
  };
}

export function calcPercentDelta(
  current: number,
  previous: number,
): number | null {
  if (previous === 0) {
    return null;
  }
  return Number((((current - previous) / previous) * 100).toFixed(1));
}

export function getCurrentMonthExpenses(transactions: Transaction[]): number {
  const now = new Date();
  const thisMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  return parseAmount(
    transactions
      .filter((tx) => tx.type === "expense" && toMonthKey(tx.date) === thisMonthKey)
      .reduce((sum, tx) => sum + tx.amount, 0),
  );
}

export function createCsv(transactions: Transaction[]): string {
  const header = ["id", "date", "description", "category", "type", "amount"];
  const rows = transactions.map((tx) => [
    tx.id,
    tx.date,
    `"${tx.description.replaceAll('"', '""')}"`,
    `"${tx.category.replaceAll('"', '""')}"`,
    tx.type,
    tx.amount.toFixed(2),
  ]);
  return [header.join(","), ...rows.map((row) => row.join(","))].join("\n");
}

export function createJson(transactions: Transaction[]): string {
  return JSON.stringify(transactions, null, 2);
}

export function safeStorageRead(): Partial<FinanceState> | null {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<FinanceState>;
    return parsed;
  } catch {
    return null;
  }
}

export function safeStorageWrite(state: FinanceState): void {
  if (typeof window === "undefined") {
    return;
  }

  const payload: Partial<FinanceState> = {
    role: state.role,
    theme: state.theme,
    budget: state.budget,
    transactions: state.transactions,
  };

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage write failures gracefully.
  }
}

export function mergeStoredState(
  base: FinanceState,
  stored: Partial<FinanceState> | null,
): FinanceState {
  if (!stored) return base;

  const validRole: UserRole =
    stored.role === "viewer" || stored.role === "analyst" || stored.role === "admin"
      ? stored.role
      : base.role;

  const validTheme: ThemeMode =
    stored.theme === "light" || stored.theme === "dark" ? stored.theme : base.theme;

  const transactions = Array.isArray(stored.transactions)
    ? stored.transactions.filter(
        (tx): tx is Transaction =>
          typeof tx?.id === "string" &&
          typeof tx?.date === "string" &&
          typeof tx?.description === "string" &&
          typeof tx?.category === "string" &&
          (tx?.type === "income" || tx?.type === "expense") &&
          typeof tx?.amount === "number",
      )
    : base.transactions;

  return {
    ...base,
    role: validRole,
    theme: validTheme,
    budget: typeof stored.budget === "number" ? stored.budget : base.budget,
    transactions,
  };
}
