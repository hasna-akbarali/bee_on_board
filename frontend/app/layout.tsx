import type { Metadata } from 'next';
import '@carbon/styles/css/styles.css';
import './globals.css';
import Navbar from '@/components/Navbar';

export const metadata: Metadata = {
  title: 'BeeOnboard — AI-Powered IBM Onboarding',
  description: 'Your AI-powered onboarding companion for IBM new hires.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <div className="cds--white">
          <Navbar />
          <main style={{ paddingTop: '3rem' }}>
            {children}
          </main>
        </div>
      </body>
    </html>
  );
}
