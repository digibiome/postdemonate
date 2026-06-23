export function printReceipt(src: string) {
  const iframe = document.createElement('iframe');
  iframe.style.display = 'none';
  iframe.src = src;
  iframe.onload = () => {
    iframe.contentWindow?.focus();
    iframe.contentWindow?.print();
    iframe.contentWindow?.addEventListener('afterprint', () => {
      iframe.remove();
    });
  };
  document.body.appendChild(iframe);
}
