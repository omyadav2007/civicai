import type { Metadata } from 'next';
import './globals.css';
import './animations.css';
import './civic.css';
import AnimationController from '@/components/AnimationController';
import ParticleBackground from '@/components/ParticleBackground';
import { AuthProvider } from '@/lib/auth-context';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';

export const metadata: Metadata = {
  title: 'CivicAI — AI-Powered Civic Issue Reporting & Management',
  description:
    'Report potholes, garbage, water leaks, and civic infrastructure issues. Real-time tracking and citizen engagement.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="flex flex-col min-h-screen bg-slate-50 text-slate-900 antialiased">
        <AuthProvider>
          <ParticleBackground />
          <AnimationController />
          <Navbar />
          <main className="flex-1 flex flex-col">{children}</main>
          <Footer />
        </AuthProvider>
      </body>
    </html>
  );
}
