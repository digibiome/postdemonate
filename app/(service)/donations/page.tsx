import Header from '@/components/donations/header';
import DonationTable from '@/components/donations/table';
import SearchTag from '@/components/shared/search';
import { auth } from '@/libraries/better-auth/server';
import { Donation } from '@/services/reporting/types';
import { DonationStatus } from '@prisma/client';
import { headers } from 'next/headers';
import Image from 'next/image';
import Link from 'next/link';

export default async function Track() {
  const session = await auth.api.getSession({ headers: await headers() });
  const { delivered, ongoing } = session?.tracking.reduce(
    (acc, { donation }) => {
      if (donation.status === DonationStatus.RELEASED) {
        acc.delivered.push(donation);
      } else {
        acc.ongoing.push(donation);
      }
      return acc;
    },
    { delivered: [], ongoing: [] } as {
      delivered: Donation[];
      ongoing: Donation[];
    },
  ) || { delivered: null, ongoing: null };
  return (
    <main className="grid grid-rows-[auto_auto_1fr] lg:px-10">
      <Header session={session} />
      {session ? (
        <section>
          <SearchTag className="m-4" placeholder="Got a tracking reference?" />
          {ongoing && (
            <>
              <h2 className="px-4 py-3 text-2xl leading-[1.15]">Ongoing donations</h2>
              {ongoing[0]?.tag ? (
                <DonationTable donations={ongoing} />
              ) : (
                <p className="px-4 md:px-9">No ongoing donations</p>
              )}
            </>
          )}
          {delivered && (
            <>
              <h2 className="px-4 py-3 text-2xl leading-[1.15]">Delivered donations</h2>
              {delivered[0]?.tag ? (
                <DonationTable donations={delivered} />
              ) : (
                <p className="px-4 md:px-9">No delivered donations</p>
              )}
            </>
          )}
        </section>
      ) : (
        <section className="grid grid-cols-1 px-4">
          <Image
            className="col-[1] row-[1/3] rounded bg-stone-300"
            src="/path/to/image.jpg"
            alt=""
            width={500}
            height={300}
          />
          <SearchTag className="col-[1] row-[1] m-2" placeholder="Got a tracking reference?" />
          <h2 className="py-3 text-2xl leading-[1.15]">
            Generate a donation <br />
            to start tracking
          </h2>
          <Link
            href="/#merchant-sites"
            className="justify-self-start rounded-sm bg-blue-600 px-2 py-1.25 text-sm text-blue-100"
          >
            Choose a donation site
          </Link>
        </section>
      )}
    </main>
  );
}
