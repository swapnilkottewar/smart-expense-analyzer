import { useCallback, useEffect, useState } from "react";
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from "react-router-dom";
import ConfirmDialog from "./components/ConfirmDialog";
import Dashboard from "./components/Dashboard";
import Navbar from "./components/Navbar";
import Sidebar from "./components/Sidebar";
import Toast from "./components/Toast";
import API from "./services/api";
import Budgets from "./pages/Budgets";
import Chat from "./pages/Chat";
import Contact from "./pages/Contact";
import Expenses from "./pages/Expenses";
import Help from "./pages/Help";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Reports from "./pages/Reports";
import Settings from "./pages/Settings";

function normalizeUser(userData) {
  const userId = userData?.user_id || userData?.id;

  if (!userId) {
    return null;
  }

  return {
    ...userData,
    id: userId,
    user_id: userId,
  };
}

function readStoredUser() {
  const storedUser = localStorage.getItem("user");

  try {
    const parsedUser = storedUser ? JSON.parse(storedUser) : null;
    const normalizedUser = normalizeUser(parsedUser);

    if (parsedUser && !normalizedUser) {
      localStorage.removeItem("user");
      localStorage.removeItem("user_id");
    }

    if (normalizedUser) {
      localStorage.setItem("user", JSON.stringify(normalizedUser));
      localStorage.setItem("user_id", normalizedUser.user_id);
    }

    return normalizedUser;
  } catch {
    localStorage.removeItem("user");
    localStorage.removeItem("user_id");
    return null;
  }
}

function AppShell() {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState(readStoredUser);
  const [darkMode, setDarkMode] = useState(
    () => localStorage.getItem("theme") === "dark"
  );
  const [toast, setToast] = useState(null);
  const [confirmAction, setConfirmAction] = useState(null);
  const [dataVersion, setDataVersion] = useState(0);

  const notify = useCallback((message, type = "success") => {
    setToast({ message, type });
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", darkMode);
    localStorage.setItem("theme", darkMode ? "dark" : "light");
  }, [darkMode]);

  useEffect(() => {
    if (!toast) {
      return undefined;
    }

    const timeout = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(timeout);
  }, [toast]);

  const updateStoredUser = useCallback((userData) => {
    const normalizedUser = normalizeUser(userData);
    if (!normalizedUser) {
      return;
    }

    localStorage.setItem("user", JSON.stringify(normalizedUser));
    localStorage.setItem("user_id", normalizedUser.user_id);
    setUser(normalizedUser);
  }, []);

  function handleAuth(userData) {
    updateStoredUser(userData);
    navigate("/dashboard", { replace: true });
  }

  const handleLogout = useCallback(() => {
    localStorage.removeItem("user");
    localStorage.removeItem("user_id");
    setUser(null);
    navigate("/login", { replace: true });
  }, [navigate]);

  function requestClearData() {
    setConfirmAction({
      confirmLabel: "Clear data",
      danger: true,
      message: "Are you sure you want to delete all your expenses?",
      onConfirm: async () => {
        await API.delete("/expenses/clear");
        setDataVersion((current) => current + 1);
        notify("Expense data cleared.");
        navigate("/dashboard");
      },
      title: "Clear All Data",
    });
  }

  function requestDeleteAccount() {
    setConfirmAction({
      confirmLabel: "Delete account",
      danger: true,
      message:
        "This permanently deletes your account and all associated expenses.",
      onConfirm: async () => {
        await API.delete("/user/delete");
        notify("Account deleted.");
        handleLogout();
      },
      title: "Delete this account?",
    });
  }

  async function runConfirmedAction() {
    const action = confirmAction;
    if (!action) {
      return;
    }

    setConfirmAction(null);
    try {
      await action.onConfirm();
    } catch (err) {
      notify(err.response?.data?.error || "Action failed.", "error");
    }
  }

  function navigateTo(destination) {
    const pathMap = {
      dashboard: "/dashboard",
      expenses: "/expenses",
      budgets: "/budgets",
      insights: "/insights",
      chat: "/chat",
    };

    navigate(pathMap[destination] || destination || "/dashboard");
  }

  if (!user) {
    return (
      <>
        <Toast onClose={() => setToast(null)} toast={toast} />
        <Routes>
          <Route
            element={<Register onRegister={handleAuth} onShowLogin={() => navigate("/login")} />}
            path="/register"
          />
          <Route
            element={<Login onLogin={handleAuth} onShowRegister={() => navigate("/register")} />}
            path="/login"
          />
          <Route element={<Navigate replace to="/login" />} path="*" />
        </Routes>
      </>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-950 dark:bg-[#0f1117] dark:text-white">
      <Navbar
        activePath={location.pathname === "/" ? "/dashboard" : location.pathname}
        darkMode={darkMode}
        onDarkModeToggle={() => setDarkMode((current) => !current)}
        onNavigate={navigateTo}
        user={user}
      />
      <div className="flex min-h-[calc(100vh-3.5rem)] bg-slate-50 dark:bg-[#0f1117]">
        <Sidebar />
        <main className="min-w-0 flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 dark:text-gray-100">
          <Routes>
            <Route element={<Navigate replace to="/dashboard" />} path="/" />
            <Route
              element={
                <Dashboard
                  key={`dashboard-${dataVersion}`}
                  focus="dashboard"
                  darkMode={darkMode}
                  onNavigate={navigateTo}
                  user={user}
                />
              }
              path="/dashboard"
            />
            <Route
              element={<Expenses key={`expenses-${dataVersion}`} />}
              path="/expenses"
            />
            <Route
              element={<Budgets key={`budgets-${dataVersion}`} />}
              path="/budgets"
            />
            <Route
              element={
                <Dashboard
                  key={`insights-${dataVersion}`}
                  focus="insights"
                  darkMode={darkMode}
                  onNavigate={navigateTo}
                  user={user}
                />
              }
              path="/insights"
            />
            <Route element={<Chat />} path="/chat" />
            <Route element={<Reports />} path="/reports" />
            <Route
              element={
                <Settings
                  notify={notify}
                  onClearData={requestClearData}
                  onDeleteAccount={requestDeleteAccount}
                  onLogout={handleLogout}
                  onUserUpdate={updateStoredUser}
                  user={user}
                />
              }
              path="/settings"
            />
            <Route element={<Help />} path="/help" />
            <Route element={<Contact notify={notify} user={user} />} path="/contact" />
            <Route element={<Navigate replace to="/dashboard" />} path="*" />
          </Routes>
        </main>
      </div>
      <ConfirmDialog
        action={confirmAction}
        onCancel={() => setConfirmAction(null)}
        onConfirm={runConfirmedAction}
      />
      <Toast onClose={() => setToast(null)} toast={toast} />
    </div>
  );
}

function App() {
  return (
    <BrowserRouter future={{ v7_relativeSplatPath: true, v7_startTransition: true }}>
      <AppShell />
    </BrowserRouter>
  );
}

export default App;
