const sections = [
  {
    title: "App Overview",
    body:
      "Smart Expense Analyzer tracks spending, imports bank CSV files, visualizes category distribution, and estimates future monthly spend from historical totals.",
  },
  {
    title: "How CSV Upload Works",
    body:
      "The importer detects date, debit, credit, amount, title, and description columns. Debit rows become positive expenses, credit rows are skipped, and each imported expense is scoped to the signed-in user.",
  },
  {
    title: "ML Categorization",
    body:
      "Uploaded transaction titles are transformed with TF-IDF unigram and bigram features, then classified by a Logistic Regression model. Low-confidence predictions are marked as Other and logged for review.",
  },
  {
    title: "Prediction System",
    body:
      "Monthly totals are aggregated from positive expense values and passed into the trained forecasting model when enough history exists. The dashboard displays the next-month estimate beside trends and insights.",
  },
];

function Help() {
  return (
    <section className="space-y-6 p-4 sm:p-6 lg:p-8">
      <div>
        <p className="text-sm font-medium text-blue-600">Help</p>
        <h2 className="mt-1 text-2xl font-semibold text-slate-950 sm:text-3xl">
          Product Guide
        </h2>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
          Reference for the core workflows and intelligence features.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {sections.map((section) => (
          <article
            className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm"
            key={section.title}
          >
            <h3 className="text-base font-semibold text-slate-950">{section.title}</h3>
            <p className="mt-3 text-sm leading-6 text-slate-500">{section.body}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

export default Help;
