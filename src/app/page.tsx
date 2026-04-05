"use client";

import {
  FormEvent,
  type MouseEvent as ReactMouseEvent,
  useEffect,
  useMemo,
  useState,
} from "react";
import toast, { Toaster } from "react-hot-toast";
import {
  calcPercentDelta,
  createCsv,
  createJson,
  computeSummary,
  filterAndSortTransactions,
  formatCurrency,
  getCategories,
  getCategorySpending,
  getMonthlyCashflow,
  getMonthStats,
  initialFinanceState,
  mergeStoredState,
  monthKeyFromDate,
  ROLE_CONFIG,
  safeStorageRead,
  safeStorageWrite,
  SortMode,
  ThemeMode,
  Transaction,
  TransactionType,
  UserRole,
} from "@/lib/finance";
import type { MonthlyCashflow } from "@/lib/finance";

type DraftTransaction = {
  id: string | null;
  date: string;
  description: string;
  category: string;
  type: TransactionType;
  amount: string;
};

const primaryButton =
  "relative z-10 inline-flex items-center justify-center rounded-lg bg-[var(--brand)] px-3 py-2 text-sm font-semibold text-white transition-all duration-200 hover:-translate-y-0.5 hover:bg-[var(--brand-strong)] hover:shadow-md disabled:cursor-not-allowed disabled:opacity-50";
const secondaryButton =
  "relative z-10 inline-flex items-center justify-center rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 py-2 text-sm font-semibold text-[var(--text)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[var(--surface-soft)] hover:shadow-sm disabled:cursor-not-allowed disabled:opacity-50";
const dangerButton =
  "relative z-10 inline-flex items-center justify-center rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-sm font-semibold text-rose-700 transition-all duration-200 hover:-translate-y-0.5 hover:bg-rose-100 hover:shadow-sm disabled:cursor-not-allowed disabled:border-slate-300 disabled:bg-slate-100 disabled:text-slate-500 disabled:opacity-100 dark:border-rose-500/40 dark:bg-rose-500/15 dark:text-rose-100 dark:hover:bg-rose-500/25 dark:disabled:border-slate-600 dark:disabled:bg-slate-800 dark:disabled:text-slate-400";
const inputClass =
  "field w-full rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--text)] outline-none transition-all duration-200 placeholder:text-[var(--text-dim)] focus:border-[var(--brand)] focus:ring-2 focus:ring-[var(--brand-soft)]";

const defaultDraft = (): DraftTransaction => ({
  id: null,
  date: new Date().toISOString().slice(0, 10),
  description: "",
  category: "",
  type: "expense",
  amount: "",
});

const bootstrapState = () => mergeStoredState(initialFinanceState, safeStorageRead());

