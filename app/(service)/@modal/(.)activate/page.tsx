'use client';
import { useRouter } from 'next/navigation';
import { useEffect, useRef } from 'react';

export default function Activate() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  useEffect(() => {
    dialogRef.current?.showModal();
  });
  return (
    <dialog
      onClick={(e) => {
        if (e.target === e.currentTarget) router.back();
      }}
      ref={dialogRef}
    >
      <form action="">
        <input type="text" name="phoneNumber" />
      </form>
    </dialog>
  );
}
