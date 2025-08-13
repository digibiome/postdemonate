import { LalezarType } from '../../../libraries/fonts';
import { add } from '../../../services/donation';
import Image from 'next/image';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import DonateForm from '@/components/sites/donate-form';

export default function RunRise() {
  async function handleDonation(formData: FormData) {
    'use server';
    revalidatePath('/runrise', 'page');
    const tag = await add({
      partnershipId: 2,
      pointId: 2,
      amount: Number(formData.get('amount')),
      // timezone: String(formData.get('timezone')),
      timestamp: new Date(String(formData.get('timestamp'))),
    });
    redirect(`/runrise/thanks?tag=${tag}`);
  }
  return (
    <>
      <main className="grid max-w-screen-lg flex-1 grid-rows-[auto_auto_1fr_auto] gap-5 overflow-y-auto rounded-md border border-stone-300 bg-stone-200 p-6 text-sm leading-[1.25] [--spacing:0.15rem] lg:mx-auto">
        <header className="contents">
          <Image
            className="h-56 w-full rounded-lg object-cover lg:h-72"
            src="/assets/sites/runrise/runrise-hero.png"
            width={1080}
            height={799}
            alt=""
          />
          <div className="rounded-lg border-t-4 border-orange-400 bg-stone-100 px-6 py-4 text-[1.15em]">
            <h1 className={`${LalezarType.className} text-[1.45em] leading-none uppercase`}>
              Run & Rise
            </h1>
            <p>Helping Young Minds Shine Bright</p>
            <p>11 Sep 2025 · MAEPS Serdang</p>
          </div>
        </header>
        <section className="rounded-lg border-t-4 border-orange-400 bg-stone-100 px-6 py-4">
          <header className={`${LalezarType.className} text-xl leading-none uppercase`}>
            Ticket booking
          </header>
          <p className="py-2 text-stone-500">
            For every ticket, RM25 goes to Brightside Education supporting free tuition and
            libraries in rural areas.
          </p>
          <ul className="grid gap-2 pt-2">
            <li className="flex justify-between">
              1 Half Marathon Ticket <span>RM 50.00</span>
            </li>
            <li className="flex justify-between">
              Platform fee <span>RM 5.00</span>
            </li>
            <li className="flex justify-between text-[1.25em] font-bold">
              Amount due <span>RM 55.00</span>
            </li>
          </ul>
        </section>
        <footer>
          <DonateForm className="grid" action={handleDonation}>
            <button
              name="amount"
              value={10000}
              className={`${LalezarType.className} rounded-lg bg-orange-400 p-6 text-[1.25em] leading-none text-white uppercase`}
            >
              Pay
            </button>
          </DonateForm>
        </footer>
      </main>
      <aside>
        <p className="pt-4 pb-6 text-center">
          Lorem ipsum dolor sit amet, consectetur adipisicing elit. Illum possimus deserunt rerum?
        </p>
      </aside>
    </>
  );
}
