import type { Metadata } from 'next'
import { Bricolage_Grotesque, DM_Sans } from 'next/font/google'
import './globals.css'
import Link from 'next/link'
import AuthProvider from '@/components/AuthProvider'
import AccountButton from '@/components/AccountButton'
import SoundToggle from '@/components/SoundToggle'
import ThemeToggle from '@/components/ThemeToggle'

const display = Bricolage_Grotesque({ subsets: ['latin'], variable: '--font-display' })
const sans = DM_Sans({ subsets: ['latin'], variable: '--font-sans' })

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: 'Would You Rather',
  description: 'Tap a side. See what % of the crowd agrees. A fresh daily set + endless free play.',
  openGraph: {
    title: 'Would You Rather',
    description: 'Tap a side. See what % of the crowd agrees.',
    type: 'website',
  },
}

// Set the saved theme before paint to avoid a flash of the wrong mode.
const themeScript = `(function(){try{var t=localStorage.getItem('wyr:theme');if(t==='dark'||(!t&&window.matchMedia('(prefers-color-scheme: dark)').matches))document.documentElement.classList.add('dark')}catch(e){}})()`

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className={`${display.variable} ${sans.variable} font-sans min-h-screen flex flex-col text-ink`}>
        <AuthProvider />

        <nav className="sticky top-0 z-30 bg-paper/90 backdrop-blur-sm border-b-2 border-ink">
          <div className="max-w-4xl mx-auto flex items-center justify-between gap-4 px-4 sm:px-6 py-3">
            <Link href="/" className="group flex items-center gap-2">
              <span className="grid place-items-center w-8 h-8 rounded-xl bg-sun border-2 border-ink shadow-pop-sm font-display font-extrabold text-coal leading-none rotate-[-4deg] group-hover:rotate-0 transition-transform">
                ?
              </span>
              <span className="font-display font-extrabold text-lg tracking-tight">Would You Rather</span>
            </Link>
            <div className="flex items-center gap-2 text-sm font-semibold">
              <Link href="/" className="px-3 py-1.5 rounded-full border-2 border-transparent hover:border-ink transition-colors">
                Daily
              </Link>
              <Link href="/play" className="press px-3 py-1.5 rounded-full bg-teal text-cream border-2 border-ink shadow-pop-sm">
                Free play
              </Link>
              <AccountButton />
              <SoundToggle />
              <ThemeToggle />
            </div>
          </div>
        </nav>

        <main className="flex-1 w-full max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-12 flex flex-col items-center">
          {children}
        </main>

        <footer className="border-t-2 border-ink/15 py-6 text-center text-xs font-medium text-ink/50 space-x-2">
          <span>Percentages are real — everyone votes on the same questions.</span>
          <a href="mailto:hello@wouldyourather.app" className="underline underline-offset-2 hover:text-ink transition-colors">Contact</a>
        </footer>
      </body>
    </html>
  )
}
