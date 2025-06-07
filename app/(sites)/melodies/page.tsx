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
    <main className="grid min-h-dvh grid-rows-[1fr_auto_auto]">
      <header className="grid grid-rows-[auto_auto_1fr] text-center">
        <Image
          className="col-[1] row-[1/-1] h-full w-full object-cover"
          src="/assets/sites/melodies/gala-hero.jpg"
          width={720}
          height={240}
          alt=""
        />
        <h1
          className={`${CormorantType.className} col-[1] row-[1] px-4 pt-8 text-2xl leading-none font-bold tracking-wide uppercase`}
        >
          Melodies for Meals
        </h1>
        <p className="col-[1] row-[2] px-4 tracking-widest uppercase">Charity Gala</p>
      </header>
      <section className="mx-4 -mt-8 bg-stone-100">
        <h2
          className={`${CormorantType.className} px-4 py-3 text-center text-xl font-bold tracking-wider uppercase`}
        >
          Order summary
        </h2>
        <dl className="px-4 pb-2">
          <div>
            <div className="flex justify-between">
              <dd className="inline-flex gap-2">
                <span>1</span>
                <span className="inline-grid">
                  Charity Gala Seat <span className="text-sm">Table 69</span>
                </span>
              </dd>
              <dt>RM 150.00</dt>
            </div>
          </div>
          <div className="flex justify-between pt-4 text-stone-600">
            <dd>Subtotal</dd>
            <dt>RM 150.00</dt>
          </div>
          <dt className="pb-2 text-sm text-stone-600 italic">
            50% of the sales goes to Neighbourly Network feeding people in need
          </dt>
          <div className="flex justify-between text-stone-600">
            <dd>Tax (8%)</dd>
            <dt>RM 24.00</dt>
          </div>
          <div className="flex justify-between text-lg font-semibold">
            <dd>Total</dd>
            <dt>RM 174.00</dt>
          </div>
        </dl>
      </section>
      <footer>
        <DonateForm className="grid p-4" action={handleDonation}>
          <button
            name="amount"
            value={7500}
            className="bg-blue-400 px-4 py-3 text-center text-xl font-semibold text-blue-50"
          >
            Make payment
          </button>
        </DonateForm>
      </footer>
    </main>
  );
}
