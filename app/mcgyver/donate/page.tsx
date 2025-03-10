import { redirect } from 'next/navigation';
import Image from 'next/image';
import { add } from '@/services/donation';
import { revalidatePath } from 'next/cache';
import DonateForm from '@/components/shared/donate-form';

export default function Donate() {
  async function handleDonation(formData: FormData) {
    'use server';
    revalidatePath('/mcgyver/donate', 'page');
    const tag = await add({
      partnershipId: 1,
      pointId: 1,
      amount: Number(formData.get('amount')),
      timezone: String(formData.get('timezone')),
      timestamp: new Date(String(formData.get('timestamp'))),
    });
    redirect(`/mcgyver/thanks?tag=${tag}`);
  }
  return (
    <main className="grid min-h-dvh grid-rows-[auto_minmax(0,1fr)_auto] gap-4 p-4 text-xl">
      <picture className="relative h-full w-full">
        <Image
          className="h-full w-full rounded object-cover"
          src="/assets/sites/mcgyver/miracles-hero.jpg"
          width={720}
          height={240}
          alt=""
        />
      </picture>
      <div className="contents gap-4 md:grid">
        <header className="order-first flex gap-4 md:order-none">
          <Image
            className="h-10 w-auto"
            src="/assets/sites/mcgyver/mcgyver-charity-logo.png"
            width={254}
            height={60}
            alt=""
          />
          <Image
            className="h-10 w-auto"
            src="/assets/sites/mcgyver/miracles-logo.png"
            width={114}
            height={56}
            alt=""
          />
        </header>
        <h1 className="pt-2 text-5xl font-extrabold">Help babies on the lifeline</h1>
        <p>We're raising $2.5million to fund life support devices for the tiniest heroes</p>
        <DonateForm className="grid grid-cols-2 gap-4 font-extrabold" action={handleDonation}>
          <button name="amount" className="col-span-2 rounded bg-red-600 p-4 text-red-50" value={8}>
            Round up RM 0.08
          </button>
          <button name="amount" className="rounded border border-stone-300 p-4" value={100}>
            RM 1
          </button>
          <button name="amount" className="rounded border border-stone-300 p-4" value={500}>
            RM 5
          </button>
        </DonateForm>
      </div>
    </main>
  );
}
