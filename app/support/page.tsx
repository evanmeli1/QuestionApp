export const metadata = {
  title: 'Support — DailyPolly',
}

export default function SupportPage() {
  return (
    <div className="max-w-xl mx-auto space-y-10">
      <div className="space-y-2">
        <h1 className="text-3xl font-extrabold text-stone-900 dark:text-amber-50">Support</h1>
        <p className="text-stone-500">Got a question, issue, or just want to say hi?</p>
      </div>

      <div className="space-y-4">
        <div className="bg-[#fef3d8]/80 dark:bg-amber-950/40 backdrop-blur-sm border border-amber-200/60 dark:border-amber-800/25 rounded-2xl p-6 space-y-2">
          <p className="font-semibold text-stone-800 dark:text-amber-100">Email us</p>
          <p className="text-stone-500 text-sm">We read every message.</p>
          <a
            href="mailto:support@dailypolly.com"
            className="inline-block mt-1 text-amber-600 dark:text-amber-400 font-semibold hover:underline"
          >
            support@dailypolly.com
          </a>
        </div>

        <div className="bg-[#fef3d8]/80 dark:bg-amber-950/40 backdrop-blur-sm border border-amber-200/60 dark:border-amber-800/25 rounded-2xl p-6 space-y-3">
          <p className="font-semibold text-stone-800 dark:text-amber-100">FAQ</p>
          <div className="space-y-4 text-sm text-stone-600 dark:text-stone-300">
            <div>
              <p className="font-medium text-stone-800 dark:text-amber-200">Can I vote more than once?</p>
              <p className="mt-0.5">No. One vote per question per device. Results are kept fair.</p>
            </div>
            <div>
              <p className="font-medium text-stone-800 dark:text-amber-200">When does the question change?</p>
              <p className="mt-0.5">Every day at midnight Pacific Time. The countdown on the homepage shows exactly how long you have left.</p>
            </div>
            <div>
              <p className="font-medium text-stone-800 dark:text-amber-200">How does the category vote work?</p>
              <p className="mt-0.5">After voting, you can pick a category (Politics, Sports, Tech, etc.) to influence tomorrow's question. The most-voted category wins and shapes what drops next.</p>
            </div>
            <div>
              <p className="font-medium text-stone-800 dark:text-amber-200">How do I submit a question?</p>
              <p className="mt-0.5">Hit <a href="/submit" className="text-amber-600 dark:text-amber-400 hover:underline">Submit</a> in the nav. The best ones make it to the daily feed.</p>
            </div>
            <div>
              <p className="font-medium text-stone-800 dark:text-amber-200">Is my data stored?</p>
              <p className="mt-0.5">No personal data, no accounts. Your IP is hashed (one-way encrypted) for duplicate-vote prevention only and never stored in plain text.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
