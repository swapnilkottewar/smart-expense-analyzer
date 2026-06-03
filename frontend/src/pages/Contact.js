import { useState } from "react";
import API from "../services/api";

function isValidEmail(email) {
  return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email);
}

function Contact({ notify, user }) {
  const [form, setForm] = useState({
    email: "",
    message: "",
    name: user?.full_name || user?.username || "",
  });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  function updateForm(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    if (!form.name.trim() || !form.email.trim() || !form.message.trim()) {
      setError("Name, email, and message are required.");
      return;
    }

    if (!isValidEmail(form.email.trim())) {
      setError("Enter a valid email address.");
      return;
    }

    setSubmitting(true);
    try {
      await API.post("/contact", {
        email: form.email.trim(),
        message: form.message.trim(),
        name: form.name.trim(),
      });
      setForm({ email: "", message: "", name: user?.full_name || user?.username || "" });
      setSent(true);
      notify("Message sent successfully.");
    } catch (err) {
      setError(err.response?.data?.error || "Unable to send message.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="p-4 sm:p-6 lg:p-8">
      <div className="grid max-w-4xl grid-cols-1 gap-6 lg:grid-cols-5">
        <aside className="h-fit rounded-2xl border border-white/5 bg-[#1e2435] p-6 lg:col-span-2">
          <div className="mb-4 grid h-12 w-12 place-items-center rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600">
            <svg
              aria-hidden="true"
              className="h-5 w-5 text-white"
              fill="none"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              viewBox="0 0 24 24"
            >
              <path d="M4 4h16v16H4z" />
              <path d="m22 6-10 7L2 6" />
            </svg>
          </div>
          <h1 className="text-xl font-bold text-white">Get in Touch</h1>
          <p className="mb-6 mt-2 text-sm leading-6 text-slate-400">
            Have a question or feedback? Send a message and we'll get back to you.
          </p>

          <div>
            <div className="flex items-center gap-3 border-b border-white/5 py-3">
              <div className="grid h-8 w-8 place-items-center rounded-lg border border-indigo-500/20 bg-indigo-500/15 text-indigo-400">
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
                  <path d="M4 4h16v16H4z" />
                  <path d="m22 6-10 7L2 6" />
                </svg>
              </div>
              <div>
                <p className="text-xs text-slate-500">Email us at</p>
                <p className="text-sm font-medium text-indigo-400">
                  swapnilkottewar323@gmail.com
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 border-b border-white/5 py-3">
              <div className="grid h-8 w-8 place-items-center rounded-lg border border-green-500/20 bg-green-500/15 text-green-400">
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
                  <circle cx="12" cy="12" r="9" />
                  <path d="M12 7v5l3 2" />
                </svg>
              </div>
              <div>
                <p className="text-xs text-slate-500">Response Time</p>
                <p className="text-sm font-medium text-slate-300">
                  Usually within 24 hours
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 py-3">
              <div className="grid h-8 w-8 place-items-center rounded-lg border border-purple-500/20 bg-purple-500/15 text-purple-400">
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
                  <path d="M12 3 5 6v5c0 5 3 8 7 10 4-2 7-5 7-10V6z" />
                  <path d="m9 12 2 2 4-4" />
                </svg>
              </div>
              <div>
                <p className="text-xs text-slate-500">Support Hours</p>
                <p className="text-sm font-medium text-slate-300">
                  Mon-Fri, 9 AM - 6 PM IST
                </p>
              </div>
            </div>
          </div>
        </aside>

        <div className="rounded-2xl border border-white/5 bg-[#1e2435] p-6 lg:col-span-3">
          {sent ? (
            <div className="py-8 text-center">
              <div className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-full border border-green-500/20 bg-green-500/15">
                <svg
                  aria-hidden="true"
                  className="h-8 w-8 text-green-400"
                  fill="none"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  viewBox="0 0 24 24"
                >
                  <path d="m5 13 4 4L19 7" />
                </svg>
              </div>
              <h2 className="mb-2 text-xl font-bold text-white">Message Sent!</h2>
              <p className="text-sm leading-6 text-slate-400">
                Thanks for reaching out. We'll reply to
                {" "}swapnilkottewar323@gmail.com within 24 hours.
              </p>
              <button
                className="mt-4 text-sm font-medium text-indigo-400 transition hover:text-indigo-300"
                onClick={() => {
                  setSent(false);
                  setError("");
                  setForm({ email: "", message: "", name: user?.full_name || user?.username || "" });
                }}
                type="button"
              >
                Send another message
              </button>
            </div>
          ) : (
            <>
              <h2 className="mb-1 text-lg font-semibold text-white">Send a Message</h2>
              <p className="mb-6 text-sm text-slate-400">We read every message.</p>

              <form onSubmit={handleSubmit}>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      className="mb-1.5 block text-[11px] font-medium uppercase tracking-wide text-slate-400"
                      htmlFor="name"
                    >
                      Name
                    </label>
                    <input
                      className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white placeholder-slate-500 transition focus:border-indigo-500/50 focus:outline-none focus:ring-1 focus:ring-indigo-500/30"
                      id="name"
                      name="name"
                      onChange={updateForm}
                      required
                      type="text"
                      value={form.name}
                    />
                  </div>
                  <div>
                    <label
                      className="mb-1.5 block text-[11px] font-medium uppercase tracking-wide text-slate-400"
                      htmlFor="email"
                    >
                      Email
                    </label>
                    <input
                      className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white placeholder-slate-500 transition focus:border-indigo-500/50 focus:outline-none focus:ring-1 focus:ring-indigo-500/30"
                      id="email"
                      name="email"
                      onChange={updateForm}
                      required
                      type="email"
                      value={form.email}
                    />
                  </div>
                </div>

                <div className="mt-4">
                  <label
                    className="mb-1.5 block text-[11px] font-medium uppercase tracking-wide text-slate-400"
                    htmlFor="message"
                  >
                    Message
                  </label>
                  <textarea
                    className="w-full resize-none rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white placeholder-slate-500 transition focus:border-indigo-500/50 focus:outline-none focus:ring-1 focus:ring-indigo-500/30"
                    id="message"
                    name="message"
                    onChange={updateForm}
                    required
                    rows="5"
                    value={form.message}
                  />
                </div>

                {error ? (
                  <div className="mt-5 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm font-medium text-red-400">
                    {error}
                  </div>
                ) : null}

                <button
                  className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 py-3 text-sm font-semibold text-white shadow-[0_4px_12px_rgba(99,102,241,0.3)] transition-all duration-200 hover:from-indigo-600 hover:to-purple-700 disabled:cursor-not-allowed disabled:opacity-70"
                  disabled={submitting}
                  type="submit"
                >
                  {submitting ? (
                    <>
                      <svg
                        aria-hidden="true"
                        className="h-3.5 w-3.5 animate-spin"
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
                      Sending...
                    </>
                  ) : (
                    <>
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
                        <path d="m22 2-7 20-4-9-9-4z" />
                        <path d="M22 2 11 13" />
                      </svg>
                      Send Message
                    </>
                  )}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </section>
  );
}

export default Contact;
