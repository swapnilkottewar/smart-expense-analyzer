import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Plot from "react-plotly.js";
import API, { getStoredUserId } from "../services/api";

const chartConfig = {
  displayModeBar: false,
  responsive: true,
};

function getChartTheme(darkMode) {
  return {
    font: {
      color: darkMode ? "#e5e7eb" : "#334155",
      family: "Inter, ui-sans-serif, system-ui, sans-serif",
    },
    grid: darkMode ? "#374151" : "#e2e8f0",
    softGrid: darkMode ? "#1f2937" : "#eef2f7",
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

function getDaysLeftInMonth() {
  const today = new Date();
  const lastDay = new Date(today.getFullYear(), today.getMonth() + 1, 0);
  return Math.max(lastDay.getDate() - today.getDate(), 0);
}

function BudgetAlertBanner({ alert, daysLeft, onDismiss }) {
  const isExceeded = alert.status === "exceeded";
  const alertClasses = isExceeded
    ? "border-red-500/30 bg-red-500/10 text-red-300"
    : "border-amber-500/30 bg-amber-500/10 text-amber-300";
  const buttonClasses = isExceeded
    ? "text-red-300 hover:bg-red-500/10"
    : "text-amber-300 hover:bg-amber-500/10";
  const message = isExceeded
    ? `You've exceeded your ${alert.category} budget this month! Spent ${formatCurrency(
        alert.spent
      )} of ${formatCurrency(alert.monthly_limit)} limit.`
    : `Warning: Your ${alert.category} budget is ${Math.round(
        Number(alert.percent_used || 0)
      )}% used with ${daysLeft} days left this month.`;

  return (
    <div
      className={`flex items-start justify-between gap-4 rounded-xl border px-4 py-3 text-sm font-medium shadow-[0_4px_24px_rgba(0,0,0,0.2)] backdrop-blur-sm ${alertClasses}`}
    >
      <p>{message}</p>
      <button
        aria-label={`Dismiss ${alert.category} budget alert`}
        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-sm font-semibold transition ${buttonClasses}`}
        onClick={onDismiss}
        type="button"
      >
        X
      </button>
    </div>
  );
}

function MetricCard({ label, value, helper, tone = "blue" }) {
  const toneClasses = {
    blue: "border-t-indigo-500 text-indigo-500",
    green: "border-t-green-500 text-green-500",
    amber: "border-t-amber-500 text-amber-500",
    slate: "border-t-slate-500 text-slate-500",
  };

  return (
    <div className={`rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-white/5 dark:bg-[#1e2435] dark:shadow-[0_4px_24px_rgba(0,0,0,0.2)] border-t-2 ${toneClasses[tone]}`}>
      <div className="mb-4 flex items-center gap-2">
        <span className={`h-2 w-2 rounded-full bg-current ${toneClasses[tone]}`} />
        <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
          {label}
        </p>
      </div>
      <p className="text-3xl font-bold text-slate-900 dark:text-white">{value}</p>
      <p className="mt-1 text-xs text-slate-500">{helper}</p>
    </div>
  );
}

function normalizeInsight(insight) {
  if (typeof insight === "string") {
    return {
      confidence: null,
      message: insight,
      type: "info",
    };
  }

  return {
    confidence:
      insight?.confidence === null || insight?.confidence === undefined
        ? null
        : Number(insight.confidence),
    message: insight?.message || "Insight unavailable.",
    type: insight?.type || "info",
  };
}

function InsightMessage({ insight }) {
  const normalizedInsight = normalizeInsight(insight);
  const confidencePercent = formatConfidence(normalizedInsight.confidence);
  const tone = normalizedInsight.type;
  const toneClasses = {
    info: {
      bar: "bg-indigo-500",
      card: "border-white/5 bg-[#1e2435] text-slate-200",
      track: "bg-white/10",
    },
    suggestion: {
      bar: "bg-green-500",
      card: "border-white/5 bg-[#1e2435] text-slate-200",
      track: "bg-white/10",
    },
    warning: {
      bar: "bg-red-500",
      card: "border-white/5 bg-[#1e2435] text-slate-200",
      track: "bg-white/10",
    },
  };
  const classes = toneClasses[tone] || toneClasses.info;
  const barWidth = `${Math.round((normalizedInsight.confidence || 0) * 100)}%`;

  return (
    <div className={`rounded-xl border p-4 text-sm leading-6 shadow-[0_4px_24px_rgba(0,0,0,0.16)] ${classes.card}`}>
      <p className="font-medium">
        {normalizedInsight.message}
        {confidencePercent ? (
          <span className="font-normal"> ({confidencePercent} confidence)</span>
        ) : null}
      </p>
      {confidencePercent ? (
        <div className="mt-3">
          <div className="mb-1 flex items-center justify-between text-xs font-medium">
            <span>Confidence</span>
            <span>{confidencePercent}</span>
          </div>
          <div className={`h-1.5 overflow-hidden rounded-full ${classes.track}`}>
            <div className={`h-full rounded-full ${classes.bar}`} style={{ width: barWidth }} />
          </div>
        </div>
      ) : null}
    </div>
  );
}

function EmptyDashboard({ error, onAddExpense, onUploadClick, uploadMessage, uploading, user }) {
  const firstName = user?.full_name?.split(" ")[0] || user?.username || "there";
  const hour = new Date().getHours();
  const timeOfDay = hour < 12 ? "morning" : hour < 17 ? "afternoon" : "evening";

  return (
    <section className="flex min-h-[calc(100vh-8rem)] items-center justify-center p-4 sm:p-6 lg:p-8">
      <div className="w-full max-w-3xl rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm dark:border-white/5 dark:bg-[#1e2435] dark:shadow-[0_4px_24px_rgba(0,0,0,0.2)] sm:p-10">
        <div className="mx-auto grid h-20 w-20 place-items-center rounded-2xl bg-indigo-500/10 text-indigo-400 shadow-sm">
          <svg
            aria-hidden="true"
            className="h-10 w-10"
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.8"
            viewBox="0 0 24 24"
          >
            <path d="M4 19V5" />
            <path d="M4 19h16" />
            <path d="m7 14 3-3 3 2 5-6" />
            <path d="M18 7h-4" />
            <path d="M18 7v4" />
          </svg>
        </div>

        <p className="mt-6 text-sm font-semibold text-indigo-400">
          Good {timeOfDay}, {firstName}!
        </p>
        <h2 className="mt-2 text-3xl font-bold text-slate-950 dark:text-white">
          Welcome to Smart Expense Analyzer
        </h2>
        <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-slate-500">
          Start by adding your first expense or uploading a CSV file.
        </p>

        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <button
            className="rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 px-5 py-3 text-sm font-semibold text-white shadow-[0_4px_20px_rgba(99,102,241,0.4)] transition hover:from-indigo-600 hover:to-purple-700"
            onClick={onAddExpense}
            type="button"
          >
            Add Expense
          </button>
          <button
            className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700 disabled:cursor-not-allowed disabled:opacity-70 dark:border-white/10 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10"
            disabled={uploading}
            onClick={onUploadClick}
            type="button"
          >
            {uploading ? "Uploading..." : "Upload CSV"}
          </button>
        </div>

        {error ? (
          <div className="mt-6 rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm font-medium text-red-400">
            {error}
          </div>
        ) : null}

        {uploadMessage ? (
          <div className="mt-6 rounded-xl border border-green-500/20 bg-green-500/10 px-4 py-3 text-sm font-medium text-green-400">
            {uploadMessage}
          </div>
        ) : null}
      </div>
    </section>
  );
}

function Dashboard({ darkMode = false, focus = "dashboard", onNavigate, user }) {
  const fileInputRef = useRef(null);
  const [prediction, setPrediction] = useState(null);
  const [monthlyData, setMonthlyData] = useState([]);
  const [categoryData, setCategoryData] = useState([]);
  const [smartInsights, setSmartInsights] = useState(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadMessage, setUploadMessage] = useState("");
  const [uploadError, setUploadError] = useState("");
  const [uploadInputKey, setUploadInputKey] = useState(0);
  const [error, setError] = useState(null);
  const [budgetAlerts, setBudgetAlerts] = useState([]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    setUploadError("");
    setUploadMessage("");

    try {
      const userId = getStoredUserId();
      console.log("Dashboard user_id:", userId);
      const [predRes, monthRes, catRes, insightRes, budgetRes] = await Promise.allSettled([
        API.get("/predict", { params: { user_id: userId } }),
        API.get("/monthly", { params: { user_id: userId } }),
        API.get("/categories", { params: { user_id: userId } }),
        API.get("/insights", { params: { user_id: userId } }),
        API.get("/budgets/status", { params: { user_id: userId } }),
      ]);

      if (predRes.status === "fulfilled") {
        setPrediction(positiveNumber(predRes.value.data.predicted_expense));
      } else {
        setPrediction(null);
      }

      if (monthRes.status === "fulfilled") {
        setMonthlyData(
          monthRes.value.data.map((item) => ({
            ...item,
            total: positiveNumber(item.total),
          }))
        );
      }

      if (catRes.status === "fulfilled") {
        setCategoryData(
          catRes.value.data.map((item) => ({
            ...item,
            confidence:
              item.confidence === null || item.confidence === undefined
                ? null
                : Number(item.confidence),
            total: positiveNumber(item.total),
          }))
        );
      }

      if (insightRes.status === "fulfilled") {
        setSmartInsights(insightRes.value.data);
      } else {
        setSmartInsights(null);
      }

      if (budgetRes.status === "fulfilled") {
        setBudgetAlerts(
          (budgetRes.value.data || []).filter((item) =>
            ["warning", "exceeded"].includes(item.status)
          )
        );
      } else {
        setBudgetAlerts([]);
      }

      if (
        monthRes.status === "rejected" ||
        catRes.status === "rejected"
      ) {
        setError("Unable to load dashboard data. Check that Flask is running.");
      }
    } catch (err) {
      console.error(err);
      setError("Unable to load dashboard data. Check that Flask is running.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    if (loading) {
      return;
    }

    if (focus === "insights") {
      document.getElementById("insights")?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
      return;
    }

    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [focus, loading]);

  const insights = useMemo(() => {
    const totalSpend = monthlyData.reduce(
      (sum, item) => sum + positiveNumber(item.total),
      0
    );
    const latestMonth = monthlyData[monthlyData.length - 1];
    const previousMonth = monthlyData[monthlyData.length - 2];
    const highestCategory = categoryData[0];
    const monthlyChange =
      latestMonth && previousMonth && previousMonth.total
        ? ((positiveNumber(latestMonth.total) - positiveNumber(previousMonth.total)) /
            positiveNumber(previousMonth.total)) *
          100
        : 0;

    return {
      highestCategory,
      latestMonth,
      monthlyChange,
      totalSpend,
    };
  }, [categoryData, monthlyData]);
  const insightMessages = smartInsights?.insights || smartInsights?.suggestions || [];
  const visibleInsightMessages =
    focus === "insights" ? insightMessages : insightMessages.slice(0, 2);
  const chartTheme = getChartTheme(darkMode);
  const daysLeftInMonth = getDaysLeftInMonth();
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "morning" : hour < 17 ? "afternoon" : "evening";
  const firstName = user?.full_name?.split(" ")[0] || user?.username || "there";

  function dismissBudgetAlert(category) {
    setBudgetAlerts((current) =>
      current.filter((alert) => alert.category !== category)
    );
  }

  async function handleUploadFile(event) {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    const formData = new FormData();
    const userId = getStoredUserId();
    formData.append("file", file);
    formData.append("user_id", userId);
    console.log("Dashboard CSV upload user_id:", userId);

    setUploading(true);
    setUploadError("");
    setUploadMessage("");

    try {
      const response = await API.post("/upload", formData);
      setUploadMessage(
        response.data.message ||
          `Uploaded ${response.data.rows_processed || 0} records successfully.`
      );
      setUploadInputKey((current) => current + 1);
      await fetchData();
    } catch (err) {
      setUploadError(err.response?.data?.error || "Unable to upload CSV file.");
    } finally {
      setUploading(false);
    }
  }

  if (loading) {
    return (
      <section className="p-4 sm:p-6 lg:p-8">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm dark:border-white/5 dark:bg-[#1e2435] dark:shadow-[0_4px_24px_rgba(0,0,0,0.2)]">
          <p className="text-sm font-medium text-slate-500">
            Loading dashboard...
          </p>
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section className="p-4 sm:p-6 lg:p-8">
        <div className="rounded-2xl border border-red-500/20 bg-red-500/10 p-6 shadow-sm">
          <p className="font-medium text-red-400">{error}</p>
        </div>
      </section>
    );
  }

  if (monthlyData.length === 0) {
    return (
      <>
        <input
          accept=".csv,text/csv"
          className="hidden"
          key={uploadInputKey}
          onChange={handleUploadFile}
          ref={fileInputRef}
          type="file"
        />
        <EmptyDashboard
          error={uploadError}
          onAddExpense={() => onNavigate?.("expenses")}
          onUploadClick={() => fileInputRef.current?.click()}
          uploadMessage={uploadMessage}
          uploading={uploading}
          user={user}
        />
      </>
    );
  }

  return (
    <section className="space-y-8 p-4 sm:p-6 lg:p-8" id="dashboard">
      {budgetAlerts.length ? (
        <div className="space-y-3">
          {budgetAlerts.map((alert) => (
            <BudgetAlertBanner
              alert={alert}
              daysLeft={daysLeftInMonth}
              key={alert.category}
              onDismiss={() => dismissBudgetAlert(alert.category)}
            />
          ))}
        </div>
      ) : null}

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div>
          <h2 className="text-2xl font-bold text-slate-950 dark:text-white">
            Good {greeting}, {firstName}!
          </h2>
          <p className="mt-2 text-sm text-slate-400">
            Here's your financial overview
          </p>
        </div>
        <p className="text-sm text-slate-500">
          {new Date().toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric",
          })}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 border-t-2 border-t-indigo-500 bg-white p-5 shadow-sm dark:border-white/5 dark:bg-[#1e2435] dark:shadow-[0_4px_24px_rgba(0,0,0,0.2)]">
          <div className="mb-4 flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-indigo-500" />
            <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
              Predicted Next Month
            </p>
          </div>
          <p className="text-3xl font-bold text-slate-900 dark:text-white">
            {prediction !== null ? formatCurrency(prediction) : "Not enough data"}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Forecast based on historical monthly spending.
          </p>
        </div>
        <MetricCard
          helper="Across all available expense records"
          label="Total Spend"
          tone="green"
          value={formatCurrency(insights.totalSpend)}
        />
        <MetricCard
          helper={insights.latestMonth?.month || "No monthly data"}
          label="Latest Month"
          tone="amber"
          value={formatCurrency(insights.latestMonth?.total)}
        />
        <MetricCard
          helper="Compared with the previous month"
          label="Monthly Move"
          tone="slate"
          value={`${insights.monthlyChange >= 0 ? "+" : ""}${insights.monthlyChange.toFixed(
            1
          )}%`}
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.35fr)_minmax(320px,0.65fr)]">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-white/5 dark:bg-[#1e2435] dark:shadow-[0_4px_24px_rgba(0,0,0,0.2)]">
          <div className="mb-4 flex items-center justify-between gap-4">
            <div>
              <h3 className="font-semibold text-slate-950 dark:text-white">
                Monthly Spending Trend
              </h3>
              <p className="mt-1 text-xs text-slate-400">
                Month-by-month total expenses
              </p>
            </div>
            <span className="hidden rounded-full border border-green-500/20 bg-green-500/10 px-3 py-1 text-xs font-semibold text-green-400 sm:inline-flex">
              Live API
            </span>
          </div>
          <div className="h-80">
            <Plot
              className="h-full w-full"
              config={chartConfig}
              data={[
                {
                  fill: "tozeroy",
                  fillcolor: "rgba(37, 99, 235, 0.08)",
                  line: { color: "#2563eb", shape: "spline", width: 3 },
                  marker: { color: "#16a34a", size: 7 },
                  mode: "lines+markers",
                  type: "scatter",
                  x: monthlyData.map((item) => item.month),
                  y: monthlyData.map((item) => positiveNumber(item.total)),
                },
              ]}
              layout={{
                autosize: true,
                font: chartTheme.font,
                margin: { b: 45, l: 55, r: 20, t: 10 },
                paper_bgcolor: "rgba(0,0,0,0)",
                plot_bgcolor: "rgba(0,0,0,0)",
                xaxis: {
                  gridcolor: chartTheme.softGrid,
                  tickfont: { size: 11 },
                },
                yaxis: {
                  gridcolor: chartTheme.grid,
                  tickprefix: "INR ",
                },
              }}
              useResizeHandler
            />
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-white/5 dark:bg-[#1e2435] dark:shadow-[0_4px_24px_rgba(0,0,0,0.2)]">
          <div className="mb-4">
            <h3 className="font-semibold text-slate-950 dark:text-white">
              Category Mix
            </h3>
            <p className="mt-1 text-xs text-slate-400">
              Distribution by spending category
            </p>
          </div>
          <div className="h-80">
            <Plot
              className="h-full w-full"
              config={chartConfig}
              data={[
                {
                  hole: 0.55,
                  labels: categoryData.map((item) => item.category),
                  marker: {
                    colors: [
                      "#2563eb",
                      "#16a34a",
                      "#0f766e",
                      "#38bdf8",
                      "#64748b",
                      "#93c5fd",
                    ],
                  },
                  textinfo: "label+percent",
                  type: "pie",
                  values: categoryData.map((item) => positiveNumber(item.total)),
                },
              ]}
              layout={{
                autosize: true,
                font: chartTheme.font,
                legend: { orientation: "h", y: -0.12 },
                margin: { b: 60, l: 10, r: 10, t: 10 },
                paper_bgcolor: "rgba(0,0,0,0)",
                plot_bgcolor: "rgba(0,0,0,0)",
                showlegend: true,
              }}
              useResizeHandler
            />
          </div>
        </div>
      </div>

      <div
        className="grid scroll-mt-24 gap-6 xl:grid-cols-[minmax(0,0.72fr)_minmax(0,1.28fr)]"
        id="insights"
      >
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-white/5 dark:bg-[#1e2435] dark:shadow-[0_4px_24px_rgba(0,0,0,0.2)]">
          <h3 className="mb-4 text-lg font-semibold text-slate-950 dark:text-white">
            Smart Insights
          </h3>
          <div className="space-y-4">
            <div className="rounded-xl border border-indigo-500/20 bg-indigo-500/10 p-4">
              <p className="text-sm font-medium text-indigo-200">
                Highest spending category
              </p>
              <p className="mt-2 text-xl font-semibold text-slate-950 dark:text-white">
                {insights.highestCategory?.category || "No data"}
              </p>
              <p className="mt-1 text-sm text-indigo-300">
                {formatCurrency(insights.highestCategory?.total)}
              </p>
            </div>
            {visibleInsightMessages.length ? (
              <div className="space-y-3">
                {visibleInsightMessages.map((insight, index) => (
                  <InsightMessage
                    insight={insight}
                    key={`${normalizeInsight(insight).message}-${index}`}
                  />
                ))}
              </div>
            ) : null}
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-200 p-4 dark:border-white/5 dark:bg-white/5">
                <p className="text-sm text-slate-500">Categories</p>
                <p className="mt-2 text-2xl font-semibold text-slate-950 dark:text-white">
                  {categoryData.length}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 p-4 dark:border-white/5 dark:bg-white/5">
                <p className="text-sm text-slate-500">Months Tracked</p>
                <p className="mt-2 text-2xl font-semibold text-slate-950 dark:text-white">
                  {monthlyData.length}
                </p>
              </div>
            </div>
            {smartInsights ? (
              <div className="rounded-xl border border-slate-200 p-4 dark:border-white/5 dark:bg-white/5">
                <p className="text-sm text-slate-500">Recent Trend</p>
                <p className="mt-2 text-lg font-semibold capitalize text-slate-950 dark:text-white">
                  {smartInsights.trend}
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  {smartInsights.percentage_change > 0 ? "+" : ""}
                  {smartInsights.percentage_change}% change
                </p>
              </div>
            ) : null}
          </div>
        </div>

        <div
          className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-white/5 dark:bg-[#1e2435] dark:shadow-[0_4px_24px_rgba(0,0,0,0.2)]"
        >
          <div className="flex items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-semibold text-slate-950 dark:text-white">
                Category Leaders
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                Ranked by total spend
              </p>
            </div>
            <span className="rounded-full border border-slate-200 bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600 dark:border-white/10 dark:bg-white/5 dark:text-slate-400">
              {categoryData.length} groups
            </span>
          </div>

          <div className="mt-5 divide-y divide-slate-100 dark:divide-white/5">
            {categoryData.slice(0, 5).map((item) => (
              <div
                className="flex items-center justify-between gap-4 py-3"
                key={item.category}
              >
                <div>
                  <p className="font-medium text-slate-900 dark:text-white">{item.category}</p>
                  <p
                    className={
                      isLowConfidence(item.confidence)
                        ? "text-sm font-medium text-amber-400"
                        : "text-sm text-slate-500"
                    }
                    title={
                      formatConfidence(item.confidence)
                        ? `Prediction confidence: ${formatConfidence(item.confidence)}`
                        : undefined
                    }
                  >
                    {formatConfidence(item.confidence)
                      ? `${isLowConfidence(item.confidence) ? "! " : ""}Avg confidence: ${formatConfidence(
                          item.confidence
                        )}`
                      : "Total spending"}
                  </p>
                </div>
                <p className="text-sm font-semibold text-slate-950 dark:text-white">
                  {formatCurrency(item.total)}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export default Dashboard;
