function Toast({ toast, onClose }) {
  if (!toast) {
    return null;
  }

  const toneClasses =
    toast.type === "error"
      ? "border-red-500/30 bg-[#1e2435] text-red-400"
      : "border-green-500/30 bg-[#1e2435] text-green-400";
  const dotClasses = toast.type === "error" ? "bg-red-400" : "bg-green-400";

  return (
    <div className="fixed bottom-6 right-6 z-50 w-[calc(100%-3rem)] max-w-sm">
      <div className={`rounded-xl border px-4 py-3 text-sm font-medium shadow-2xl ${toneClasses}`}>
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${dotClasses}`} />
            <p>{toast.message}</p>
          </div>
          <button
            className="ml-4 text-xs font-semibold text-slate-500 transition hover:text-slate-300"
            onClick={onClose}
            type="button"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

export default Toast;
