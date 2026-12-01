import type { Metadata, Viewport } from 'next';
import Sidebar from '@/components/Sidebar';
import './globals.css';

export const metadata: Metadata = {
  title: 'Pipeline CRM',
  description: '세일즈 파이프라인(칸반) CRM',
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1 };

// 첫 화면이 그려지기 전에 저장된 테마를 적용해서 깜빡임을 막아요
const themeBoot = `try{var t=localStorage.getItem('pipeline-theme');if(t)document.documentElement.dataset.theme=t}catch(e){}`;

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="ko" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBoot }} />
      </head>
      <body>
        <div className="shell">
          <Sidebar />
          <div className="content">{children}</div>
          <aside className="ai-panel" aria-label="AI 패널" />
        </div>
      </body>
    </html>
  );
}