const formatDate = (date: string): string =>
  new Date(`${date}T00:00:00`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

const formatDelta = (value: number | null): string =>
  value === null ? "N/A" : `${value > 0 ? "+" : ""}${value}%`;

const triggerDownload = (name: string, type: string, content: string): void => {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  URL.revokeObjectURL(url);
};

export default function Home() {
  const [state, setState] = useState(bootstrapState);
  const [draft, setDraft] = useState<DraftTransaction>(defaultDraft());
  const [budgetDraft, setBudgetDraft] = useState(() => String(state.budget));
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    document.documentElement.dataset.theme = state.theme;
  }, [state.theme]);

  useEffect(() => {
    safeStorageWrite(state);
  }, [state]);

  const permissions = ROLE_CONFIG[state.role];
  const categories = useMemo(() => getCategories(state.transactions), [state.transactions]);
  const visibleTx = useMemo(
    () => filterAndSortTransactions(state.transactions, state.filters),
    [state.transactions, state.filters],
  );
  const summary = useMemo(() => computeSummary(state.transactions), [state.transactions]);
  const categorySpend = useMemo(
    () => getCategorySpending(state.transactions),
    [state.transactions],
  );
  const monthlyCashflow = useMemo(
    () => getMonthlyCashflow(state.transactions, 6),
    [state.transactions],
  );

  const now = new Date();
  const currentMonthKey = monthKeyFromDate(now);
  const previousMonthKey = monthKeyFromDate(
    new Date(now.getFullYear(), now.getMonth() - 1, 1),
  );
  const currentMonth = useMemo(
    () => getMonthStats(state.transactions, currentMonthKey),
    [state.transactions, currentMonthKey],
  );
  const previousMonth = useMemo(
    () => getMonthStats(state.transactions, previousMonthKey),
    [state.transactions, previousMonthKey],
  );

  const incomeDelta = calcPercentDelta(currentMonth.income, previousMonth.income);
  const expenseDelta = calcPercentDelta(currentMonth.expense, previousMonth.expense);
  const netDelta = calcPercentDelta(currentMonth.net, previousMonth.net);
  const expenseRatio =
    summary.totalIncome > 0
      ? Number(((summary.totalExpense / summary.totalIncome) * 100).toFixed(1))
      : 0;
  const topCategoryShare = categorySpend[0]?.percent ?? 0;
  const averageMonthlyNet =
    monthlyCashflow.length > 0
      ? monthlyCashflow.reduce((sum, row) => sum + row.net, 0) / monthlyCashflow.length
      : 0;
  const monthlyBudgetDelta = state.budget - currentMonth.expense;
  const maxCategory = categorySpend[0]?.amount ?? 1;

  const notifySuccess = (message: string): void => {
    toast.success(message);
  };

  const notifyError = (message: string): void => {
    toast.error(message);
  };

  const updateFilters = (next: Partial<(typeof state)["filters"]>): void => {
    setState((prev) => ({ ...prev, filters: { ...prev.filters, ...next } }));
  };

  const allowed = (key: keyof typeof permissions, message: string): boolean => {
    if (permissions[key]) return true;
    notifyError(message);
    return false;
  };

  const openCreate = (): void => {
    if (!allowed("canAdd", "Current role cannot add transactions.")) return;
    setDraft(defaultDraft());
    setShowForm(true);
  };

  const openEdit = (tx: Transaction): void => {
    if (!allowed("canEdit", "Current role cannot edit transactions.")) return;
    setDraft({ ...tx, amount: String(tx.amount) });
    setShowForm(true);
  };

  const closeForm = (): void => {
    setShowForm(false);
    setDraft(defaultDraft());
  };

  const submitTransaction = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    const amount = Number.parseFloat(draft.amount);

    if (Number.isNaN(amount) || amount <= 0) {
      notifyError("Enter an amount greater than 0.");
      return;
    }

    if (draft.id && !allowed("canEdit", "Current role cannot edit transactions.")) return;
    if (!draft.id && !allowed("canAdd", "Current role cannot add transactions.")) return;

    const transaction: Transaction = {
      id: draft.id ?? `tx-${Date.now()}`,
      date: draft.date,
      description: draft.description.trim(),
      category: draft.category.trim(),
      type: draft.type,
      amount: Number(amount.toFixed(2)),
    };

    setState((prev) => ({
      ...prev,
      transactions: draft.id
        ? prev.transactions.map((item) => (item.id === draft.id ? transaction : item))
        : [transaction, ...prev.transactions],
    }));

    notifySuccess(draft.id ? "Transaction updated." : "Transaction added.");
    closeForm();
  };

  const removeTransaction = (id: string): void => {
    if (!allowed("canDelete", "Only admin can delete transactions.")) return;
    setState((prev) => ({
      ...prev,
      transactions: prev.transactions.filter((tx) => tx.id !== id),
    }));
    notifySuccess("Transaction deleted.");
  };

  const exportTransactions = (format: "csv" | "json"): void => {
    if (!allowed("canExport", "Current role cannot export data.")) return;
    const dateStamp = new Date().toISOString().slice(0, 10);
    if (format === "csv") {
      triggerDownload(
        `transactions-${dateStamp}.csv`,
        "text/csv;charset=utf-8",
        createCsv(visibleTx),
      );
    } else {
      triggerDownload(
        `transactions-${dateStamp}.json`,
        "application/json;charset=utf-8",
        createJson(visibleTx),
      );
    }
    notifySuccess(`Exported ${visibleTx.length} transactions.`);
  };

  const saveBudget = (): void => {
    if (!allowed("canSetBudget", "Only admin can update budget.")) return;
    const parsed = Number.parseFloat(budgetDraft);
    if (Number.isNaN(parsed) || parsed < 0) {
      notifyError("Enter a valid budget.");
      return;
    }
    setState((prev) => ({ ...prev, budget: Number(parsed.toFixed(2)) }));
    notifySuccess("Budget updated.");
  };

  const setRole = (role: UserRole): void => {
    setState((prev) => ({ ...prev, role }));
    notifySuccess(`Switched to ${ROLE_CONFIG[role].label}.`);
  };

  const setTheme = (theme: ThemeMode): void => {
    setState((prev) => ({ ...prev, theme }));
  };

  return (
    <main className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <Toaster
        position="bottom-right"
        gutter={10}
        toastOptions={{
          duration: 2200,
          style: {
            background: "var(--surface)",
            color: "var(--text)",
            border: "1px solid var(--line)",
            boxShadow: "0 10px 28px rgba(15,23,42,0.16)",
            zIndex: 9999,
          },
          success: {
            iconTheme: {
              primary: "#16a34a",
              secondary: "#ecfdf5",
            },
          },
          error: {
            iconTheme: {
              primary: "#dc2626",
              secondary: "#fef2f2",
            },
          },
        }}
      />

      <div className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6 lg:px-8">
        <header className="card-surface mb-6">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-[var(--text-dim)]">
                ZORVYN FINANCE PLATFORM
              </p>
              <h1 className="mt-1 font-[var(--font-heading)] text-3xl leading-tight">
                Executive Dashboard
              </h1>
              <p className="mt-1 text-sm text-[var(--text-muted)]">
                Real-time summary, transaction operations, and role-based controls.
              </p>
            </div>

            <div className="relative z-20 flex flex-wrap items-center gap-2">
              <select
                value={state.role}
                onChange={(e) => setRole(e.target.value as UserRole)}
                className={inputClass}
              >
                <option value="viewer">Viewer</option>
                <option value="analyst">Analyst</option>
                <option value="admin">Admin</option>
              </select>
              <button
                type="button"
                onClick={() => setTheme(state.theme === "light" ? "dark" : "light")}
                className={secondaryButton}
              >
                {state.theme === "light" ? "Dark Mode" : "Light Mode"}
              </button>
              <button type="button" onClick={openCreate} className={primaryButton}>
                New Transaction
              </button>
            </div>
          </div>
        </header>

        <section className="grid grid-cols-12 gap-6">
          <div className="col-span-12 space-y-6 xl:col-span-9">
            <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <Metric
                title="Net Balance"
                value={formatCurrency(summary.netBalance)}
                delta={formatDelta(netDelta)}
                positive={summary.netBalance >= 0}
              />
              <Metric
                title="This Month Income"
                value={formatCurrency(currentMonth.income)}
                delta={formatDelta(incomeDelta)}
                positive={currentMonth.income >= previousMonth.income}
              />
              <Metric
                title="This Month Expense"
                value={formatCurrency(currentMonth.expense)}
                delta={formatDelta(expenseDelta)}
                positive={expenseDelta !== null && expenseDelta <= 0}
              />
              <Metric
                title="Expense Ratio"
                value={`${expenseRatio}%`}
                delta={`${monthlyBudgetDelta >= 0 ? "Under" : "Over"} budget`}
                positive={monthlyBudgetDelta >= 0}
              />
            </section>

            <section className="grid gap-4 lg:grid-cols-2">
              <article className="card-surface">
                <h2 className="section-title">Monthly Cashflow</h2>
                <p className="section-caption">
                  Interactive line chart with pointer tooltip and animated vectors.
                </p>
                <CashflowChart data={monthlyCashflow} />
              </article>

              <article className="card-surface">
                <h2 className="section-title">Spending Composition</h2>
                <p className="section-caption">Top expense categories this period.</p>
                <div className="mt-4 space-y-3">
                  {categorySpend.map((row) => (
                    <div key={row.category}>
                      <div className="mb-1 flex items-center justify-between text-xs">
                        <span>{row.category}</span>
                        <span>
                          {formatCurrency(row.amount)} ({row.percent}%)
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-[var(--surface-soft)]">
                        <div
                          className="h-2 rounded-full bg-gradient-to-r from-[var(--chart-expense)] to-[var(--brand)] transition-all duration-300"
                          style={{
                            width: `${Math.max((row.amount / maxCategory) * 100, 12)}%`,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </article>
            </section>

            <section className="card-surface">
              <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
                <div>
                  <h2 className="section-title">Transactions</h2>
                  <p className="section-caption">{visibleTx.length} records in current view</p>
                </div>

                <div className="relative z-20 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => exportTransactions("csv")}
                    className={secondaryButton}
                    disabled={!permissions.canExport}
                  >
                    Export CSV
                  </button>
                  <button
                    type="button"
                    onClick={() => exportTransactions("json")}
                    className={secondaryButton}
                    disabled={!permissions.canExport}
                  >
                    Export JSON
                  </button>
                </div>
              </div>

              <div className="mb-3 grid gap-2 md:grid-cols-2 xl:grid-cols-4">
                <input
                  value={state.filters.query}
                  onChange={(e) => updateFilters({ query: e.target.value })}
                  placeholder="Search description/category"
                  className={inputClass}
                />
                <select
                  value={state.filters.type}
                  onChange={(e) =>
                    updateFilters({ type: e.target.value as "all" | TransactionType })
                  }
                  className={inputClass}
                >
                  <option value="all">All Types</option>
                  <option value="income">Income</option>
                  <option value="expense">Expense</option>
                </select>
                <select
                  value={state.filters.category}
                  onChange={(e) => updateFilters({ category: e.target.value })}
                  className={inputClass}
                >
                  <option value="all">All Categories</option>
                  {categories.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
                <select
                  value={state.filters.sort}
                  onChange={(e) => updateFilters({ sort: e.target.value as SortMode })}
                  className={inputClass}
                >
                  <option value="newest">Newest First</option>
                  <option value="oldest">Oldest First</option>
                  <option value="highest">Amount High-Low</option>
                  <option value="lowest">Amount Low-High</option>
                </select>
              </div>

              {showForm && (
                <form
                  onSubmit={submitTransaction}
                  className="mb-3 grid gap-2 rounded-lg border border-[var(--line)] bg-[var(--surface-soft)] p-3 md:grid-cols-2 xl:grid-cols-6"
                >
                  <input
                    type="date"
                    required
                    value={draft.date}
                    onChange={(e) => setDraft((prev) => ({ ...prev, date: e.target.value }))}
                    className={inputClass}
                  />
                  <input
                    type="text"
                    required
                    placeholder="Description"
                    maxLength={60}
                    value={draft.description}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, description: e.target.value }))
                    }
                    className={inputClass}
                  />
                  <input
                    type="text"
                    required
                    placeholder="Category"
                    maxLength={40}
                    value={draft.category}
                    onChange={(e) => setDraft((prev) => ({ ...prev, category: e.target.value }))}
                    className={inputClass}
                  />
                  <select
                    value={draft.type}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        type: e.target.value as TransactionType,
                      }))
                    }
                    className={inputClass}
                  >
                    <option value="expense">Expense</option>
                    <option value="income">Income</option>
                  </select>
                  <input
                    type="number"
                    required
                    min="0.01"
                    step="0.01"
                    placeholder="Amount"
                    value={draft.amount}
                    onChange={(e) => setDraft((prev) => ({ ...prev, amount: e.target.value }))}
                    className={inputClass}
                  />
                  <div className="relative z-20 flex gap-2">
                    <button type="submit" className={primaryButton}>
                      {draft.id ? "Update" : "Save"}
                    </button>
                    <button type="button" onClick={closeForm} className={secondaryButton}>
                      Cancel
                    </button>
                  </div>
                </form>
              )}

              <div className="overflow-x-auto rounded-lg border border-[var(--line)]">
                <table className="min-w-full text-sm">
                  <thead className="bg-[var(--surface-soft)] text-left text-xs uppercase tracking-wide text-[var(--text-dim)]">
                    <tr>
                      <th className="px-3 py-3">Date</th>
                      <th className="px-3 py-3">Description</th>
                      <th className="px-3 py-3">Category</th>
                      <th className="px-3 py-3">Type</th>
                      <th className="px-3 py-3 text-right">Amount</th>
                      <th className="px-3 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleTx.length === 0 && (
                      <tr>
                        <td colSpan={6} className="px-3 py-7 text-center text-[var(--text-dim)]">
                          No transactions found for current filters.
                        </td>
                      </tr>
                    )}
                    {visibleTx.map((tx) => (
                      <tr
                        key={tx.id}
                        className="border-t border-[var(--line)] transition-colors duration-200 hover:bg-[var(--surface-soft)]"
                      >
                        <td className="px-3 py-3">{formatDate(tx.date)}</td>
                        <td className="px-3 py-3">{tx.description}</td>
                        <td className="px-3 py-3">{tx.category}</td>
                        <td className="px-3 py-3">
                          <span
                            className={`rounded-full px-2 py-1 text-xs font-semibold ${
                              tx.type === "income"
                                ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-600/25 dark:text-emerald-100"
                                : "bg-rose-100 text-rose-700 dark:bg-rose-600/25 dark:text-rose-100"
                            }`}
                          >
                            {tx.type}
                          </span>
                        </td>
                        <td className="px-3 py-3 text-right font-semibold">
                          {formatCurrency(tx.amount)}
                        </td>
                        <td className="px-3 py-3">
                          <div className="relative z-20 flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => openEdit(tx)}
                              disabled={!permissions.canEdit}
                              className={secondaryButton}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => removeTransaction(tx.id)}
                              disabled={!permissions.canDelete}
                              className={dangerButton}
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>

          <aside className="col-span-12 space-y-4 xl:col-span-3">
            <section className="card-surface">
              <h2 className="section-title">Control Center</h2>
              <p className="section-caption">Role: {ROLE_CONFIG[state.role].label}</p>
              <div className="mt-3 space-y-2 text-sm text-[var(--text-muted)]">
                <p>
                  Add / Edit: {permissions.canAdd && permissions.canEdit ? "Enabled" : "Restricted"}
                </p>
                <p>Delete: {permissions.canDelete ? "Enabled" : "Restricted"}</p>
                <p>Export: {permissions.canExport ? "Enabled" : "Restricted"}</p>
              </div>
              <div className="mt-4 space-y-2">
                <label className="text-xs uppercase tracking-wide text-[var(--text-dim)]">
                  Monthly Budget
                </label>
                <input
                  type="number"
                  min="0"
                  value={budgetDraft}
                  onChange={(e) => setBudgetDraft(e.target.value)}
                  className={inputClass}
                  disabled={!permissions.canSetBudget}
                />
                <button
                  type="button"
                  onClick={saveBudget}
                  disabled={!permissions.canSetBudget}
                  className={`${primaryButton} w-full`}
                >
                  Save Budget
                </button>
              </div>
            </section>

            <section className="card-surface">
              <h2 className="section-title">Analytical Signals</h2>
              <div className="mt-3 space-y-2 text-sm">
                <Signal label="Average Monthly Net" value={formatCurrency(averageMonthlyNet)} />
                <Signal label="Top Category Share" value={`${topCategoryShare}%`} />
                <Signal label="Current Month Net" value={formatCurrency(currentMonth.net)} />
                <Signal label="Budget Variance" value={formatCurrency(monthlyBudgetDelta)} />
              </div>
            </section>

            <section className="card-surface">
              <h2 className="section-title">Recent Activity</h2>
              <div className="mt-3 space-y-2">
                {state.transactions.slice(0, 5).map((tx) => (
                  <div
                    key={tx.id}
                    className="rounded-lg border border-[var(--line)] bg-[var(--surface-soft)] p-2 text-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm"
                  >
                    <p className="font-semibold">{tx.description}</p>
                    <p className="text-[var(--text-dim)]">
                      {tx.category} | {formatDate(tx.date)}
                    </p>
                    <p className="mt-1 font-semibold">{formatCurrency(tx.amount)}</p>
                  </div>
                ))}
              </div>
            </section>
          </aside>
        </section>
      </div>
    </main>
  );
}

