import { useEffect, useRef, useState } from "react";

const menuItems = [
  { label: "Settings", path: "/settings" },
  { label: "Help", path: "/help" },
  { label: "Contact", path: "/contact" },
];

function currentPageLabel(activePath) {
  if (activePath === "/expenses") {
    return "Expenses";
  }
  if (activePath === "/insights") {
    return "Insights";
  }
  if (activePath === "/settings") {
    return "Settings";
  }
  if (activePath === "/help") {
    return "Help";
  }
  if (activePath === "/contact") {
    return "Contact";
  }
  return "Dashboard";
}

function ThemeToggle({ darkMode, onToggle, compact = false }) {
  return (
    <button
      aria-label={darkMode ? "Switch to light mode" : "Switch to dark mode"}
      aria-pressed={darkMode}
      className={`flex items-center gap-2 rounded-full transition ${
        compact ? "w-full justify-between px-3 py-2.5" : "justify-center"
      }`}
      onClick={onToggle}
      type="button"
    >
      {compact ? (
        <span className="text-sm font-medium text-slate-600 dark:text-gray-300">
          Theme
        </span>
      ) : null}
      <span
        className={`relative flex h-8 w-14 items-center rounded-full transition-all duration-300 ${
          darkMode ? "bg-slate-700" : "bg-gray-300"
        }`}
      >
        <span
          aria-hidden="true"
          className={`absolute grid h-6 w-6 transform place-items-center rounded-full bg-white text-sm shadow-md transition-all duration-300 ${
            darkMode ? "translate-x-7" : "translate-x-1"
          }`}
        >
          {darkMode ? "🌙" : "☀️"}
        </span>
      </span>
    </button>
  );
}

function Navbar({ activePath, darkMode, onDarkModeToggle, onNavigate, user }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);
  const firstName = user?.full_name?.split(" ")[0] || user?.username || "User";
  const initial = firstName.charAt(0).toUpperCase();

  useEffect(() => {
    function handleClickOutside(event) {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setMenuOpen(false);
      }
    }

    if (menuOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [menuOpen]);

  function handleNavigate(path) {
    onNavigate(path);
    setMenuOpen(false);
  }

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white dark:border-white/5 dark:bg-[#161b27]">
      <div className="flex h-14 items-center justify-between px-4 sm:px-6 lg:px-8">
        <button
          className="flex min-w-0 items-center gap-3 text-left"
          onClick={() => handleNavigate("/dashboard")}
          type="button"
        >
          <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 text-lg font-bold text-white shadow-[0_4px_20px_rgba(99,102,241,0.35)]">
            &#8377;
          </div>
          <div className="min-w-0">
            <h1 className="truncate text-base font-semibold text-slate-950 dark:text-white">
              Smart Expense Analyzer
            </h1>
            <span className="sr-only">{currentPageLabel(activePath)}</span>
            <p className="hidden text-xs text-slate-500 dark:text-slate-400 sm:block">
              Spending intelligence
            </p>
          </div>
        </button>

        <div className="relative flex items-center gap-3" ref={menuRef}>
          <div className="hidden text-right sm:block">
            <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
              {firstName}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Personal account
            </p>
          </div>
          <div className="relative grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-indigo-400 to-purple-500 text-sm font-semibold text-white">
            {initial}
            <span className="absolute bottom-0 right-0 h-2 w-2 rounded-full bg-green-400 ring-2 ring-white dark:ring-[#161b27]" />
          </div>
          <div className="hidden sm:block">
            <ThemeToggle darkMode={darkMode} onToggle={onDarkModeToggle} />
          </div>
          <button
            aria-expanded={menuOpen}
            aria-label="Open menu"
            className="grid h-10 w-10 place-items-center rounded-lg border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50 dark:border-white/10 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10"
            onClick={() => setMenuOpen((current) => !current)}
            type="button"
          >
            <svg
              aria-hidden="true"
              className="h-5 w-5"
              fill="none"
              stroke="currentColor"
              strokeLinecap="round"
              strokeWidth="2"
              viewBox="0 0 24 24"
            >
              <path d="M4 7h16" />
              <path d="M4 12h16" />
              <path d="M4 17h16" />
            </svg>
          </button>

          {menuOpen ? (
            <div className="absolute right-0 top-12 w-[min(18rem,calc(100vw-2rem))] origin-top-right rounded-xl border border-slate-200 bg-white p-3 opacity-100 shadow-2xl backdrop-blur-sm transition duration-150 dark:border-white/10 dark:bg-[#1e2435]">
              <p className="px-3 text-xs font-semibold uppercase text-slate-400 dark:text-slate-500">
                Menu
              </p>
              <div className="mt-2 space-y-1">
                <div className="rounded-lg transition hover:bg-slate-50 dark:hover:bg-white/5 sm:hidden">
                  <ThemeToggle compact darkMode={darkMode} onToggle={onDarkModeToggle} />
                </div>
                {menuItems.map((item) => {
                  const isActive = activePath === item.path;

                  return (
                    <button
                      className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm font-medium transition ${
                        isActive
                          ? "border border-indigo-500/20 bg-indigo-50 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300"
                          : "text-slate-600 hover:bg-slate-50 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-white"
                      }`}
                      key={item.path}
                      onClick={() => handleNavigate(item.path)}
                      type="button"
                    >
                      <span>{item.label}</span>
                      {isActive ? <span className="h-2 w-2 rounded-full bg-green-500" /> : null}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </header>
  );
}

export default Navbar;
