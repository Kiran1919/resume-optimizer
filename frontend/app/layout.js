import "./globals.css";

export const metadata = {
  title: "ResumeAI — Optimizer",
  description: "AI-powered resume optimizer using Gemini 2.5 Flash",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}