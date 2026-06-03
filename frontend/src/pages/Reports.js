import { useState } from "react";

const API_BASE = process.env.REACT_APP_API_URL || "http://127.0.0.1:5000";

const MONTHS = [
  "January","February","March","April","May","June",
  "July","August","September","October","November","December"
];

function Reports() {
  const currentDate = new Date();
  const [month, setMonth] = useState(currentDate.getMonth() + 1);
  const [year, setYear]   = useState(currentDate.getFullYear());
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState(null);
  const [success, setSuccess] = useState(false);

  const years = [];
  for (let y = currentDate.getFullYear(); y >= 2023; y--) years.push(y);

  async function handleDownload() {
    setLoading(true);
    setError(null);
    setSuccess(false);

    try {
      const userId = localStorage.getItem("user_id");
      const url = `${API_BASE}/api/reports/monthly-pdf?month=${month}&year=${year}`;
      const res = await fetch(url, {
        headers: { "X-User-Id": userId }
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Failed to generate report");
      }

      const blob = await res.blob();
      const link = document.createElement("a");
      link.href   = URL.createObjectURL(blob);
      link.download = `expense_report_${MONTHS[month-1]}_${year}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(link.href);
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-10">
      <h1 className="text-2xl font-bold text-slate-900 dark:text-white mb-1">
        Monthly Report
      </h1>
      <p className="text-sm text-slate-500 dark:text-gray-400 mb-8">
        Download a PDF summary of your expenses for any month
      </p>

      <div className="rounded-xl border border-slate-200 dark:border-gray-700 
                      bg-white dark:bg-gray-900 p-6 shadow-sm">

        <div className="flex gap-4 mb-6">
          <div className="flex-1">
            <label className="block text-xs font-medium text-slate-500 
                              dark:text-gray-400 mb-1">Month</label>
            <select
              value={month}
              onChange={e => setMonth(Number(e.target.value))}
              className="w-full rounded-lg border border-slate-200 
                         dark:border-gray-700 bg-slate-50 dark:bg-gray-800 
                         px-3 py-2 text-sm text-slate-900 dark:text-white 
                         focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {MONTHS.map((m, i) => (
                <option key={m} value={i + 1}>{m}</option>
              ))}
            </select>
          </div>
          <div className="flex-1">
            <label className="block text-xs font-medium text-slate-500 
                              dark:text-gray-400 mb-1">Year</label>
            <select
              value={year}
              onChange={e => setYear(Number(e.target.value))}
              className="w-full rounded-lg border border-slate-200 
                         dark:border-gray-700 bg-slate-50 dark:bg-gray-800 
                         px-3 py-2 text-sm text-slate-900 dark:text-white 
                         focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {years.map(y => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          </div>
        </div>

        {error && (
          <div className="mb-4 rounded-lg bg-red-50 dark:bg-red-900/20 
                          border border-red-200 dark:border-red-800 
                          px-4 py-3 text-sm text-red-700 dark:text-red-400">
            {error}
          </div>
        )}

        {success && (
          <div className="mb-4 rounded-lg bg-green-50 dark:bg-green-900/20 
                          border border-green-200 dark:border-green-800 
                          px-4 py-3 text-sm text-green-700 dark:text-green-400">
            ✓ Report downloaded successfully!
          </div>
        )}

        <button
          onClick={handleDownload}
          disabled={loading}
          className="w-full rounded-lg bg-blue-600 hover:bg-blue-700 
                     disabled:opacity-60 disabled:cursor-not-allowed 
                     px-4 py-3 text-sm font-semibold text-white 
                     transition-colors shadow-sm"
        >
          {loading ? "Generating PDF..." : "Download PDF Report"}
        </button>

        <p className="mt-4 text-xs text-slate-400 dark:text-gray-500 text-center">
          Includes total spending, category breakdown, and top expenses
        </p>
      </div>
    </div>
  );
}

export default Reports;
