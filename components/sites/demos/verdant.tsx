'use client';
import Image from 'next/image';
export default function Besco({
  formAction,
  isPending,
}: {
  formAction: (payload: FormData) => void;
  isPending: boolean;
}) {
  return (
    <article className="relative grid grid-rows-[auto_1fr_auto] overflow-y-auto rounded-md bg-stone-200 text-stone-700">
      <header className="flex items-center justify-between bg-stone-100 px-4 py-3">
        <Image
          className="h-4 w-auto"
          src="/assets/sites/besco/besco-logo.png"
          width={196}
          height={48}
          alt=""
        />
        <p className="leading-none text-stone-400">
          Scanned Items{' '}
          <span className="inline-flex aspect-square items-center rounded bg-[#ff0000] px-1.5 font-semibold text-red-50 [counter-set:item_3] before:content-[counter(item)]"></span>
        </p>
      </header>
      <ul className="list-inside leading-none [counter-increment:num] sm:marker:content-[counter(num)]">
        <li className="flex border-t border-stone-200 text-stone-600">
          <Image
            className="size-20 opacity-75"
            src="/assets/sites/besco/bread.png"
            width={140}
            height={140}
            alt=""
          />
          <dl className="grid flex-grow content-center py-4">
            <dt className="leading-tight font-semibold">Breadwinner Loaf</dt>
            <dd className="py-1 text-stone-500">Regular · 500g</dd>
            <dd className="px-4 text-end font-semibold">
              <sup>RM</sup> 4.50
            </dd>
          </dl>
        </li>
        <li className="flex border-t border-stone-200 text-stone-600">
          <Image
            className="size-20 opacity-75"
            src="/assets/sites/besco/butter.png"
            width={140}
            height={140}
            alt=""
          />
          <dl className="grid flex-grow content-center py-4">
            <dt className="leading-tight font-semibold">Bigg’s Butter</dt>
            <dd className="py-1 text-stone-500">Salted · 250g</dd>
            <dd className="px-4 text-end font-semibold">
              <sup>RM</sup> 4.20
            </dd>
          </dl>
        </li>
        <li className="flex border-t border-stone-200 bg-blue-50 text-stone-600">
          <Image
            className="size-20"
            src="/assets/sites/besco/mineral.png"
            width={140}
            height={140}
            alt=""
          />
          <dl className="grid flex-grow content-center py-4">
            <dt className="leading-tight font-semibold">Verdant Drinking Water</dt>
            <dd className="mb-1 py-1 text-stone-500">
              500 mL{' '}
              <span className="rounded bg-blue-500 box-decoration-clone px-1 py-0.5 text-xs leading-none font-semibold text-blue-50">
                Hopewell Campaign
              </span>
            </dd>
            <dd className="px-4 text-end font-semibold">
              <sup>RM</sup> 4.20
            </dd>
          </dl>
        </li>
      </ul>
      <footer className="sticky bottom-0 bg-gradient-to-b from-transparent via-stone-200/75 via-15% to-stone-200 px-4 pt-8 pb-4">
        <p className="py-2 text-center text-sm text-stone-500">GST (8%) RM 1.03</p>
        <form className="grid" action={formAction}>
          <button
            disabled={isPending}
            type="submit"
            name="amount"
            value={100}
            className="sticky bottom-0 flex justify-center gap-2 rounded bg-[#000AFF] p-4 text-lg font-semibold text-blue-50 disabled:bg-transparent disabled:text-inherit"
          >
            {isPending ? 'Processing...' : 'Pay RM 13.90'}
          </button>
        </form>
      </footer>
    </article>
  );
}
