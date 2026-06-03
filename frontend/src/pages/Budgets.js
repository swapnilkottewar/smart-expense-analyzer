import { useEffect, useMemo, useState } from "react";
import API from "../services/api";

const FALLBACK_CATEGORIES = [
  "Food",
  "Shopping",
  "Travel",
  "Entertainment",
  "Bills",
  "Health",
  "Education",
  "Other",
];

function formatCurrency(value) {
  const amount = Number(value || 0);
  return `INR ${amount.toLocaleString("en-IN", {
    maximumFractionDigits: 0,
  })}`;
}

function createInitialForm() {
  return {
    category: FALLBACK_CATEGORIES[0],
    monthlyLimit: "",
  };
}

function getProgressColor(percentUsed) {
  if (percentUsed >= 100) {
    return "bg-red-500";
  }

  if (percentUsed >= 75) {
    return "bg-amber-400";
  }

  return "bg-emerald-500";
}

function getStatusLabel(status) {
  if (status === "exceeded") {
    return "Exceeded";
  }

  if (status === "warning") {
    return "Warning";
  }

  return "On Track";
}

function getStatusClasses(status) {
  if (status === "exceeded") {
    return "border-red-200 bg-red-50 text-red-700 dark:border-red-900/70 dark:bg-red-950/40 dark:text-red-200";
  }

  if (status === "warning") {
    return "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/70 dark:bg-amber-950/40 dark:text-amber-200";
  }

  return "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/70 dark:bg-emerald-950/40 dark:text-emerald-200";
}

