import type { Metadata } from 'next';
import { Archivo } from 'next/font/google';
import './globals.css';

const archivo = Archivo({ subsets: ['latin'], axes: ['wdth'], variable: '--font-archivo' });

export const metadata: Metadata = {
  title: 'Bhargow Kumar, student innovator',
  description: 'Bhargow Kumar is a Class IX student innovator from Bokaro working on AI, robotics and sustainable tech.',
};

// Runs before first paint, so the wrong theme never flashes.
const theme = `(function(){var t;try{t=localStorage.getItem('theme')}catch(e){}document.documentElement.dataset.theme=t||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light')})()`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="light" className={archivo.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: theme }} />
        <link rel="preconnect" href="https://api.fontshare.com" />
        {/* One link each: Fontshare only returns the first family of a combined request */}
        <link rel="stylesheet" href="https://api.fontshare.com/v2/css?f[]=stardom@400&display=swap" />
        <link rel="stylesheet" href="https://api.fontshare.com/v2/css?f[]=melodrama@400&display=swap" />
      </head>
      <body>{children}</body>
    </html>
  );
}
