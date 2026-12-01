'use client';

import { useEffect, useRef, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode,
  type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';

// 버튼·입력·모달 같은 공통 부품. 화면에서는 여기서 가져다 써요 (@/components/ui).

const cx = (...a: (string | false | undefined)[]) => a.filter(Boolean).join(' ');

export function Button({ variant, className, type = 'button', ...p }:
  ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'danger' }) {
  return <button type={type} className={cx('btn', variant, className)} {...p} />;
}

export function Input({ className, ...p }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cx('field', className)} {...p} />;
}

export function Select({ className, ...p }: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={cx('field', className)} {...p} />;
}

export function Textarea({ className, ...p }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cx('field', className)} {...p} />;
}

export function Panel({ className, ...p }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cx('panel', className)} {...p} />;
}

export function KpiTile({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="panel tile">
      <small>{label}</small>
      <span className="num">{value}</span>
      <span className="sub">{sub}</span>
    </div>
  );
}

export const Tag = ({ level, children }: { level?: 'hi' | 'mid' | 'lo'; children: ReactNode }) =>
  <span className={cx('tag', level)}>{children}</span>;

export const Count = ({ children }: { children: ReactNode }) => <span className="count">{children}</span>;

export const Dot = ({ color }: { color: string }) => <span className="dot" style={{ background: color }} />;

export const Avatar = ({ children }: { children: ReactNode }) => <span className="avatar">{children}</span>;

/** 네이티브 <dialog> 모달. open이 true일 때만 children을 그려서 열 때마다 폼이 새로 시작해요. */
export function Modal({ open, onClose, children }: { open: boolean; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      className="modal"
      onClose={onClose}
      onClick={(e) => { if (e.target === ref.current) onClose(); }}
    >
      {open ? children : null}
    </dialog>
  );
}
