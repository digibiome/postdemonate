'use client';
import QRCode from '../graphics/qrCode';

export default function QRButton({ className }: { className?: string }) {
  return (
    <button
      className={className}
      onClick={() => {
        const qrDialog: HTMLDialogElement | null = document.querySelector('#qr-dialog');
        if (qrDialog) {
          qrDialog.showModal();
        }
      }}
    >
      <span className="sr-only">Open QR code</span>
      <QRCode className="size-5" />
    </button>
  );
}
