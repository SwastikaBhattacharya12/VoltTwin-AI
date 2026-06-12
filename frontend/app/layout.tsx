import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { Toaster } from '@/components/ui/toaster';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'VoltTwin AI | EV Battery Digital Twin',
  description:
    'Advanced AI-powered digital twin platform for EV battery monitoring, health prediction, and lifecycle optimization.',
  keywords: ['EV battery', 'digital twin', 'AI', 'battery health', 'predictive maintenance'],
  authors: [{ name: 'VoltTwin AI' }],
  openGraph: {
    title: 'VoltTwin AI | EV Battery Digital Twin',
    description: 'Advanced AI-powered digital twin platform for EV battery monitoring',
    type: 'website',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body className={`${inter.variable} font-sans antialiased bg-background text-white`}>
        {children}
        <Toaster />
      </body>
    </html>
  );
}
