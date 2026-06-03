import { useEffect, useState } from "react";
import API from "../services/api";

function Settings({
  notify,
  onClearData,
  onDeleteAccount,
  onLogout,
  onUserUpdate,
  user,
}) {
  const [username, setUsername] = useState(user?.username || "");
  const [fullName, setFullName] = useState(user?.full_name || "");
  const [email, setEmail] = useState(user?.email || "");
  const [age, setAge] = useState(user?.age || "");
  const [gender, setGender] = useState(user?.gender || "");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let ignore = false;

    async function fetchUser() {
      setLoading(true);
      setError("");

      try {
        const response = await API.get("/user");
        if (!ignore) {
          const nextUser = response.data.user;
          setUsername(nextUser.username || "");
          setFullName(nextUser.full_name || "");
          setEmail(nextUser.email || "");
          setAge(nextUser.age || "");
          setGender(nextUser.gender || "");
          onUserUpdate(nextUser);
        }
      } catch (err) {
        if (!ignore) {
          setError(err.response?.data?.error || "Unable to load user settings.");
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    fetchUser();
    return () => {
      ignore = true;
    };
  }, [onUserUpdate]);

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setError("");

    try {
      const response = await API.put("/user/update", {
        username,
        full_name: fullName,
        email,
        age: age || null,
        gender: gender || null,
      });
      onUserUpdate(response.data.user);
      notify("User profile updated.");
    } catch (err) {
      setError(err.response?.data?.error || "Unable to update username.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="space-y-6 p-4 sm:p-6 lg:p-8">
      <div>
        <p className="text-sm font-medium text-blue-600">Settings</p>
        <h2 className="mt-1 text-2xl font-semibold text-slate-950 sm:text-3xl">
          Control Center
        </h2>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
          Manage your profile, data, and account from one place.
        </p>
      </div>

      <div className="space-y-6">
        <form
          className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm"
          onSubmit={handleSubmit}
        >
          <div className="border-b border-slate-100 pb-4">
            <p className="text-xs font-semibold uppercase text-blue-600">User</p>
            <h3 className="mt-1 text-base font-semibold text-slate-950">
              Profile Details
            </h3>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div>
              <p className="text-sm font-medium text-slate-700">Current username</p>
              <p className="mt-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-700">
                {user?.username || "User"}
              </p>
            </div>
            <div>
              <label className="text-sm font-medium text-slate-700" htmlFor="username">
                Rename username
              </label>
              <input
                className="mt-2 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                disabled={loading || saving}
                id="username"
                onChange={(event) => setUsername(event.target.value)}
                required
                type="text"
                value={username}
              />
            </div>
            <div>
              <label className="text-sm font-medium text-slate-700" htmlFor="full-name">
                Full name
              </label>
              <input
                className="mt-2 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                disabled={loading || saving}
                id="full-name"
                onChange={(event) => setFullName(event.target.value)}
                type="text"
                value={fullName}
              />
            </div>
            <div>
              <label className="text-sm font-medium text-slate-700" htmlFor="email">
                Email
              </label>
              <input
                className="mt-2 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                disabled={loading || saving}
                id="email"
                onChange={(event) => setEmail(event.target.value)}
                type="email"
                value={email}
              />
            </div>
            <div>
              <label className="text-sm font-medium text-slate-700" htmlFor="age">
                Age
              </label>
              <input
                className="mt-2 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                disabled={loading || saving}
                id="age"
                max="100"
                min="13"
                onChange={(event) => setAge(event.target.value)}
                type="number"
                value={age}
              />
            </div>
            <div>
              <label className="text-sm font-medium text-slate-700" htmlFor="gender">
                Gender
              </label>
              <select
                className="mt-2 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                disabled={loading || saving}
                id="gender"
                onChange={(event) => setGender(event.target.value)}
                value={gender}
              >
                <option value="">Select gender</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
                <option value="Prefer not to say">Prefer not to say</option>
              </select>
            </div>
          </div>

          {error ? (
            <div className="mt-5 rounded-lg border border-red-100 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
              {error}
            </div>
          ) : null}

          <button
            className="mt-5 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-70"
            disabled={loading || saving}
            type="submit"
          >
            {saving ? "Updating..." : "Update username"}
          </button>
        </form>

        <div className="rounded-lg border border-amber-100 bg-white p-5 shadow-sm">
          <div className="border-b border-amber-100 pb-4">
            <p className="text-xs font-semibold uppercase text-amber-700">
              Data Management
            </p>
            <h3 className="mt-1 text-base font-semibold text-slate-950">
              Expense Records
            </h3>
            <p className="mt-2 text-sm leading-6 text-slate-500">
              Clear imported and manually added expenses while keeping your account active.
            </p>
          </div>

          <button
            className="mt-5 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm font-semibold text-amber-800 transition hover:bg-amber-100"
            onClick={onClearData}
            type="button"
          >
            Clear All Data
          </button>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
          <div className="border-b border-slate-100 pb-4">
            <p className="text-xs font-semibold uppercase text-slate-500">Account</p>
            <h3 className="mt-1 text-base font-semibold text-slate-950">
              Session and Account
            </h3>
          </div>

          <div className="mt-5 flex flex-col gap-3 sm:flex-row">
            <button
              className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              onClick={onLogout}
              type="button"
            >
              Logout
            </button>
            <button
              className="rounded-lg border border-red-100 bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-700 transition hover:bg-red-100"
              onClick={onDeleteAccount}
              type="button"
            >
              ! Delete Account
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

export default Settings;
