import type {Metadata} from 'next';
import { Fraunces, Source_Serif_4, Public_Sans, IBM_Plex_Mono } from 'next/font/google';
import './globals.css';

const fraunces = Fraunces({
  subsets: ['latin'],
  variable: '--font-fraunces',
  display: 'swap',
});

const sourceSerif = Source_Serif_4({
  subsets: ['latin'],
  variable: '--font-source-serif',
  display: 'swap',
});

const publicSans = Public_Sans({
  subsets: ['latin'],
  variable: '--font-public-sans',
  display: 'swap',
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-ibm-plex-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Lexcount — Academic Word-Frequency & Lexical Distribution Analyser',
  description: 'Academic document word-frequency analyser, OCR transcription engine, and comparative vocabulary distribution instrument.',
  openGraph: {
    title: 'Lexcount — Academic Word-Frequency & Lexical Distribution Analyser',
    description: 'Academic document word-frequency analyser, OCR transcription engine, and comparative vocabulary distribution instrument.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Lexcount — Academic Word-Frequency & Lexical Distribution Analyser',
    description: 'Academic document word-frequency analyser, OCR transcription engine, and comparative vocabulary distribution instrument.',
  },
};

export default function RootLayout({children}: {children: React.ReactNode}) {
  return (
    <html
      lang="en"
      className={`${fraunces.variable} ${sourceSerif.variable} ${publicSans.variable} ${ibmPlexMono.variable}`}
    >
      <body
        suppressHydrationWarning
        className="bg-[#FBF9F5] text-[#1C1917] font-sans antialiased selection:bg-[#9A3412]/15 selection:text-[#9A3412]"
      >
        {children}
      </body>
    </html>
  );
}
