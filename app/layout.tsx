import type { Metadata } from 'next'
import { Outfit } from 'next/font/google'
import './globals.css'
import Link from 'next/link'
import ThemeToggle from '@/components/ThemeToggle'

const outfit = Outfit({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'DailyPolly',
  description: "A new question every day. Vote anonymously and see where everyone lands.",
  openGraph: {
    title: 'DailyPolly',
    description: "A new question every day. Vote anonymously and see where everyone lands.",
    type: 'website',
  },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: `(function(){try{var t=localStorage.getItem('theme');if(t==='dark')document.documentElement.classList.add('dark')}catch(e){}})()` }} />
      </head>
      <body className={`${outfit.className} text-stone-900 dark:text-amber-50 min-h-screen relative overflow-x-hidden`}>

        {/* Animated cloud blobs */}
        <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
          <div className="blob-1 absolute -top-40 -left-24 w-[500px] h-[420px] sm:w-[700px] sm:h-[520px] rounded-full bg-amber-400/45 dark:bg-amber-600/20 blur-[120px] dark:blur-[140px]" />
          <div className="blob-2 absolute -top-10 right-0 w-[380px] h-[320px] sm:w-[550px] sm:h-[420px] rounded-full bg-orange-400/40 dark:bg-orange-500/15 blur-[100px] dark:blur-[120px]" />
          <div className="blob-3 absolute top-1/3 left-1/4 w-[600px] h-[260px] sm:w-[850px] sm:h-[320px] rounded-[60%] bg-yellow-300/40 dark:bg-amber-500/10 blur-[130px] dark:blur-[160px]" />
          <div className="blob-4 absolute top-1/2 right-1/4 w-[340px] h-[340px] sm:w-[480px] sm:h-[480px] rounded-full bg-amber-300/40 dark:bg-orange-700/12 blur-[110px] dark:blur-[130px]" />
          <div className="blob-5 absolute bottom-10 -left-10 w-[420px] h-[300px] sm:w-[580px] sm:h-[400px] rounded-full bg-orange-300/40 dark:bg-amber-700/15 blur-[110px] dark:blur-[130px]" />
          <div className="blob-6 absolute bottom-0 right-0 w-[380px] h-[280px] sm:w-[520px] sm:h-[360px] rounded-full bg-amber-400/35 dark:bg-orange-600/12 blur-[100px] dark:blur-[120px]" />
        </div>

        {/* Nav */}
        <nav className="sticky top-0 z-20 backdrop-blur-md bg-[#fce9c6]/70 dark:bg-[#130a03]/75 border-b border-amber-200/60 dark:border-amber-800/20 px-4 sm:px-6 py-3 sm:py-4">
          <div className="max-w-5xl mx-auto flex items-center justify-between gap-4">
            <Link href="/" className="text-lg sm:text-xl font-extrabold tracking-tight text-stone-800 dark:text-amber-100 hover:text-amber-700 dark:hover:text-amber-300 transition-colors shrink-0">
              DailyPolly
            </Link>
            <div className="flex items-center gap-3 sm:gap-5 text-sm font-medium text-stone-500 dark:text-stone-400">
              <Link href="/archive" className="hover:text-amber-700 dark:hover:text-amber-300 transition-colors">Archive</Link>
              <Link href="/submit" className="hover:text-amber-700 dark:hover:text-amber-300 transition-colors">Submit</Link>
              <Link href="/support" className="hidden sm:inline hover:text-amber-700 dark:hover:text-amber-300 transition-colors">Support</Link>
              <ThemeToggle />
            </div>
          </div>
        </nav>

        <main className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 py-10 sm:py-16">
          {children}
        </main>

        <footer className="relative z-10 border-t border-amber-200/60 dark:border-amber-900/20 py-6 sm:py-8 text-center text-sm text-stone-400 dark:text-stone-600">
          <a href="mailto:support@dailypolly.com" className="hover:text-amber-700 dark:hover:text-amber-400 transition-colors">support@dailypolly.com</a>
          {' · '}
          <Link href="/support" className="hover:text-amber-700 dark:hover:text-amber-400 transition-colors">Support</Link>
        </footer>

      </body>
    </html>
  )
}
