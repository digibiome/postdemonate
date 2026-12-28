import { findFailureCase } from '@/domain/failure-cases';
import { withCurrency } from '@/libraries/money';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';

type Props = {
  params: Promise<{ case: string }>;
  searchParams: Promise<{ step?: string | string[] }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const found = findFailureCase((await params).case);
  return { title: `${found?.title ?? 'Not found'} | Postdonate`, robots: { index: false } };
}

// Unstyled on purpose: the design is still open.
export default async function Page({ params, searchParams }: Props) {
  const found = findFailureCase((await params).case);
  if (found === null) notFound();
  const { key, title, summary, steps, shares } = found;
  const wanted = Number((await searchParams).step ?? 1);
  const current = Number.isInteger(wanted) ? Math.min(Math.max(wanted, 1), steps.length) : 1;
  const { status, history, next } = steps[current - 1];

  return (
    <main className="mx-auto w-full max-w-2xl space-y-4 p-4">
      <p>
        <Link className="underline" href="/cases">
          All examples
        </Link>
      </p>
      <h1>{title}</h1>
      <p>{summary} This is an example, and uses no real donations.</p>

      <nav aria-label="Steps">
        <ol className="flex gap-4">
          {steps.map(({ name }, index) => (
            <li key={name}>
              <Link
                aria-current={index + 1 === current ? 'step' : undefined}
                className="underline aria-[current=step]:font-semibold"
                href={`/cases/${key}?step=${index + 1}`}
              >
                {index + 1}. {name}
              </Link>
            </li>
          ))}
        </ol>
      </nav>

      <section className="space-y-2">
        <h2>Donation status: {status.label}</h2>
        <p>{status.description}</p>
      </section>

      <section className="space-y-2">
        <h2>What happened</h2>
        <ol className="list-decimal space-y-1 pl-5">
          {history.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ol>
      </section>

      <section className="space-y-2">
        <h2>What happens next</h2>
        <p>{next}</p>
      </section>

      {shares && (
        <section className="space-y-2">
          <h2>How the money is shared</h2>
          <table>
            <thead>
              <tr>
                <th className="pr-4 text-left">Donation</th>
                <th className="pr-4 text-right">Given</th>
                <th className="text-right">Redirected</th>
              </tr>
            </thead>
            <tbody>
              {shares.map(({ donated, redirected }, index) => (
                <tr key={String(index)}>
                  <td className="pr-4">{index === 0 ? 'Yours' : `Another donor’s`}</td>
                  <td className="pr-4 text-right">{withCurrency(donated)}</td>
                  <td className="text-right">{withCurrency(redirected)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </main>
  );
}
