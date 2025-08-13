import { redirect } from 'next/navigation';
import Image from 'next/image';
import { add } from '@/services/donation';
import { revalidatePath } from 'next/cache';
import DonateForm from '@/components/sites/donate-form';

export default function Donate() {
  async function handleDonation(formData: FormData) {
    'use server';
    revalidatePath('/mcgyver/donate', 'page');
    const tag = await add({
      partnershipId: 1,
      pointId: 1,
      amount: Number(formData.get('amount')),
      // timezone: String(formData.get('timezone')),
      timestamp: new Date(String(formData.get('timestamp'))),
    });
    redirect(`/mcgyver/thanks?tag=${tag}`);
  }
  return (
    <>
      <main className="grid flex-1 grid-rows-[auto_minmax(0,1fr)_auto] gap-4 overflow-y-auto rounded-md border border-stone-300 bg-stone-200 p-4 text-center text-sm leading-[1.25] [--spacing:0.15rem] sm:grid-cols-2 sm:grid-rows-1 sm:gap-8 sm:text-xl 2xl:mx-auto 2xl:max-w-screen-xl">
        <picture>
          <Image
            className="h-0 min-h-full w-full rounded object-cover"
            src="/assets/sites/mcgyver/miracles-hero.jpg"
            width={720}
            height={240}
            alt=""
          />
        </picture>
        <div className="contents sm:grid sm:grid-rows-[auto_1fr_1fr_auto] sm:gap-4">
          <header className="order-first flex justify-center gap-4 sm:order-none sm:py-8">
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
          <h1 className="pt-2 text-[1.75em] font-extrabold sm:self-end">
            Help babies <br />
            on the lifeline
          </h1>
          <p className="max-w-[36ch] sm:self-start">
            We're raising $2.5million to fund life support devices for the tiniest heroes
          </p>
          <DonateForm
            className="grid grid-cols-2 gap-4 text-[1.15em] font-extrabold"
            action={handleDonation}
          >
            <button
              name="amount"
              className="up col-span-2 rounded bg-red-600 p-6 text-red-50"
              value={8}
            >
              Round up RM 0.08
            </button>
            <button name="amount" className="rounded border border-stone-300 p-6" value={100}>
              RM 1
            </button>
            <button name="amount" className="rounded border border-stone-300 p-6" value={500}>
              RM 5
            </button>
          </DonateForm>
        </div>
      </main>
      <aside>
        <p className="pt-4 pb-6 text-center">
          Lorem ipsum dolor sit amet, consectetur adipisicing elit. Illum possimus deserunt rerum?
        </p>
      </aside>
    </>
  );
}
