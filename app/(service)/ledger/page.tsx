import Header from '@/components/shared/header';
import { withCurrency } from '@/libraries/money';
import { getDateTimeLocale } from '@/libraries/temporal';
import { countLedgerEntries, getLedgerPage, getTrusteeAccount } from '@/services/ledger';
import Link from 'next/link';

export const dynamic = 'force-dynamic';

const PAGE_SIZE = 20;

type Props = { searchParams: Promise<{ page?: string | string[] }> };

function parsePage(value: string | string[] | undefined) {
  const raw = Array.isArray(value) ? value[0] : value;
  const parsed = Number.parseInt(raw ?? '1', 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
}

export default async function Ledger({ searchParams }: Props) {
  const requestedPage = parsePage((await searchParams).page);
  const account = await getTrusteeAccount();

  if (!account) {
    return (
      <>
        <Header />
        <main>
          <h1>Trustee ledger</h1>
          <p>No trustee account found.</p>
        </main>
      </>
    );
  }

  const total = await countLedgerEntries(account.id);
  const totalPages = Math.max(Math.ceil(total / PAGE_SIZE), 1);
  const page = Math.min(requestedPage, totalPages);
  const movements = await getLedgerPage(account.id, page, PAGE_SIZE);

  return (
    <>
      <Header />
      <main>
        <h1>Trustee ledger</h1>
        <p>
          Account {account.tag} — balance {withCurrency(account.balance)}
        </p>
        {movements.length === 0 ? (
          <p>No movements yet.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Type</th>
                <th>Amount</th>
                <th>Status</th>
                <th>Reconciliation</th>
              </tr>
            </thead>
            <tbody>
              {movements.map((movement) => (
                <tr key={movement.key}>
                  <td>{getDateTimeLocale(movement.createdAt)}</td>
                  <td>{movement.type === 'CREDIT' ? 'Credit' : 'Debit'}</td>
                  <td>{withCurrency(movement.amount)}</td>
                  <td>{movement.status}</td>
                  <td>
                    {movement.reconciliationTag ? (
                      <Link href={`/rec/${encodeURIComponent(movement.reconciliationTag)}`}>
                        {movement.reconciliationTag}
                      </Link>
                    ) : (
                      '—'
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <nav>
          {page > 1 ? (
            <Link href={`/ledger?page=${page - 1}`}>Previous</Link>
          ) : (
            <span>Previous</span>
          )}{' '}
          Page {page} of {totalPages}{' '}
          {page < totalPages ? (
            <Link href={`/ledger?page=${page + 1}`}>Next</Link>
          ) : (
            <span>Next</span>
          )}
        </nav>
      </main>
    </>
  );
}