function CashflowChart({ data }: { data: MonthlyCashflow[] }) {
  const [hover, setHover] = useState<{
    index: number;
    pointerX: number;
    pointerY: number;
  } | null>(null);

  if (data.length === 0) {
    return (
      <div className="mt-4 rounded-lg border border-[var(--line)] bg-[var(--surface-soft)] p-4 text-sm text-[var(--text-dim)]">
        No cashflow data available.
      </div>
    );
  }

  const width = 700;
  const height = 280;
  const padding = { top: 18, right: 16, bottom: 38, left: 54 };
  const plotWidth = width - padding.left - padding.right;
  const plotHeight = height - padding.top - padding.bottom;
  const step = data.length > 1 ? plotWidth / (data.length - 1) : plotWidth;

  const xFor = (index: number): number => padding.left + index * step;
  const maxValue = Math.max(...data.flatMap((row) => [row.income, row.expense]), 1);
  const yFor = (value: number): number =>
    padding.top + plotHeight - (value / maxValue) * plotHeight;

  const incomePoints = data.map((row, index) => ({
    x: xFor(index),
    y: yFor(row.income),
  }));
  const expensePoints = data.map((row, index) => ({
    x: xFor(index),
    y: yFor(row.expense),
  }));

  const incomePath = toSmoothPath(incomePoints);
  const expensePath = toSmoothPath(expensePoints);

  const tickValues = [1, 0.75, 0.5, 0.25, 0].map((ratio) =>
    Number((maxValue * ratio).toFixed(0)),
  );
  const compactNumber = new Intl.NumberFormat("en-IN", {
    notation: "compact",
    maximumFractionDigits: 1,
  });
  const compactRupee = (value: number): string => `\u20B9${compactNumber.format(value)}`;

  const handleMove = (event: ReactMouseEvent<SVGSVGElement>): void => {
    const rect = event.currentTarget.getBoundingClientRect();
    const localX = event.clientX - rect.left;
    const localY = event.clientY - rect.top;
    const viewBoxX = (localX / rect.width) * width;
    const viewBoxY = (localY / rect.height) * height;
    const rawIndex = Math.round((viewBoxX - padding.left) / step);
    const index = Math.max(0, Math.min(data.length - 1, rawIndex));

    setHover({
      index,
      pointerX: viewBoxX,
      pointerY: viewBoxY,
    });
  };

  const hoverMonth = hover ? data[hover.index] : null;
  const hoverIncome = hover ? incomePoints[hover.index] : null;
  const hoverExpense = hover ? expensePoints[hover.index] : null;
  const tooltipLeft = hover
    ? Math.min(Math.max((hover.pointerX / width) * 100, 14), 86)
    : 50;
  const tooltipTop = hover
    ? Math.min(Math.max((hover.pointerY / height) * 100 - 16, 6), 74)
    : 20;

  return (
    <div className="relative mt-4">
      <div className="mb-3 flex flex-wrap items-center gap-3 text-xs text-[var(--text-dim)]">
        <span className="inline-flex items-center gap-1">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-[var(--chart-income)]" />
          Income trend
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-[var(--chart-expense)]" />
          Expense trend
        </span>
      </div>

      <div className="relative rounded-lg border border-[var(--line)] bg-[var(--surface-soft)] p-2 transition-all duration-300 hover:shadow-sm">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-[240px] w-full"
          role="img"
          aria-label="Monthly cashflow line chart with pointer tooltip"
          onMouseMove={handleMove}
          onMouseLeave={() => setHover(null)}
        >
          <defs>
            <linearGradient id="income-area" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--chart-income)" stopOpacity="0.25" />
              <stop offset="100%" stopColor="var(--chart-income)" stopOpacity="0.02" />
            </linearGradient>
            <linearGradient id="expense-area" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--chart-expense)" stopOpacity="0.22" />
              <stop offset="100%" stopColor="var(--chart-expense)" stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {tickValues.map((tick) => {
            const y = yFor(tick);
            return (
              <g key={tick}>
                <line
                  x1={padding.left}
                  y1={y}
                  x2={width - padding.right}
                  y2={y}
                  stroke="var(--line)"
                  strokeWidth={0.9}
                />
                <text
                  x={padding.left - 8}
                  y={y + 4}
                  textAnchor="end"
                  fontSize="10"
                  fill="var(--text-dim)"
                >
                  {compactRupee(tick)}
                </text>
              </g>
            );
          })}

          <path
            d={`${incomePath} L ${xFor(data.length - 1)} ${yFor(0)} L ${xFor(0)} ${yFor(0)} Z`}
            fill="url(#income-area)"
          />
          <path
            d={`${expensePath} L ${xFor(data.length - 1)} ${yFor(0)} L ${xFor(0)} ${yFor(0)} Z`}
            fill="url(#expense-area)"
          />

          <path
            d={incomePath}
            className="chart-line chart-line-income"
            fill="none"
            stroke="var(--chart-income)"
            pathLength={1}
          />
          <path
            d={expensePath}
            className="chart-line chart-line-expense"
            fill="none"
            stroke="var(--chart-expense)"
            pathLength={1}
          />

          {data.map((row, index) => (
            <text
              key={row.monthKey}
              x={xFor(index)}
              y={height - 10}
              textAnchor="middle"
              fontSize="11"
              fill="var(--text-dim)"
            >
              {row.monthLabel}
            </text>
          ))}

          {hover && (
            <line
              x1={hover.pointerX}
              y1={padding.top}
              x2={hover.pointerX}
              y2={height - padding.bottom}
              stroke="var(--line)"
              strokeDasharray="4 4"
              strokeWidth={1}
            />
          )}

          {hoverIncome && (
            <circle
              cx={hoverIncome.x}
              cy={hoverIncome.y}
              r={5}
              className="chart-point"
              fill="var(--chart-income)"
            />
          )}
          {hoverExpense && (
            <circle
              cx={hoverExpense.x}
              cy={hoverExpense.y}
              r={5}
              className="chart-point"
              fill="var(--chart-expense)"
            />
          )}
        </svg>

        {hoverMonth && (
          <div
            className="pointer-events-none absolute z-30 rounded-lg border border-[var(--line)] bg-[var(--surface)]/95 px-3 py-2 text-xs shadow-xl backdrop-blur-sm transition-all duration-150"
            style={{
              left: `${tooltipLeft}%`,
              top: `${tooltipTop}%`,
              transform: "translate(-50%, -100%)",
            }}
          >
            <p className="font-semibold text-[var(--text)]">{hoverMonth.monthLabel}</p>
            <p className="mt-0.5 text-[var(--text-muted)]">
              Income: {formatCurrency(hoverMonth.income)}
            </p>
            <p className="text-[var(--text-muted)]">
              Expense: {formatCurrency(hoverMonth.expense)}
            </p>
            <p className="text-[var(--text-muted)]">Net: {formatCurrency(hoverMonth.net)}</p>
          </div>
        )}
      </div>
    </div>
  );
}

