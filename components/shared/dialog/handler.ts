'use client';

import { useRouter } from 'next/navigation';
import type { MouseEvent } from 'react';

export function useDialogNavigation() {
  const router = useRouter();

  function handleBackdropClick(e: MouseEvent<HTMLDialogElement>) {
    if (e.target === e.currentTarget) router.back();
  }

  function handleCancel() {
    router.back();
  }

  return { handleBackdropClick, handleCancel };
}
