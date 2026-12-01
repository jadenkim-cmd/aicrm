'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui';

export default function Sidebar() {
  const pathname = usePathname();
  const [dark, setDark] = useState(false);

  // 저장된 선택이 없으면 OS 설정을 따라요
  useEffect(() => {
    const root = document.documentElement;
    const mq = matchMedia('(prefers-color-scheme: dark)');
    const sync = () => setDark((root.dataset.theme || (mq.matches ? 'dark' : 'light')) === 'dark');
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  function toggle() {
    const next = dark ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem('pipeline-theme', next); } catch { /* 저장 못 해도 이번 화면에는 적용돼요 */ }
    setDark(!dark);
  }

  return (
    <nav className="side" aria-label="메뉴">
      <div className="brand"><i />Pipeline CRM</div>
      <Link href="/" aria-current={pathname === '/' ? 'page' : undefined}>파이프라인</Link>
      <div className="grow" />
      <Button onClick={toggle} aria-label={dark ? '라이트 모드로 전환' : '다크 모드로 전환'}>
        {dark ? '☀ 라이트' : '☾ 다크'}
      </Button>
    </nav>
  );
}
