import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { Providers } from '@/components/providers';
import { AnimatedBackground } from '@/components/layout/AnimatedBackground';
import { Footer } from '@/components/layout/Footer';

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  display: 'swap',
  variable: '--font-inter',
});

export const metadata: Metadata = {
  title: 'Reforge - One Video. Infinite Content.',
  description: 'Transform any YouTube video into 5 high-performing LinkedIn posts using AI.',
  icons: {
    icon: [
      { url: '/assets/favicon-16x16.png', sizes: '16x16', type: 'image/png' },
      { url: '/assets/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
      { url: '/assets/favicon.ico' },
    ],
    apple: { url: '/assets/apple-touch-icon.png', sizes: '180x180' },
    shortcut: '/assets/favicon.ico',
  },
  manifest: '/assets/site.webmanifest',
  openGraph: {
    title: 'Reforge — One Video. Infinite Content.',
    description: 'Transform any YouTube video into 5 high-performing LinkedIn posts using AI.',
    type: 'website',
    images: [{ url: '/assets/android-chrome-512x512.png', width: 512, height: 512, alt: 'Reforge' }],
  },
  twitter: {
    card: 'summary',
    title: 'Reforge — One Video. Infinite Content.',
    description: 'Transform any YouTube video into 5 high-performing LinkedIn posts using AI.',
    images: ['/assets/android-chrome-512x512.png'],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`dark ${inter.variable}`}>
      <body className={inter.className}>
        <AnimatedBackground />
        <div className="relative z-10">
          <Providers>{children}</Providers>
          <Footer />
        </div>
      </body>
    </html>
  );
}