function Budgets() {
  const [budgets, setBudgets] = useState([]);
  const [categories, setCategories] = useState(FALLBACK_CATEGORIES);
  const [form, setForm] = useState(createInitialForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function fetchCategories() {
    try {
      const response = await API.get("/categories");
      const apiCategories = (response.data || [])
        .map((item) => item.category)
        .filter(Boolean);
      const mergedCategories = Array.from(
        new Set([...apiCategories, ...FALLBACK_CATEGORIES])
      );

      setCategories(mergedCategories);
      setForm((current) => ({
        ...current,
        category: current.category || mergedCategories[0] || "",
      }));
    } catch (err) {
      setCategories(FALLBACK_CATEGORIES);
    }
  }

  async function fetchBudgets() {
    setLoading(true);
    setError("");

    try {
      const response = await API.get("/budgets/status");
      setBudgets(response.data || []);
    } catch (err) {
      setError("Unable to load budgets. Check that Flask is running.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchCategories();
    fetchBudgets();
  }, []);

  const totalLimit = useMemo(
    () =>
      budgets.reduce(
        (sum, budget) => sum + Number(budget.monthly_limit || 0),
        0
      ),
    [budgets]
  );

  const totalSpent = useMemo(
    () => budgets.reduce((sum, budget) => sum + Number(budget.spent || 0), 0),
    [budgets]
  );

  function updateForm(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");

    try {
      await API.post("/budgets", {
        category: form.category,
        monthly_limit: Number(form.monthlyLimit),
      });
      setForm((current) => ({ ...current, monthlyLimit: "" }));
      setMessage("Budget saved.");
      await fetchBudgets();
    } catch (err) {
      setError(err.response?.data?.error || "Unable to save budget.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(category) {
    setError("");
    setMessage("");

    try {
      await API.delete(`/budgets/${encodeURIComponent(category)}`);
      setMessage("Budget removed.");
      await fetchBudgets();
    } catch (err) {
      setError(err.response?.data?.error || "Unable to remove budget.");
    }
  }

  return (
    <section className="space-y-6 p-4 sm:p-6 lg:p-8">
      <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-end">
        <div>
          <p className="text-sm font-medium text-emerald-600 dark:text-emerald-400">Budgets</p>
          <h2 className="mt-1 text-2xl font-semibold text-slate-950 dark:text-white sm:text-3xl">
            Budget Goals
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500 dark:text-gray-400">
            Set monthly spending limits per category
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-lg border border-slate-200 bg-white px-4 py-3 shadow-sm dark:border-gray-800 dark:bg-gray-900">
            <p className="text-xs font-semibold uppercase text-slate-500 dark:text-gray-400">
              Monthly Limit
            </p>
            <p className="mt-1 text-lg font-semibold text-slate-950 dark:text-white">
              {formatCurrency(totalLimit)}
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-white px-4 py-3 shadow-sm dark:border-gray-800 dark:bg-gray-900">
            <p className="text-xs font-semibold uppercase text-slate-500 dark:text-gray-400">
              Spent This Month
            </p>
            <p className="mt-1 text-lg font-semibold text-slate-950 dark:text-white">
              {formatCurrency(totalSpent)}
            </p>
          </div>
        </div>
      </div>

      <form
        className="grid gap-4 rounded-lg border border-slate-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900 lg:grid-cols-[1fr_1fr_auto]"
        onSubmit={handleSubmit}
      >
        <div>
          <label
            className="text-sm font-medium text-slate-700 dark:text-gray-200"
            htmlFor="category"
          >
            Category
          </label>
          <select
            className="mt-2 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-950 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 dark:border-gray-700 dark:bg-gray-950 dark:text-white dark:focus:ring-emerald-950"
            id="category"
            name="category"
            onChange={updateForm}
            required
            value={form.category}
          >
            {categories.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            className="text-sm font-medium text-slate-700 dark:text-gray-200"
            htmlFor="monthlyLimit"
          >
            Monthly limit in INR
          </label>
          <input
            className="mt-2 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-950 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 dark:border-gray-700 dark:bg-gray-950 dark:text-white dark:placeholder:text-gray-500 dark:focus:ring-emerald-950"
            id="monthlyLimit"
            min="1"
            name="monthlyLimit"
            onChange={updateForm}
            placeholder="5000"
            required
            step="0.01"
            type="number"
            value={form.monthlyLimit}
          />
        </div>

        <div className="flex items-end">
          <button
            className="w-full rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-70 lg:w-auto"
            disabled={saving}
            type="submit"
          >
            {saving ? "Saving..." : "Set Budget"}
          </button>
        </div>
      </form>

      {error ? (
        <div className="rounded-lg border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 shadow-sm dark:border-red-900/70 dark:bg-red-950/40 dark:text-red-200">
          {error}
        </div>
      ) : null}

      {message ? (
        <div className="rounded-lg border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700 shadow-sm dark:border-emerald-900/70 dark:bg-emerald-950/40 dark:text-emerald-200">
          {message}
        </div>
      ) : null}

      <div className="rounded-lg border border-slate-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
        <div className="border-b border-slate-200 px-5 py-4 dark:border-gray-800">
          <h3 className="text-base font-semibold text-slate-950 dark:text-white">
            Current Budgets
          </h3>
          <p className="mt-1 text-sm text-slate-500 dark:text-gray-400">
            {budgets.length} active category limits
          </p>
        </div>

        {loading ? (
          <div className="p-8 text-center text-sm font-medium text-slate-500 dark:text-gray-400">
            Loading budgets...
          </div>
        ) : budgets.length === 0 ? (
          <div className="p-8 text-center text-sm font-medium text-slate-500 dark:text-gray-400">
            No budgets set yet.
          </div>
        ) : (
          <div className="grid gap-4 p-5 lg:grid-cols-2">
            {budgets.map((budget) => {
              const percentUsed = Number(budget.percent_used || 0);
              const progressWidth = `${Math.min(percentUsed, 100)}%`;

              return (
                <article
                  className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-950"
                  key={budget.category}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h4 className="text-base font-semibold text-slate-950 dark:text-white">
                        {budget.category}
                      </h4>
                      <p className="mt-1 text-sm text-slate-500 dark:text-gray-400">
                        {formatCurrency(budget.spent)} spent of{" "}
                        {formatCurrency(budget.monthly_limit)} limit
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${getStatusClasses(
                          budget.status
                        )}`}
                      >
                        {getStatusLabel(budget.status)}
                      </span>
                      <button
                        aria-label={`Delete ${budget.category} budget`}
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-sm font-semibold text-slate-500 transition hover:border-red-200 hover:bg-red-50 hover:text-red-700 dark:border-gray-700 dark:text-gray-300 dark:hover:border-red-900/70 dark:hover:bg-red-950/40 dark:hover:text-red-200"
                        onClick={() => handleDelete(budget.category)}
                        type="button"
                      >
                        X
                      </button>
                    </div>
                  </div>

                  <div className="mt-5">
                    <div className="h-2.5 overflow-hidden rounded-full bg-slate-100 dark:bg-gray-800">
                      <div
                        className={`h-full rounded-full transition-all ${getProgressColor(
                          percentUsed
                        )}`}
                        style={{ width: progressWidth }}
                      />
                    </div>
                    <div className="mt-2 flex items-center justify-between text-xs font-medium text-slate-500 dark:text-gray-400">
                      <span>{percentUsed.toFixed(1)}% used</span>
                      <span>
                        {formatCurrency(budget.remaining)} remaining
                      </span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

export default Budgets;
