import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import '@fontsource-variable/figtree';
import '@fontsource-variable/bricolage-grotesque';
import '@fontsource-variable/noto-sans-devanagari';
import './globals.css';

export const metadata: Metadata = {
  title: 'Redflie · Social publishing for Nepal',
  description: 'Plan, create and share your next post in Nepali or English with Redflie.',
  icons: { icon: '/wing.svg' },
};
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
