"use client";

import { useEffect, type ButtonHTMLAttributes, type ReactNode } from "react";
import { AlertTriangle, ArrowRight, Inbox, LoaderCircle, Search, X } from "lucide-react";

export function Button({ children, variant = "primary", size = "md", className = "", loading, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger" | "dark";
  size?: "sm" | "md" | "icon";
  loading?: boolean;
}) {
  return <button className={`button button-${variant} button-${size} ${className}`} {...props} disabled={loading || props.disabled}>
    {loading && <LoaderCircle size={16} className="spin" />}{children}
  </button>;
}

export function IconButton({ label, children, className = "", ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string; children: ReactNode }) {
  return <button className={`icon-button ${className}`} aria-label={label} title={label} {...props}>{children}</button>;
}

export function Modal({ title, eyebrow, children, onClose, wide = false }: { title: string; eyebrow?: string; children: ReactNode; onClose: () => void; wide?: boolean }) {
  useEffect(() => {
    const listener = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    document.addEventListener("keydown", listener);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", listener); document.body.style.overflow = previous; };
  }, [onClose]);
  return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <section className={`modal-panel ${wide ? "modal-wide" : ""}`} role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <header className="modal-header">
        <div>{eyebrow && <p className="eyebrow">{eyebrow}</p>}<h2 id="modal-title">{title}</h2></div>
        <IconButton label="Close dialog" onClick={onClose}><X size={20} /></IconButton>
      </header>
      <div className="modal-body">{children}</div>
    </section>
  </div>;
}

export function ConfirmDialog({ title, description, confirmLabel = "Delete record", onConfirm, onClose, loading }: {
  title: string; description: string; confirmLabel?: string; onConfirm: () => void; onClose: () => void; loading?: boolean;
}) {
  return <Modal title={title} eyebrow="Please confirm" onClose={onClose}>
    <div className="confirm-copy"><span className="danger-icon"><AlertTriangle size={22} /></span><p>{description}</p></div>
    <div className="form-actions"><Button variant="secondary" onClick={onClose}>Keep record</Button><Button variant="danger" onClick={onConfirm} loading={loading}>{confirmLabel}</Button></div>
  </Modal>;
}

export function EmptyState({ title, description, actionLabel, onAction, filtered = false }: {
  title: string; description: string; actionLabel?: string; onAction?: () => void; filtered?: boolean;
}) {
  return <div className="empty-state">
    <div className="empty-icon">{filtered ? <Search size={25} /> : <Inbox size={25} />}</div>
    <h3>{title}</h3><p>{description}</p>
    {actionLabel && onAction && <Button variant="secondary" onClick={onAction}>{actionLabel}<ArrowRight size={15} /></Button>}
  </div>;
}

export function LoadingScreen({ label = "Preparing your workspace" }: { label?: string }) {
  return <main className="loading-screen"><div className="loading-mark">AJ</div><LoaderCircle className="spin" size={22} /><p>{label}</p><div className="loading-line"><span /></div></main>;
}

export function PageIntro({ eyebrow, title, description, actions }: { eyebrow: ReactNode; title: ReactNode; description: ReactNode; actions?: ReactNode }) {
  return <div className="page-intro"><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><div className="page-description">{description}</div></div>{actions && <div className="page-actions">{actions}</div>}</div>;
}

export function Badge({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "success" | "warning" | "danger" | "lime" | "blue" }) {
  return <span className={`badge badge-${tone}`}><i />{children}</span>;
}

export function SearchBox({ value, onChange, placeholder }: { value: string; onChange: (value: string) => void; placeholder: string }) {
  return <label className="search-box"><Search size={17} /><input value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} aria-label={placeholder} />{value && <button onClick={() => onChange("")} aria-label="Clear search" type="button"><X size={14} /></button>}</label>;
}

export function Field({ label, hint, children, full = false }: { label: string; hint?: string; children: ReactNode; full?: boolean }) {
  return <label className={`field ${full ? "field-full" : ""}`}><span>{label}{hint && <small>{hint}</small>}</span>{children}</label>;
}
