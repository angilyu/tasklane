import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useEscape } from '@/lib/escape';
import { cn } from '@/lib/cn';

export function Popover({
  anchor,
  open,
  onClose,
  children,
  align = 'start',
  className,
  label,
}: {
  anchor: HTMLElement | null;
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  align?: 'start' | 'end';
  className?: string;
  label?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);

  useLayoutEffect(() => {
    if (!open || !anchor) return;
    const update = () => {
      const r = anchor.getBoundingClientRect();
      const el = ref.current;
      const w = el?.offsetWidth ?? 240;
      const h = el?.offsetHeight ?? 200;
      let left = align === 'end' ? r.right - w : r.left;
      left = Math.max(8, Math.min(left, window.innerWidth - w - 8));
      let top = r.bottom + 4;
      if (top + h > window.innerHeight - 8) top = Math.max(8, r.top - h - 4);
      setPos({ top, left });
    };
    update();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(update) : null;
    if (ref.current) ro?.observe(ref.current);
    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, true);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', update);
      window.removeEventListener('scroll', update, true);
    };
  }, [open, anchor, align]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (ref.current?.contains(target) || anchor?.contains(target)) return;
      onClose();
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open, anchor, onClose]);

  useEscape(onClose, open);

  if (!open) return null;
  return createPortal(
    <div
      ref={ref}
      role="dialog"
      aria-label={label}
      className={cn('menu fixed', className)}
      style={{ top: pos?.top ?? -9999, left: pos?.left ?? -9999 }}
    >
      {children}
    </div>,
    document.body,
  );
}

/** A button that toggles a popover. */
export function PopoverButton({
  label,
  className,
  children,
  content,
  align,
  popoverClassName,
  title,
  disabled,
}: {
  label: string;
  className?: string;
  children: ReactNode;
  content: (close: () => void) => ReactNode;
  align?: 'start' | 'end';
  popoverClassName?: string;
  title?: string;
  disabled?: boolean;
}) {
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null);
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <>
      <button
        type="button"
        ref={setAnchor}
        aria-label={label}
        title={title}
        aria-haspopup="dialog"
        aria-expanded={open}
        disabled={disabled}
        className={className}
        onClick={(e) => {
          e.stopPropagation();
          setOpen((o) => !o);
        }}
      >
        {children}
      </button>
      <Popover anchor={anchor} open={open} onClose={close} align={align} className={popoverClassName} label={label}>
        {content(close)}
      </Popover>
    </>
  );
}

export function MenuItem({
  icon,
  children,
  onClick,
  danger,
  shortcut,
}: {
  icon?: ReactNode;
  children: ReactNode;
  onClick: () => void;
  danger?: boolean;
  shortcut?: string;
}) {
  return (
    <button type="button" role="menuitem" className={cn('menu-item', danger && 'text-red-600')} onClick={onClick}>
      {icon && <span className="flex h-4 w-4 items-center justify-center text-ink-muted">{icon}</span>}
      <span className="flex-1">{children}</span>
      {shortcut && <span className="text-xs text-ink-faint">{shortcut}</span>}
    </button>
  );
}
