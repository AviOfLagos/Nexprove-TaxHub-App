import type { Metadata } from 'next';
import { DM_Sans, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const textFont = DM_Sans({ subsets: ['latin'], variable: '--font-sans' });
const monoFont = JetBrains_Mono({ subsets: ['latin'], variable: '--font-mono' });

export const metadata: Metadata = {
  title: 'Nexprove TaxHub',
  description: 'AI-powered Nigerian tax filing platform',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${textFont.variable} ${monoFont.variable}`} style={{ fontFamily: 'var(--font-sans), sans-serif' }}>
        {children}
      </body>
    </html>
  );
}
