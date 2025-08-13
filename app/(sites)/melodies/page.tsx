import { CormorantType } from '../../../libraries/fonts';
import { add } from '../../../services/donation';
import Image from 'next/image';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import DonateForm from '@/components/sites/donate-form';

export default function Melodies() {
  async function handleDonation(formData: FormData) {
    'use server';
    revalidatePath('/melodies', 'page');
    const tag = await add({
      partnershipId: 4,
      pointId: 4,
      amount: Number(formData.get('amount')),
      // timezone: String(formData.get('timezone')),
      timestamp: new Date(String(formData.get('timestamp'))),
    });
    redirect(`/melodies/thanks?tag=${tag}`);
  }
  return (
    <>
      <main className="grid flex-1 grid-rows-[1fr_auto_auto] overflow-y-auto rounded-md border border-stone-300 bg-stone-200 text-sm leading-[1.25] [--spacing:0.15rem]">
        <header className="grid grid-rows-[auto_auto_1fr] text-center">
          <Image
            className="col-[1] row-[1/-1] h-full w-full object-cover"
            src="/assets/sites/melodies/gala-hero.jpg"
            width={720}
            height={240}
            alt=""
          />
          <h1
            className={`${CormorantType.className} col-[1] row-[1] px-4 pt-8 text-[1.35em] leading-none font-bold tracking-wide uppercase`}
          >
            Melodies for Meals
          </h1>
          <p className="col-[1] row-[2] px-4 tracking-widest uppercase">Charity Gala</p>
        </header>
        <section className="mx-4 -mt-8 bg-stone-100">
          <h2
            className={`${CormorantType.className} px-4 py-3 text-center text-[1.25em] font-bold tracking-wider uppercase`}
          >
            Order summary
          </h2>
          <dl className="px-4 pb-2">
            <div className="flex justify-between">
              <dt className="inline-flex gap-2">
                <span>1</span>
                <span className="inline-grid">
                  Charity Gala Seat <span className="text-sm">Table 69</span>
                </span>
              </dt>
              <dd>RM 150.00</dd>
            </div>
            <div className="flex justify-between pt-4 text-stone-600">
              <dt>Subtotal</dt>
              <dd>RM 150.00</dd>
            </div>
            <dd className="pb-2 text-sm text-stone-600 italic">
              50% of the sales goes to Orchestra Club
            </dd>
            <div className="flex justify-between text-stone-600">
              <dt>Tax (8%)</dt>
              <dd>RM 24.00</dd>
            </div>
            <div className="flex justify-between font-semibold">
              <dt>Total</dt>
              <dd>RM 174.00</dd>
            </div>
          </dl>
        </section>
        <footer>
          <DonateForm className="grid p-4" action={handleDonation}>
            <button
              name="amount"
              value={7500}
              className="bg-blue-400 p-6 text-center text-[1.25em] font-semibold text-blue-50"
            >
              Make payment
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
