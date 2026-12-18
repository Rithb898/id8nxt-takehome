import "./globals.css";
export const metadata = {
  title: "Service overview · Relay",
  description: "Daily operations report",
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
