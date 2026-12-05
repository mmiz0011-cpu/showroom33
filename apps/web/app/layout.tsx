import './globals.css';
import type { Metadata } from 'next';
export const metadata: Metadata = { title: 'Showroom 33', description: 'SaaS for marketplace showrooms' };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="ru"><body className="min-h-screen bg-gray-50">{children}</body></html>;
}
