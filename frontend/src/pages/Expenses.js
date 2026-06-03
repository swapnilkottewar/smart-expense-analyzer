import { useEffect, useMemo, useRef, useState } from "react";
import API, { getStoredUserId } from "../services/api";

function createInitialForm() {
  return {
    title: "",
    amount: "",
    category: "",
    paymentMethod: "Cash",
    date: new Date().toISOString().slice(0, 10),
  };
}

function positiveNumber(value) {
  const number = Number(value || 0);
  return Number.isNaN(number) ? 0 : Math.abs(number);
}

function formatCurrency(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return "INR 0";
  }

  return `INR ${positiveNumber(value).toLocaleString("en-IN", {
    maximumFractionDigits: 0,
  })}`;
}

function formatConfidence(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return null;
  }

  return `${Math.round(Number(value) * 100)}%`;
}

function isLowConfidence(value) {
  return value !== null && value !== undefined && Number(value) < 0.6;
}

function getCategoryPillClass(category) {
  const normalizedCategory = (category || "Other").toLowerCase();
  const categoryClasses = {
    bills: "bg-yellow-500/15 text-yellow-300 border-yellow-500/20",
    education: "bg-cyan-500/15 text-cyan-300 border-cyan-500/20",
    entertainment: "bg-purple-500/15 text-purple-300 border-purple-500/20",
    food: "bg-orange-500/15 text-orange-300 border-orange-500/20",
    health: "bg-red-500/15 text-red-300 border-red-500/20",
    shopping: "bg-blue-500/15 text-blue-300 border-blue-500/20",
    travel: "bg-green-500/15 text-green-300 border-green-500/20",
  };

  return categoryClasses[normalizedCategory] || "bg-slate-500/15 text-slate-300 border-slate-500/20";
}

