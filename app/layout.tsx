import type { Metadata, Viewport } from 'next'
import { Geist, Geist_Mono, League_Gothic } from 'next/font/google'
import './globals.css'

const geist = Geist({
  variable: '--font-geist',
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  display: 'swap',
})

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
  weight: ['400', '500'],
  display: 'swap',
})

const leagueGothic = League_Gothic({
  variable: '--font-league-gothic',
  subsets: ['latin'],
  weight: '400',
  display: 'swap',
})


export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
}

export const metadata: Metadata = {
  metadataBase: new URL('https://portofoliotmj.vercel.app'),
  alternates: { canonical: '/' },
  title: 'Tri Muhammad Jidan — Broadcast Engineer',
  description:
    'Broadcast & livestream operator with 7+ years on live esports production crews — switching, graphics, audio and encoding for Valorant, Mobile Legends, PUBG Mobile and Free Fire events.',
  keywords: [
    'broadcast operator',
    'livestream operator',
    'esports production',
    'vMix',
    'OBS Studio',
    'live graphics',
    'audio operator',
    'in-game observer',
  ],
  authors: [{ name: 'Tri Muhammad Jidan' }],
  openGraph: {
    title: 'Tri Muhammad Jidan — Broadcast Engineer',
    description:
      'Broadcast & livestream operator with 7+ years on live esports production crews.',
    type: 'website',
    url: '/',
    locale: 'en_US',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Tri Muhammad Jidan — Broadcast Engineer',
    description:
      'Broadcast & livestream operator with 7+ years on live esports production crews.',
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      data-theme="dark"
      className={`${geist.variable} ${geistMono.variable} ${leagueGothic.variable}`}
      suppressHydrationWarning
    >
      <head>
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body>
        <a href="#main-content" className="sr-only skip-link">
          Skip to main content
        </a>
        {children}
      </body>
    </html>
  )
}
