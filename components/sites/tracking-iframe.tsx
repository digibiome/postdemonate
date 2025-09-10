export default function TrackingIframe({ tag, className }: { tag: string; className?: string }) {
  return (
    <div className={className}>
      <iframe title="Tracking page" src={`/donations/${tag}`} width="100%" height="100%" />
    </div>
  );
}