function Expenses() {
  const [expenses, setExpenses] = useState([]);
  const [form, setForm] = useState(createInitialForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadFile, setUploadFile] = useState(null);
  const [uploadInputKey, setUploadInputKey] = useState(0);
  const [uploadMessage, setUploadMessage] = useState("");
  const [suggestedCategory, setSuggestedCategory] = useState(null);
  const [isSuggesting, setIsSuggesting] = useState(false);
  const [error, setError] = useState("");
  const categorySuggestionTimer = useRef(null);

  async function fetchExpenses() {
    setLoading(true);
    setError("");

    try {
      const userId = getStoredUserId();
      console.log("Expenses fetch user_id:", userId);
      const response = await API.get("/expenses", {
        params: { user_id: userId },
      });
      setExpenses(response.data);
    } catch (err) {
      setError("Unable to load expenses. Check that Flask is running.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchExpenses();
  }, []);

  useEffect(() => {
    return () => {
      if (categorySuggestionTimer.current) {
        clearTimeout(categorySuggestionTimer.current);
      }
    };
  }, []);

  const totalAmount = useMemo(
    () => expenses.reduce((sum, item) => sum + positiveNumber(item.amount), 0),
    [expenses]
  );

  function updateForm(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  function fetchCategorySuggestion(title) {
    const normalizedTitle = title.trim();

    if (categorySuggestionTimer.current) {
      clearTimeout(categorySuggestionTimer.current);
    }

    if (normalizedTitle.length < 2) {
      setSuggestedCategory(null);
      setIsSuggesting(false);
      return;
    }

    categorySuggestionTimer.current = setTimeout(async () => {
      setIsSuggesting(true);

      try {
        const response = await API.post("/expenses/suggest-category", {
          title: normalizedTitle,
        });
        setSuggestedCategory(response.data.category || null);
      } catch (err) {
        setSuggestedCategory(null);
      } finally {
        setIsSuggesting(false);
      }
    }, 500);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setUploadMessage("");

    try {
      const userId = getStoredUserId();
      console.log("Expense create user_id:", userId);
      await API.post("/expenses", {
        title: form.title.trim(),
        amount: positiveNumber(form.amount),
        category: form.category.trim(),
        payment_method: form.paymentMethod,
        date: form.date,
        user_id: userId,
      });
      setForm(createInitialForm());
      setSuggestedCategory(null);
      await fetchExpenses();
    } catch (err) {
      setError(err.response?.data?.error || "Unable to add expense.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(expenseId) {
    setError("");
    setUploadMessage("");

    try {
      const userId = getStoredUserId();
      console.log("Expense delete user_id:", userId);
      await API.delete(`/expenses/${expenseId}`, {
        params: { user_id: userId },
      });
      setExpenses((current) =>
        current.filter((expense) => expense.id !== expenseId)
      );
    } catch (err) {
      setError(err.response?.data?.error || "Unable to delete expense.");
    }
  }

  async function handleUpload(event) {
    event.preventDefault();

    if (!uploadFile) {
      setError("Choose a CSV file to upload.");
      return;
    }

    const formData = new FormData();
    formData.append("file", uploadFile);
    const userId = getStoredUserId();
    formData.append("user_id", userId);
    console.log("CSV upload user_id:", userId);

    setUploading(true);
    setError("");
    setUploadMessage("");

    try {
      const response = await API.post("/upload", formData);
      setUploadFile(null);
      setUploadInputKey((current) => current + 1);
      setUploadMessage(
        response.data.message ||
          `Uploaded ${response.data.rows_processed || 0} records successfully.`
      );
      await fetchExpenses();
    } catch (err) {
      setError(err.response?.data?.error || "Unable to upload CSV file.");
    } finally {
      setUploading(false);
    }
  }

  async function handleExportCsv() {
    setError("");
    setUploadMessage("");
    setIsExporting(true);

    try {
      const userId = getStoredUserId();
      const query = userId ? `?user_id=${encodeURIComponent(userId)}` : "";
      const response = await fetch(`http://127.0.0.1:5000/api/expenses/export${query}`, {
        credentials: "include",
        method: "GET",
      });

      if (!response.ok) {
        throw new Error("Export failed");
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", "expenses.csv");
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error(err);
      setError("Unable to export expenses.");
      alert("Unable to export expenses.");
    } finally {
      setIsExporting(false);
    }
  }

  return (
    <section className="p-4 sm:p-6 lg:p-8">
      <div className="mb-6 flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Expense Ledger</h1>
          <p className="mt-0.5 text-sm text-slate-400">
            {expenses.length} transactions &middot; {formatCurrency(totalAmount)} total
          </p>
        </div>
        <button
          className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-sm font-medium text-slate-300 transition hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
          disabled={loading || isExporting || expenses.length === 0}
          onClick={handleExportCsv}
          type="button"
        >
          <svg
            aria-hidden="true"
            className="h-3.5 w-3.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            viewBox="0 0 24 24"
          >
            <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" />
            <polyline points="7 10 12 15 17 10" />
            <line x1="12" y1="15" x2="12" y2="3" />
          </svg>
          {isExporting ? "Exporting..." : "Export CSV"}
        </button>
      </div>

      <form
        className="mb-4 rounded-2xl border border-white/5 bg-[#1e2435] p-6"
        onSubmit={handleSubmit}
      >
        <p className="mb-4 text-sm font-semibold text-white">Add New Expense</p>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
          <div>
            <label className="mb-1.5 block text-[11px] font-medium uppercase tracking-wide text-slate-400" htmlFor="title">
              Title
            </label>
            <input
              className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-sm text-white placeholder-slate-500 transition focus:border-indigo-500/50 focus:outline-none focus:ring-1 focus:ring-indigo-500/30"
              id="title"
              name="title"
              onChange={(event) => {
                updateForm(event);
                fetchCategorySuggestion(event.target.value);
              }}
              placeholder="Lunch"
              required
              type="text"
              value={form.title}
            />
            {suggestedCategory !== null ? (
              <div className="mt-2 flex items-center gap-2">
                <span className="text-xs text-slate-500">Suggested:</span>
                <button
                  className="rounded-full border border-indigo-500/30 bg-indigo-500/15 px-3 py-1 text-xs text-indigo-300 transition hover:bg-indigo-500/25"
                  onClick={() => {
                    setForm((current) => ({
                      ...current,
                      category: suggestedCategory,
                    }));
                    setSuggestedCategory(null);
                  }}
                  type="button"
                >
                  {suggestedCategory} Apply
                </button>
              </div>
            ) : null}
            {isSuggesting ? (
              <p className="mt-2 text-xs text-slate-500">Checking category...</p>
            ) : null}
          </div>

          <div>
            <label className="mb-1.5 block text-[11px] font-medium uppercase tracking-wide text-slate-400" htmlFor="amount">
              Amount
            </label>
            <input
              className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-sm text-white placeholder-slate-500 transition focus:border-indigo-500/50 focus:outline-none focus:ring-1 focus:ring-indigo-500/30"
              id="amount"
              min="0"
              name="amount"
              onChange={updateForm}
              placeholder="2500"
              required
              step="0.01"
              type="number"
              value={form.amount}
            />
          </div>

          <div>
            <label className="mb-1.5 block text-[11px] font-medium uppercase tracking-wide text-slate-400" htmlFor="category">
              Category
            </label>
            <input
              className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-sm text-white placeholder-slate-500 transition focus:border-indigo-500/50 focus:outline-none focus:ring-1 focus:ring-indigo-500/30"
              id="category"
              name="category"
              onChange={(event) => {
                updateForm(event);
                setSuggestedCategory(null);
              }}
              placeholder="Food"
              required
              type="text"
              value={form.category}
            />
          </div>

          <div>
            <label className="mb-1.5 block text-[11px] font-medium uppercase tracking-wide text-slate-400" htmlFor="paymentMethod">
              Payment
            </label>
            <select
              className="w-full rounded-xl border border-white/10 bg-[#242b3e] px-3 py-2.5 text-sm text-white transition focus:border-indigo-500/50 focus:outline-none focus:ring-1 focus:ring-indigo-500/30"
              id="paymentMethod"
              name="paymentMethod"
              onChange={updateForm}
              required
              value={form.paymentMethod}
            >
              <option value="Cash">Cash</option>
              <option value="Card">Card</option>
              <option value="UPI">UPI</option>
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-[11px] font-medium uppercase tracking-wide text-slate-400" htmlFor="date">
              Date
            </label>
            <input
              className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-sm text-white placeholder-slate-500 transition focus:border-indigo-500/50 focus:outline-none focus:ring-1 focus:ring-indigo-500/30"
              id="date"
              name="date"
              onChange={updateForm}
              required
              type="date"
              value={form.date}
            />
          </div>

          <div className="self-end">
            <button
              className="w-full whitespace-nowrap rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 px-5 py-2.5 text-sm font-semibold text-white shadow-[0_4px_12px_rgba(99,102,241,0.3)] transition hover:from-indigo-600 hover:to-purple-700 disabled:cursor-not-allowed disabled:opacity-70"
              disabled={saving}
              type="submit"
            >
              {saving ? "Adding..." : "Add Expense"}
            </button>
          </div>
        </div>
      </form>

      {error ? (
        <div className="mb-4 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm font-medium text-red-400">
          {error}
        </div>
      ) : null}

      <form
        className="mb-4 rounded-2xl border border-white/5 bg-[#1e2435] p-5"
        onSubmit={handleUpload}
      >
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-white/10 bg-white/5 text-slate-400">
            <svg
              aria-hidden="true"
              className="h-3.5 w-3.5"
              fill="none"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              viewBox="0 0 24 24"
            >
              <path d="M16 16l-4-4-4 4" />
              <path d="M12 12v9" />
              <path d="M20.39 18.39A5 5 0 0 0 18 9h-1.26A8 8 0 1 0 3 16.3" />
            </svg>
          </div>

          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-white">Import from CSV</p>
            <p className="mt-0.5 text-xs text-slate-500">
              Supports date, title, amount, category columns
            </p>
            {uploadFile ? (
              <p className="mt-2 truncate text-xs text-slate-400">
                Selected: {uploadFile.name}
              </p>
            ) : null}
            {uploadMessage ? (
              <p className="mt-2 text-xs font-medium text-green-400">
                {uploadMessage}
              </p>
            ) : null}
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <label
              className="cursor-pointer rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-sm text-slate-300 transition hover:bg-white/10 hover:text-white"
              htmlFor="csv-upload"
            >
              {uploadFile ? `${uploadFile.name.slice(0, 20)}...` : "Choose File"}
            </label>
            <input
              accept=".csv,text/csv"
              className="hidden"
              id="csv-upload"
              key={uploadInputKey}
              onChange={(event) => {
                setUploadFile(event.target.files?.[0] || null);
                setUploadMessage("");
              }}
              required
              type="file"
            />
            <button
              className="rounded-xl border border-indigo-500/30 bg-white/5 px-4 py-2 text-sm font-medium text-indigo-300 transition hover:bg-indigo-500/20 disabled:cursor-not-allowed disabled:opacity-40"
              disabled={uploading}
              type="submit"
            >
              {uploading ? "Uploading..." : "Upload CSV"}
            </button>
          </div>
        </div>
      </form>

      <div className="overflow-hidden rounded-2xl border border-white/5 bg-[#1e2435]">
        {loading ? (
          <div className="p-5">
            {Array.from({ length: 5 }).map((_, index) => (
              <div
                className="mb-2 h-10 animate-pulse rounded bg-white/5"
                key={index}
              />
            ))}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="border-b border-white/5 bg-[#161b27]">
                <tr>
                  <th className="px-5 py-3.5 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-400">Date</th>
                  <th className="px-5 py-3.5 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-400">Title</th>
                  <th className="px-5 py-3.5 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-400">Category</th>
                  <th className="px-5 py-3.5 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-400">Payment</th>
                  <th className="px-5 py-3.5 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-400">Amount</th>
                  <th className="px-5 py-3.5 text-right text-[11px] font-semibold uppercase tracking-wider text-slate-400">Action</th>
                </tr>
              </thead>
              <tbody>
                {expenses.length === 0 ? (
                  <tr>
                    <td className="px-5 py-16 text-center" colSpan="6">
                      <svg
                        aria-hidden="true"
                        className="mx-auto mb-3 h-10 w-10 text-slate-600"
                        fill="none"
                        stroke="currentColor"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="1.8"
                        viewBox="0 0 24 24"
                      >
                        <path d="M6 3h12v18l-3-2-3 2-3-2-3 2z" />
                        <path d="M9 8h6" />
                        <path d="M9 12h6" />
                        <path d="M9 16h4" />
                      </svg>
                      <p className="font-medium text-slate-400">No expenses yet</p>
                      <p className="mt-1 text-sm text-slate-500">
                        Add your first expense above
                      </p>
                    </td>
                  </tr>
                ) : (
                  expenses.map((expense, index) => (
                    <tr
                      className={`transition hover:bg-white/[0.05] ${
                        index % 2 === 1 ? "bg-white/[0.02]" : "bg-transparent"
                      }`}
                      key={expense.id}
                    >
                      <td className="whitespace-nowrap border-b border-white/[0.04] px-5 py-3.5 font-mono text-xs text-slate-400">
                        {expense.date}
                      </td>
                      <td className="border-b border-white/[0.04] px-5 py-3.5 text-sm font-medium text-white">
                        {expense.title || "-"}
                      </td>
                      <td className="whitespace-nowrap border-b border-white/[0.04] px-5 py-3.5">
                        <div>
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${getCategoryPillClass(
                              expense.category
                            )}`}
                          >
                            {expense.category || "Other"}
                            {formatConfidence(expense.confidence)
                              ? ` (${formatConfidence(expense.confidence)})`
                              : ""}
                          </span>
                          {formatConfidence(expense.confidence) ? (
                            <p
                              className={
                                isLowConfidence(expense.confidence)
                                  ? "mt-1.5 text-xs font-medium text-amber-400"
                                  : "mt-1.5 text-xs font-normal text-slate-500"
                              }
                              title={`Prediction confidence: ${formatConfidence(
                                expense.confidence
                              )}`}
                            >
                              {isLowConfidence(expense.confidence) ? "! " : ""}
                              Prediction confidence:{" "}
                              {formatConfidence(expense.confidence)}
                            </p>
                          ) : null}
                        </div>
                      </td>
                      <td className="whitespace-nowrap border-b border-white/[0.04] px-5 py-3.5 text-xs text-slate-400">
                        {expense.payment_method || "-"}
                      </td>
                      <td className="whitespace-nowrap border-b border-white/[0.04] px-5 py-3.5 text-sm font-semibold tabular-nums text-white">
                        {formatCurrency(expense.amount)}
                      </td>
                      <td className="whitespace-nowrap border-b border-white/[0.04] px-5 py-3.5 text-right">
                        <button
                          aria-label="Delete expense"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition hover:bg-red-500/10 hover:text-red-400"
                          onClick={() => handleDelete(expense.id)}
                          type="button"
                        >
                          <svg
                            aria-hidden="true"
                            className="h-3.5 w-3.5"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            viewBox="0 0 24 24"
                          >
                            <polyline points="3 6 5 6 21 6" />
                            <path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6" />
                            <path d="M10 11v6M14 11v6" />
                            <path d="M9 6V4a1 1 0 011-1h4a1 1 0 011 1v2" />
                          </svg>
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}

export default Expenses;
