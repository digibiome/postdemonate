import { LalezarType } from '@/libraries/fonts';
import { add } from '@/services/donation';
import Image from 'next/image';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import DonateForm from '@/components/sites/donate-form';

export default function Moonbucks() {
  async function handleDonation(formData: FormData) {
    'use server';
    revalidatePath('/moonbucks', 'page');
    const tag = await add({
      partnershipId: 5,
      pointId: 5,
      amount: Number(formData.get('amount')),
      // timezone: String(formData.get('timezone')),
      timestamp: new Date(String(formData.get('timestamp'))),
    });
    redirect(`/moonbucks/thanks?tag=${tag}`);
  }
  return (
    <main className="grid min-h-dvh grid-rows-[auto_1fr_auto]">
      <header
        className={`${LalezarType.className} p-4 text-center text-3xl leading-none text-[#026939] uppercase`}
      >
        Moonbucks
      </header>
      <section>
        <header className={`${LalezarType.className} flex justify-between px-4 text-xl`}>
          <p>Dine-in</p>
          <p>RM</p>
        </header>
        <ul>
          <li className="mx-4 flex gap-4 border-b border-stone-300 py-4">
            <Image
              className="h-24 w-auto rounded-lg bg-stone-300"
              src="/assets/sites/moonbucks/latte.png"
              width={140}
              height={140}
              alt=""
            />
            <dl className="grid flex-grow content-between py-4">
              <div>
                <dd className={`${LalezarType.className} text-xl leading-none`}>Latte</dd>
                <dt>Hot · Regular</dt>
              </div>
              <dt className={`${LalezarType.className} text-end text-xl leading-none`}>12.90</dt>
            </dl>
          </li>
          <li className="mx-4 flex gap-4 border-b border-stone-300 py-4">
            <Image
              className="h-24 w-auto rounded-lg bg-stone-300"
              src="/assets/sites/moonbucks/cake.png"
              width={140}
              height={140}
              alt=""
            />
            <dl className="grid flex-grow content-between py-4">
              <div>
                <dd className={`${LalezarType.className} text-xl leading-none`}>Red Velvet</dd>
                <dt>1 slice</dt>
              </div>
              <dt className={`${LalezarType.className} text-end text-xl leading-none`}>8.50</dt>
            </dl>
          </li>
          <li className="mx-4 flex gap-4 border-b border-stone-300 py-4">
            <Image
              className="h-24 w-auto rounded-lg bg-stone-300"
              src="/assets/sites/moonbucks/donation.png"
              width={140}
              height={140}
              alt=""
            />
            <dl className="grid flex-grow content-between py-4">
              <div>
                <dd className={`${LalezarType.className} text-xl leading-none`}>Points donation</dd>
                <dt>
                  200 points ·{' '}
                  <span className="rounded bg-green-800 decoration-clone px-1 py-0.5 text-xs font-semibold text-green-50">
                    Luna Campaign
                  </span>
                </dt>
              </div>
              <dt className={`${LalezarType.className} text-end text-xl leading-none`}>0.20</dt>
            </dl>
          </li>
        </ul>
      </section>
      <footer className="rounded-t-3xl bg-green-950 text-green-50">
        <section className="grid gap-4 p-4">
          <figure className="flex items-center gap-6">
            <Image src="/assets/sites/moonbucks/card.png" width={155} height={98} alt="" />
            <figcaption className="py-2">
              <p className={`${LalezarType.className} text-xl`}>Donald Aiden</p>
              <p>200 points</p>
            </figcaption>
          </figure>
          <p className={`${LalezarType.className} flex justify-between text-xl`}>
            Points donation
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={1.5}
              stroke="currentColor"
              className="size-6"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"
              />
            </svg>
          </p>
        </section>
        <section>
          <p className="flex justify-between px-4">
            GST (8%) <span>1.71</span>
          </p>
          <DonateForm className="grid p-4" action={handleDonation}>
            <button
              name="amount"
              value={20}
              className={`${LalezarType.className} grid rounded-2xl bg-[#026939] p-4 text-center text-2xl leading-none`}
            >
              Pay RM 23.30
            </button>
          </DonateForm>
        </section>
      </footer>
    </main>
  );
}
