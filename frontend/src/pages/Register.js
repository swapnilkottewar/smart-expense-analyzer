import { useState } from "react";
import API from "../services/api";

function Register({ onRegister, onShowLogin }) {
  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [age, setAge] = useState("");
  const [gender, setGender] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const passwordsDiffer = confirmPassword && password !== confirmPassword;

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    if (password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    setLoading(true);

    try {
      const response = await API.post("/register", {
        username,
        password,
        full_name: fullName,
        email,
        age: age || null,
        gender: gender || null,
      });
      onRegister(response.data.user);
    } catch (err) {
      setError(err.response?.data?.error || "Unable to register");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen bg-slate-50 dark:bg-[#0f1117]">
      <section className="relative hidden w-1/2 overflow-hidden bg-gradient-to-br from-[#0f1117] via-[#1a1f35] to-[#0f1117] md:flex">
        <div className="m-auto w-full px-10">
          <div className="mx-auto max-w-sm text-center">
            <h2 className="text-2xl font-bold text-white">
              Join thousands managing their finances smartly
            </h2>
            <p className="mt-3 text-sm text-slate-400">
              Build better spending habits with clear analytics and AI-powered guidance.
            </p>
          </div>
          <div className="mx-auto mt-8 grid max-w-sm gap-3">
            <div className="rounded-xl border border-white/10 bg-white/5 px-4 py-3 backdrop-blur-sm">
              <p className="text-2xl font-bold text-white">80+</p>
              <p className="text-xs text-slate-400">Expense categories tracked</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/5 px-4 py-3 backdrop-blur-sm">
              <p className="text-2xl font-bold text-white">5&#9733;</p>
              <p className="text-xs text-slate-400">AI-powered insights</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/5 px-4 py-3 backdrop-blur-sm">
              <p className="text-2xl font-bold text-white">100%</p>
              <p className="text-xs text-slate-400">Free to use</p>
            </div>
          </div>
        </div>
      </section>

      <section className="flex max-h-screen w-full justify-center overflow-y-auto bg-slate-50 px-5 py-8 dark:bg-[#0f1117] md:w-1/2">
        <div className="mx-auto w-full max-w-sm px-8 py-10">
          <div className="grid h-12 w-12 place-items-center rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 text-xl font-bold text-white shadow-[0_4px_20px_rgba(99,102,241,0.4)]">
            &#8377;
          </div>
          <p className="mt-8 text-sm font-medium text-indigo-400">
            Create profile
          </p>
          <h1 className="mt-2 text-2xl font-bold text-slate-950 dark:text-white">
            Create your account
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Register once and start tracking your spending dashboard.
          </p>

        <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
          <div>
            <label
              className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-slate-400"
              htmlFor="register-full-name"
            >
              Full Name
            </label>
            <input
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-950 placeholder-slate-500 transition focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500/50 dark:border-white/10 dark:bg-white/5 dark:text-white"
              id="register-full-name"
              onChange={(event) => setFullName(event.target.value)}
              placeholder="Rahul Sharma"
              required
              type="text"
              value={fullName}
            />
          </div>

          <div>
            <label
              className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-slate-400"
              htmlFor="register-username"
            >
              Username
            </label>
            <input
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-950 placeholder-slate-500 transition focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500/50 dark:border-white/10 dark:bg-white/5 dark:text-white"
              id="register-username"
              onChange={(event) => setUsername(event.target.value)}
              placeholder="rahul123"
              required
              type="text"
              value={username}
            />
          </div>

          <div>
            <label
              className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-slate-400"
              htmlFor="register-email"
            >
              Email
            </label>
            <input
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-950 placeholder-slate-500 transition focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500/50 dark:border-white/10 dark:bg-white/5 dark:text-white"
              id="register-email"
              onChange={(event) => setEmail(event.target.value)}
              placeholder="rahul@email.com"
              required
              type="email"
              value={email}
            />
          </div>

          <div>
            <label
              className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-slate-400"
              htmlFor="register-password"
            >
              Password
            </label>
            <input
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-950 placeholder-slate-500 transition focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500/50 dark:border-white/10 dark:bg-white/5 dark:text-white"
              id="register-password"
              onChange={(event) => setPassword(event.target.value)}
              required
              type="password"
              value={password}
            />
          </div>

          <div>
            <label
              className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-slate-400"
              htmlFor="register-confirm-password"
            >
              Confirm Password
            </label>
            <input
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-950 placeholder-slate-500 transition focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500/50 dark:border-white/10 dark:bg-white/5 dark:text-white"
              id="register-confirm-password"
              onChange={(event) => setConfirmPassword(event.target.value)}
              required
              type="password"
              value={confirmPassword}
            />
            {passwordsDiffer ? (
              <p className="mt-2 text-sm font-medium text-red-400">
                Passwords do not match
              </p>
            ) : null}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label
                className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-slate-400"
                htmlFor="register-age"
              >
                Age
              </label>
              <input
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-950 placeholder-slate-500 transition focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500/50 dark:border-white/10 dark:bg-white/5 dark:text-white"
                id="register-age"
                max="100"
                min="13"
                onChange={(event) => setAge(event.target.value)}
                placeholder="24"
                type="number"
                value={age}
              />
            </div>

            <div>
              <label
                className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-slate-400"
                htmlFor="register-gender"
              >
                Gender
              </label>
              <select
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-950 transition focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500/50 dark:border-white/10 dark:bg-[#171b28] dark:text-white"
                id="register-gender"
                onChange={(event) => setGender(event.target.value)}
                value={gender}
              >
                <option value="">Select gender (optional)</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
                <option value="Prefer not to say">Prefer not to say</option>
              </select>
            </div>
          </div>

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
                Creating account...
              </span>
            ) : (
              "Register"
            )}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-500">
          Already registered?{" "}
          <button
            className="font-semibold text-indigo-400 hover:text-indigo-300"
            onClick={onShowLogin}
            type="button"
          >
            Login
          </button>
        </p>
        </div>
      </section>
    </main>
  );
}

export default Register;
