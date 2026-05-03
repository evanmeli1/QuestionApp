export const metadata = {
  title: 'Support | DailyPolly',
}

export default function SupportPage() {
  return (
    <div className="max-w-xl mx-auto space-y-10">
      <div className="space-y-2">
        <h1 className="text-3xl font-extrabold text-stone-900 dark:text-amber-50">Support</h1>
        <p className="text-stone-500 dark:text-stone-400">Got a question, issue, or just want to say hi?</p>
      </div>

      <div className="space-y-4">
        <div className="bg-[#fef3d8]/80 dark:bg-amber-950/40 backdrop-blur-sm border border-amber-200/60 dark:border-amber-800/25 rounded-2xl p-6 space-y-2">
          <p className="font-semibold text-stone-800 dark:text-amber-100">Email us</p>
          <p className="text-stone-500 dark:text-stone-400 text-sm">We read every message.</p>
          <a
            href="mailto:support@dailypolly.com"
            className="inline-block mt-1 text-amber-600 dark:text-amber-400 font-semibold hover:underline"
          >
            support@dailypolly.com
          </a>
        </div>

        <div className="bg-[#fef3d8]/80 dark:bg-amber-950/40 backdrop-blur-sm border border-amber-200/60 dark:border-amber-800/25 rounded-2xl p-6 space-y-3">
          <p className="font-semibold text-stone-800 dark:text-amber-100">FAQ</p>
          <div className="space-y-5 text-sm text-stone-600 dark:text-stone-300">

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
              <p className="mt-0.5">After voting on the main question, you can pick a category to influence tomorrow's question. The most-voted category shapes what drops next. Your vote actually matters.</p>
            </div>

            <div>
              <p className="font-medium text-stone-800 dark:text-amber-200">What is a sponsored question?</p>
              <p className="mt-0.5">A bonus question that shows up after users answer the main daily question. Anyone can pay to have their question featured. We review everything before it goes live.</p>
            </div>

            <div>
              <p className="font-medium text-stone-800 dark:text-amber-200">How does sponsoring a question work?</p>
              <p className="mt-0.5">Head to the <a href="/submit" className="text-amber-600 dark:text-amber-400 hover:underline">Sponsor</a> page, fill out your question and pick a duration (1hr, 12hr, or 24hr). Pay via Stripe and we review it within 24 hours. If approved, it goes live at the next available slot. If rejected, refunds are at our discretion depending on the reason.</p>
            </div>

            <div>
              <p className="font-medium text-stone-800 dark:text-amber-200">What will get my question rejected?</p>
              <p className="mt-0.5">Anything offensive, inappropriate, or explicit gets rejected with no refund. Brand advertising and self-promotion also gets rejected with no refund. Keep it a genuine question people actually want to answer.</p>
            </div>

            <div>
              <p className="font-medium text-stone-800 dark:text-amber-200">Can I get a refund?</p>
              <p className="mt-0.5">Rule violations (offensive content, advertising) are non-refundable. For all other rejections, a 5% processing fee is deducted and the remaining 95% is refunded. Once a question is live, no refunds are issued.</p>
            </div>

            <div>
              <p className="font-medium text-stone-800 dark:text-amber-200">Will my question be changed?</p>
              <p className="mt-0.5">We may make minor edits to fix typos, grammar, or formatting before it goes live. The meaning of your question will never be changed.</p>
            </div>

            <div>
              <p className="font-medium text-stone-800 dark:text-amber-200">How long does review take?</p>
              <p className="mt-0.5">We aim to review within 24 hours but cannot guarantee a specific time. If your question is time-sensitive, email us after submitting.</p>
            </div>

            <div>
              <p className="font-medium text-stone-800 dark:text-amber-200">Can I sponsor the main daily question?</p>
              <p className="mt-0.5">Yes. $100 flat for a full 24-hour slot as the featured question of the day. You can do it directly from the <a href="/submit" className="text-amber-600 dark:text-amber-400 hover:underline">Sponsor</a> page.</p>
            </div>

            <div>
              <p className="font-medium text-stone-800 dark:text-amber-200">Is my data stored?</p>
              <p className="mt-0.5">No personal data, no accounts. Your IP is hashed (one-way encrypted) for duplicate-vote prevention only and never stored in plain text.</p>
            </div>

            <div>
              <p className="font-medium text-stone-800 dark:text-amber-200">Who runs DailyPolly?</p>
              <p className="mt-0.5">Just one person. Questions, feedback, and ideas are all welcome at the email above.</p>
            </div>

          </div>
        </div>
      </div>
    </div>
  )
}
