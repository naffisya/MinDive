import type { Metadata } from 'next';
import { DM_Sans, Playfair_Display, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';

const dmSans = DM_Sans({
  subsets: ['latin'],
  variable: '--font-sans',
});

const playfairDisplay = Playfair_Display({
  subsets: ['latin'],
  variable: '--font-serif',
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-display',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Midnive',
  description: 'Kenali pola keseharian dan rawat wellbeing bersama MinDive.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className="light" data-theme="light">
      <body className={`${dmSans.variable} ${playfairDisplay.variable} ${plusJakartaSans.variable} font-display antialiased`}>
        {children}
      </body>
    </html>
  );
}
