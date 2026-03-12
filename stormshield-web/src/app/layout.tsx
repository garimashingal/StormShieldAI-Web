import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'StormShield AI — Montgomery\'s Smart Flood & Weather Guardian',
  description: 'Real-time flood prediction and civic alert system designed for Montgomery, Alabama.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen font-sans">
        {/* Background gradients for dark/light themes */}
        <div className="fixed inset-0 -z-10 bg-gradient-to-tr from-[#00122e] via-[#001f3f] to-[#002d5e] dark:block hidden" />
        <div className="fixed inset-0 -z-10 bg-gradient-to-br from-[#f0f9ff] to-[#e1effe] block dark:hidden" />

        {children}
      </body>
    </html>
  );
}
