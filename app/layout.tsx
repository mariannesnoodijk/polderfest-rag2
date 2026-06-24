import "./globals.css";

export const metadata = {
  title: "Polderfest 2027 Magazine — RAG Q&A",
  description: "Vraag alles over Polderfest 2027",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="nl">
      <body className="min-h-screen bg-gradient-to-br from-indigo-50 to-pink-50">
        {children}
      </body>
    </html>
  );
}
