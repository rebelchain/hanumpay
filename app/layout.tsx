import type { Metadata } from 'next';
import localFont from 'next/font/local';
import { GeistMono } from 'geist/font/mono';
import './globals.css';
import { HanumPayProvider } from '@/lib/hanumpay-store';
import { RoleProvider } from '@/lib/role-context';

const switzer = localFont({
  src: [
    { path: './fonts/Switzer-Regular.woff2', weight: '400', style: 'normal' },
    { path: './fonts/Switzer-Medium.woff2', weight: '500', style: 'normal' },
    { path: './fonts/Switzer-Semibold.woff2', weight: '600', style: 'normal' },
  ],
  variable: '--font-switzer',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'HanumPay — Working Capital Credit & Verified Payee Layer for MSMEs',
  description:
    'On-chain working capital credit, ERC-8004 Confirmation of Payee, and verified QR sales ledger for small merchants on QDay Aevum Testnet.',
  icons: {
    icon: [
      { url: '/icon.png', type: 'image/png' },
      { url: '/hanumpay-logo.png', type: 'image/png' },
    ],
    apple: [{ url: '/apple-icon.png', type: 'image/png' }],
  },
  openGraph: {
    title: 'HanumPay — Working Capital Credit & Verified Payee Layer for MSMEs',
    description:
      'Turn daily QR sales into fair tUSD8 working capital limits guarded by smart-contract AI constraints and ERC-8004 payee verification.',
    type: 'website',
    images: [
      {
        url: '/og-meet-hanumpay.png',
        width: 1600,
        height: 900,
        alt: 'Meet HanumPay — Gasless QR sales, contract-bounded working capital, and ERC-8004 Confirmation of Payee',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'HanumPay — Working Capital Credit & Verified Payee Layer for MSMEs',
    description:
      'Turn daily QR sales into fair tUSD8 working capital limits guarded by smart-contract AI constraints and ERC-8004 payee verification.',
    images: ['/og-meet-hanumpay.png'],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${switzer.variable} ${GeistMono.variable}`}>
      <body suppressHydrationWarning className="min-h-screen bg-[#F5F7F5] text-[#151619]">
        <RoleProvider>
          <HanumPayProvider>{children}</HanumPayProvider>
        </RoleProvider>
      </body>
    </html>
  );
}
