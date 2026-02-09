import QR from '@/components/donation/create/qr';
import { cn } from '@sglara/cn';
export default function Receipt({
  className,
  tag,
  invert = false,
}: {
  className?: string;
  tag: string;
  invert?: boolean;
}) {
  const url = `https://demo.donaid.com/donations/${tag}`;
  return (
    <article className={cn('font-mono', className)}>
      <header>
        <p>
          <b>McGyver</b> Mutiara Damansara
        </p>
        <p>
          Order <span>No: 54</span>
        </p>
      </header>
      <ul>
        <li>
          <b>McBurger Set</b>
          16.90
        </li>
        <li>
          <b>McWhurries</b>
          4.60
        </li>
      </ul>
      <p>
        <span>SST (8%)</span> 1.72
      </p>
      <p>
        <span>Donation</span> 0.08
      </p>
      <p>
        <span>Total</span> 23.30
      </p>
      <footer>
        <p>
          <b>DonAid</b> Donation Tracker
        </p>
        <figure>
          <QR url={url} invert={invert} />
          <figcaption>{tag}</figcaption>
        </figure>
        <p>C’mon. To follow your kind donation, just scan me. And see the money arrive.</p>
      </footer>
    </article>
  );
}
