import type { Metadata } from "next";
import { Playfair_Display } from "next/font/google";
import "./globals.css";

// подключаем Playfair Display: жирное начертание, латиница + кириллица
const playfair = Playfair_Display({
  subsets: ["latin", "cyrillic"],
  weight: "700",
});

export const metadata: Metadata = {
  title: "Мои расходы",
  description: "Приложение для учёта личных трат",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ru">
      <body className={playfair.className}>{children}</body>
    </html>
  );
}
