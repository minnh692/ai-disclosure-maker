import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AI 활용 증빙서 메이커",
  description: "AI 대화를 붙여 넣고 필요한 항목만 고르면 제출용 AI 활용 증빙서를 만들어 줘요.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
