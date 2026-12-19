import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';

/**
 * v7.7.13 Global Modal Portal & Body Scroll Lock Manager
 *
 * Renders any modal backdrop directly into `document.body` at `z-[100]` (above
 * the Top Bar `z-40`, Schedule Ticker `z-20`, Mobile Bottom Bar `z-40`, and
 * `Walk Building` FAB `z-30`) so no modal can ever be trapped inside `<main>`'s
 * stacking context or clipped behind persistent app chrome on Laptop (1366x768),
 * Tablet (768x1024), or Mobile (390x844).
 *
 * Uses a module-level reference counter so nested/stacked modals keep background
 * `body` scrolling locked until the final modal unmounts.
 */
let openModalCount = 0;
let previousBodyOverflow: string | null = null;

function acquireBodyScrollLock(): void {
  if (typeof document === 'undefined') return;
  if (openModalCount === 0) {
    previousBodyOverflow = document.body.style.overflow;
    document.body.classList.add('overflow-hidden');
    document.body.style.overflow = 'hidden';
    document.body.setAttribute('data-gm-modal-open', 'true');
  }
  openModalCount += 1;
}

function releaseBodyScrollLock(): void {
  if (typeof document === 'undefined') return;
  openModalCount = Math.max(0, openModalCount - 1);
  if (openModalCount === 0) {
    document.body.classList.remove('overflow-hidden');
    document.body.style.overflow = previousBodyOverflow ?? '';
    previousBodyOverflow = null;
    document.body.removeAttribute('data-gm-modal-open');
  }
}

export function useBodyScrollLock(active = true): void {
  useEffect(() => {
    if (!active) return;
    acquireBodyScrollLock();
    return () => {
      releaseBodyScrollLock();
    };
  }, [active]);
}

export interface ModalPortalProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Override default z-index utility (default: `z-[100]`). */
  zIndexClass?: string;
  /** Layout alignment inside the viewport (`center` for dialogs, `end` for slide-over drawers). */
  align?: 'center' | 'end';
  /** Backdrop tint/blur override (default: `bg-black/75 backdrop-blur-sm`). */
  backdropClassName?: string;
  /** Disable body scroll locking (e.g. for non-blocking overlays). Defaults to `true`. */
  lockBodyScroll?: boolean;
  /** Convenience backdrop-click handler (fires only when clicking the backdrop itself). */
  onBackdropClick?: () => void;
  children: React.ReactNode;
}

export const ModalPortal: React.FC<ModalPortalProps> = ({
  zIndexClass = 'z-[100]',
  align = 'center',
  backdropClassName = 'bg-black/75 backdrop-blur-sm',
  lockBodyScroll = true,
  onBackdropClick,
  className = '',
  onClick,
  children,
  ...rest
}) => {
  useBodyScrollLock(lockBodyScroll);

  const layoutClass =
    align === 'end'
      ? 'flex justify-end items-stretch'
      : 'flex items-center justify-center p-2 sm:p-4';

  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    onClick?.(e);
    if (onBackdropClick && e.target === e.currentTarget) {
      onBackdropClick();
    }
  };

  const node = (
    <div
      data-gm-portal-modal="true"
      onClick={handleClick}
      className={`gm-modal-backdrop gm-modal-portal-root fixed inset-0 ${zIndexClass} ${layoutClass} ${backdropClassName} ${className}`.trim()}
      {...rest}
    >
      {children}
    </div>
  );

  if (typeof document === 'undefined') return node;
  return createPortal(node, document.body);
};
