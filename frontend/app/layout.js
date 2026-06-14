import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import InstallPrompt from './components/InstallPrompt';
import { Toaster } from 'sonner';

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata = {
  title: 'Yamily - Event Reviews',
  description: 'Rate your gatherings. Because every dinner party deserves a rating.',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'Yamily'
  },
  icons: {
    icon: '/icon-192.png',
    apple: '/icon-192.png'
  }
};

export const viewport = {
  themeColor: '#2563eb',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        {children}

        {/* Toast notifications (replaces alert()) */}
        <Toaster position="top-center" richColors closeButton />

        {/* PWA Install Prompt */}
        <InstallPrompt />
      </body>
    </html>
  );
}