function toSmoothPath(points: Array<{ x: number; y: number }>): string {
  if (points.length === 0) return "";
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;

  let path = `M ${points[0].x} ${points[0].y}`;
  for (let i = 1; i < points.length; i += 1) {
    const previous = points[i - 1];
    const current = points[i];
    const midX = (previous.x + current.x) / 2;
    path += ` C ${midX} ${previous.y}, ${midX} ${current.y}, ${current.x} ${current.y}`;
  }
  return path;
}

function Metric({
  title,
  value,
  delta,
  positive,
}: {
  title: string;
  value: string;
  delta: string;
  positive: boolean;
}) {
  return (
    <article className="card-surface">
      <p className="text-xs uppercase tracking-wide text-[var(--text-dim)]">{title}</p>
      <p className="mt-2 text-2xl font-bold text-[var(--text)]">{value}</p>
      <p
        className={`mt-1 text-xs font-semibold ${
          positive ? "text-emerald-500 dark:text-emerald-300" : "text-rose-500 dark:text-rose-300"
        }`}
      >
        {delta}
      </p>
    </article>
  );
}

function Signal({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between rounded-lg border border-[var(--line)] bg-[var(--surface-soft)] px-3 py-2 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm">
      <span className="text-[var(--text-muted)]">{label}</span>
      <span className="font-semibold">{value}</span>
    </div>
  );
}
