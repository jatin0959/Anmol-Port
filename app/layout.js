import './globals.css';

export const metadata = {
  title: 'Anmol Jaiswal — Meme Strategist & Community Builder',
  description:
    'Anmol Jaiswal — seven years in the meme industry, four in social media and content. Founder of Mediabross, Product Manager at Nutrithy Wellness.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Anton&family=Instrument+Serif:ital@0;1&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
