import { listFailureCases } from '@/domain/failure-cases';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';

export const metadata: Metadata = {
  title: 'When a payment fails | Postdonate',
  robots: { index: false },
};

// Unstyled on purpose: the design is still open. No other page links here yet.
export default function Page() {
  const cases = listFailureCases();
  if (cases.length === 0) notFound();
  return (
    <main className="mx-auto w-full max-w-2xl space-y-4 p-4">
      <h1>When a payment fails</h1>
      <p>Examples of what a donor would read. They use no real donations.</p>
      <ul className="space-y-2">
        {cases.map(({ key, title, summary }) => (
          <li key={key}>
            <Link className="underline" href={`/cases/${key}`}>
              {title}
            </Link>
            <p>{summary}</p>
          </li>
        ))}
      </ul>
    </main>
  );
}
