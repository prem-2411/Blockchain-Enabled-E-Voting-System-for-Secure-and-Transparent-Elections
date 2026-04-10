import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'ZKBVS - Zero Knowledge Blockchain Voting',
  description: 'Anonymous voting powered by zero-knowledge proofs',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
