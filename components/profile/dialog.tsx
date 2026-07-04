'use client';

import { useDialogNavigation } from '@/components/shared/dialog/handler';
import { useModalDialog } from '@/components/shared/dialog';
import type { ReactNode } from 'react';

export default function ProfileDialog({ title, children }: { title: string; children: ReactNode }) {
  const ref = useModalDialog();
  const { handleBackdropClick, handleCancel } = useDialogNavigation();
  return (
    <dialog
      ref={ref}
      onClick={handleBackdropClick}
      onCancel={handleCancel}
      aria-labelledby="dialog-title"
    >
      <article>
        <header>
          <h1 id="dialog-title">{title}</h1>
          <button type="button" onClick={handleCancel} aria-label="Close">
            Close
          </button>
        </header>
        {children}
      </article>
    </dialog>
  );
}
