import './globals.css';

export const metadata = {
  title: 'SkillGap - AI-Driven Global Talent Ecosystem',
  description: 'Global AI Recruitment Platform',
  icons: {
    icon: '/images/logo-icon.png',
    shortcut: '/images/logo-icon.png',
    apple: '/images/logo-icon.png',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark overflow-x-hidden">
      <body className="font-sans antialiased bg-black text-white overflow-x-hidden max-w-full">
        {children}
      </body>
    </html>
  );
}