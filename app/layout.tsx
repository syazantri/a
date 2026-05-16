import type {Metadata} from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Data Ingestion Pipeline',
  description: 'Scalable data analysis platform with CSV streaming ingestion',
};

export default function RootLayout({children}: {children: React.ReactNode}) {
  return (
    <html lang="en">
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
