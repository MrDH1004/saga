import type { Metadata, Viewport } from "next";
import "./globals.css";
import { SessionProvider } from "@/components/providers/SessionProvider";

export const metadata: Metadata = {
  title: "SAGA — AI 소설·캐릭터 채팅",
  description: "AI와 함께하는 소설 창작 및 캐릭터 채팅 플랫폼",
};

// env(safe-area-inset-bottom) 동작을 위해 viewport-fit=cover 필수
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ko">
      <body className="bg-bg text-t1 min-h-screen antialiased">
        <SessionProvider>{children}</SessionProvider>
      </body>
    </html>
  );
}
