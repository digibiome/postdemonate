import { add } from '@/services/donation';
import Image from 'next/image';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import DonateForm from '@/components/sites/donate-form';

export default function Besco() {
  async function handleDonation(formData: FormData) {
    'use server';
    revalidatePath('/besco', 'page');
    const tag = await add({
      partnershipId: 3,
      pointId: 3,
      amount: Number(formData.get('amount')),
      // timezone: String(formData.get('timezone')),
      timestamp: new Date(String(formData.get('timestamp'))),
    });
    redirect(`/besco/thanks?tag=${tag}`);
  }
  return (
    <>
      <main className="grid flex-1 grid-rows-[auto_1fr_auto] overflow-y-auto rounded-md border border-stone-300 bg-stone-200 text-sm leading-[1.25] [--spacing:0.15rem]">
        <header className="flex justify-between bg-stone-100 p-4">
          <Image
            className="h-6 w-auto"
            src="/assets/sites/besco/besco-logo.png"
            width={196}
            height={48}
            alt=""
          />
          <p className="leading-none text-stone-600">
            Scanned Items{' '}
            <span className="inline-flex aspect-square items-center rounded bg-[#ff0000] px-2 font-extrabold text-red-50 [counter-set:item_3] before:content-[counter(item)]"></span>
          </p>
        </header>
        <ul className="list-inside leading-none [counter-increment:num] sm:marker:content-[counter(num)]">
          <li className="flex border-t border-stone-200 px-4 text-stone-600">
            <Image
              className="h-35 w-35 opacity-75"
              src="/assets/sites/besco/bread.png"
              width={140}
              height={140}
              alt=""
            />
            <dl className="grid flex-grow content-center py-4">
              <dt className="text-[1.15em] leading-tight font-extrabold">Breadwinner Loaf</dt>
              <dd className="py-1">Regular · 500g</dd>
              <dd className="pt-4 text-end font-extrabold">
                <sup>RM</sup> 4.50
              </dd>
            </dl>
          </li>
          <li className="flex border-t border-stone-200 px-4 text-stone-600">
            <Image
              className="h-35 w-35 opacity-75"
              src="/assets/sites/besco/butter.png"
              width={140}
              height={140}
              alt=""
            />
            <dl className="grid flex-grow content-center py-4">
              <dt className="text-[1.15em] leading-tight font-extrabold">Bigg’s Butter</dt>
              <dd className="py-1">Salted · 250g</dd>
              <dd className="pt-4 text-end font-extrabold">
                <sup>RM</sup> 4.20
              </dd>
            </dl>
          </li>
          <li className="flex border-t border-stone-200 bg-blue-50 px-4 text-stone-600">
            <Image
              className="h-35 w-35"
              src="/assets/sites/besco/mineral.png"
              width={140}
              height={140}
              alt=""
            />
            <dl className="grid flex-grow content-center py-4">
              <dt className="text-[1.15em] leading-tight font-extrabold">Verdant Drinking Water</dt>
              <dd className="py-1">
                500 mL{' '}
                <span className="rounded bg-blue-500 box-decoration-clone px-1 py-0.5 text-xs font-extrabold text-blue-50">
                  Hopewell Campaign
                </span>
              </dd>
              <dd className="pt-4 text-end font-extrabold">
                <sup>RM</sup> 4.20
              </dd>
            </dl>
          </li>
        </ul>
        <footer className="p-4">
          <p className="py-2 text-center text-sm text-stone-500">GST (8%) RM 1.25</p>
          <DonateForm className="grid" action={handleDonation}>
            <button
              name="amount"
              value={100}
              className="flex justify-center gap-2 rounded bg-[#000AFF] p-6 text-[1.25em] font-black text-blue-50"
            >
              <span>Pay</span>
              <span>RM 10.00</span>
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
