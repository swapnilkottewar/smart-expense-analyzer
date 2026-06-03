import { useState } from "react";
import API from "../services/api";

function Login({ onLogin, onShowRegister }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await API.post("/login", { username, password });
      onLogin(response.data.user);
    } catch (err) {
      setError(err.response?.data?.error || "Unable to login");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen bg-slate-50 dark:bg-[#0f1117]">
      <section className="relative hidden w-1/2 overflow-hidden bg-gradient-to-br from-[#0f1117] via-[#1a1f35] to-[#0f1117] md:flex">
        <div className="m-auto w-full px-10">
          <div className="mx-auto mb-3 w-64 rounded-xl border border-white/10 bg-white/5 px-4 py-3 backdrop-blur-sm">
            <p className="text-sm font-semibold text-white">AI-Powered Insights</p>
            <p className="mt-1 text-xs text-slate-400">Chat with your expenses</p>
          </div>
          <div className="mx-auto mb-3 w-64 rounded-xl border border-white/10 bg-white/5 px-4 py-3 backdrop-blur-sm">
            <p className="text-sm font-semibold text-white">Smart Analytics</p>
            <p className="mt-1 text-xs text-slate-400">Visualize spending patterns</p>
          </div>
          <div className="mx-auto mb-3 w-64 rounded-xl border border-white/10 bg-white/5 px-4 py-3 backdrop-blur-sm">
            <p className="text-sm font-semibold text-white">Budget Goals</p>
            <p className="mt-1 text-xs text-slate-400">Stay on track every month</p>
          </div>
          <div className="mt-12 text-center">
            <p className="text-2xl font-bold text-white">Smart Expense Analyzer</p>
            <p className="mt-2 text-sm text-slate-400">Your personal finance intelligence</p>
          </div>
        </div>
      </section>

      <section className="flex min-h-screen w-full items-center justify-center bg-slate-50 px-5 py-10 dark:bg-[#0f1117] md:w-1/2">
        <div className="mx-auto w-full max-w-sm px-8 py-10">
          <div className="grid h-12 w-12 place-items-center rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 text-xl font-bold text-white shadow-[0_4px_20px_rgba(99,102,241,0.4)]">
            &#8377;
          </div>
          <p className="mt-8 text-sm font-medium text-indigo-400">
            Welcome back
          </p>
          <h1 className="mt-2 text-2xl font-bold text-slate-950 dark:text-white">
            Sign in to your account
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Access your spending dashboard and insights.
          </p>

        <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
          <div>
            <label
              className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-slate-400"
              htmlFor="login-username"
            >
              Username
            </label>
            <input
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-950 placeholder-slate-500 transition focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500/50 dark:border-white/10 dark:bg-white/5 dark:text-white"
              id="login-username"
              onChange={(event) => setUsername(event.target.value)}
              required
              type="text"
              value={username}
            />
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label
                className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-slate-400"
                htmlFor="login-password"
              >
                Password
              </label>
              <button
                className="text-xs font-semibold text-indigo-400 hover:text-indigo-300"
                type="button"
              >
                Forgot password?
              </button>
            </div>
            <input
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-950 placeholder-slate-500 transition focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500/50 dark:border-white/10 dark:bg-white/5 dark:text-white"
              id="login-password"
              onChange={(event) => setPassword(event.target.value)}
              required
              type="password"
              value={password}
            />
          </div>

          <label className="flex items-center gap-3 text-sm text-slate-500 dark:text-slate-400">
            <input
              checked={rememberMe}
              className="h-4 w-4 rounded border-slate-300 text-indigo-500 focus:ring-indigo-500 dark:border-white/10 dark:bg-white/5"
              onChange={(event) => setRememberMe(event.target.checked)}
              type="checkbox"
            />
            Remember me
          </label>

          {error ? (
            <p className="rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm font-medium text-red-400">
              {error}
            </p>
          ) : null}

          <button
            className="w-full rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 px-4 py-3 text-sm font-semibold text-white shadow-[0_4px_20px_rgba(99,102,241,0.4)] transition-all duration-200 hover:from-indigo-600 hover:to-purple-700 disabled:cursor-not-allowed disabled:opacity-70"
            disabled={loading}
            type="submit"
          >
            {loading ? (
              <span className="inline-flex items-center justify-center">
                <svg
                  aria-hidden="true"
                  className="mr-2 h-4 w-4 animate-spin"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  />
                  <path
                    className="opacity-75"
                    d="M4 12a8 8 0 0 1 8-8"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeWidth="4"
                  />
                </svg>
                Logging in...
              </span>
            ) : (
              "Login"
            )}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-500">
          New user?{" "}
          <button
            className="font-semibold text-indigo-400 hover:text-indigo-300"
            onClick={onShowRegister}
            type="button"
          >
            Create an account
          </button>
        </p>
        </div>
      </section>
    </main>
  );
}

export default Login;
