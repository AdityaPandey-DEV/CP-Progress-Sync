import type { Metadata, Viewport } from 'next';
import { Nav } from '@/components/Nav';
import { ServiceWorker } from '@/components/ServiceWorker';
import './globals.css';

export const metadata: Metadata = {
  title: 'CP Revision · Aditya Pandey',
  description: 'Spaced-repetition revision for my 630+ solved LeetCode and Codeforces problems. Works offline.',
  manifest: '/manifest.webmanifest',
  appleWebApp: { capable: true, title: 'CP Revision', statusBarStyle: 'default' },
  icons: { icon: '/icons/icon-192.png', apple: '/icons/apple-touch-icon.png' },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#0f0f12' },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <a className="skip" href="#main">Skip to content</a>
        <Nav />
        <main id="main" className="wrap">{children}</main>
        <ServiceWorker />
      </body>
    </html>
  );
}
