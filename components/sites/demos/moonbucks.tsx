'use client';
import { LalezarType } from '@/libraries/fonts';
import Image from 'next/image';
export default function Moonbucks({ formAction }: { formAction: (payload: FormData) => void }) {
  return (
    <article className="relative grid grid-rows-[auto_1fr_auto] overflow-y-auto rounded-md bg-stone-200 text-stone-700">
      <header className="flex justify-between px-4 pt-4 text-lg leading-none">
        <h4 className={`${LalezarType.className} text-[#026939] uppercase`}>Moonbucks</h4>
        <p className="text-base leading-[inherit] text-stone-500">Bukit Bintang</p>
      </header>
      <section>
        <header
          className={`${LalezarType.className} flex justify-between border-b border-stone-300 px-4 text-lg`}
        >
          <p>Dine-in</p>
          <p>RM</p>
        </header>
        <ul>
          <li className="flex gap-4 border-b border-stone-300 p-4">
            <Image
              className="h-full w-auto rounded-lg bg-stone-300"
              src="/assets/sites/moonbucks/latte.png"
              width={140}
              height={140}
              alt=""
            />
            <dl className="grid flex-grow grid-rows-[auto_auto_1fr]">
              <dt className={`${LalezarType.className} mt-1.5 text-xl leading-none`}>Latte</dt>
              <dd>Hot · Regular</dd>
              <dd className={`${LalezarType.className} self-end text-end text-xl leading-none`}>
                12.90
              </dd>
            </dl>
          </li>
          <li className="flex gap-4 border-b border-stone-300 p-4">
            <Image
              className="h-full w-auto rounded-lg bg-stone-300"
              src="/assets/sites/moonbucks/cake.png"
              width={140}
              height={140}
              alt=""
            />
            <dl className="grid flex-grow grid-rows-[auto_auto_1fr]">
              <dt className={`${LalezarType.className} mt-1.5 text-xl leading-none`}>Red Velvet</dt>
              <dd>1 slice</dd>
              <dd className={`${LalezarType.className} text-end text-xl leading-none`}>8.50</dd>
            </dl>
          </li>
          <li className="flex gap-4 border-b border-stone-300 p-4">
            <Image
              className="h-full w-auto rounded-lg bg-stone-300"
              src="/assets/sites/moonbucks/donation.png"
              width={140}
              height={140}
              alt=""
            />
            <dl className="grid flex-grow grid-rows-[auto_auto_1fr]">
              <dt className={`${LalezarType.className} mt-1.5 text-xl leading-none`}>
                Points donation
              </dt>
              <dd className="mb-1.5">
                200 points ·{' '}
                <span className="rounded bg-green-800 decoration-clone px-1 py-0.5 text-xs font-semibold text-green-50">
                  Luna Campaign
                </span>
              </dd>
              <dd className={`${LalezarType.className} text-end text-xl leading-none`}>0.20</dd>
            </dl>
          </li>
        </ul>
      </section>
      <footer className="rounded-t-3xl bg-green-950 py-4 text-green-50">
        <section className="grid gap-1 px-4">
          <figure className="flex items-center gap-6">
            <Image
              className="h-auto w-18"
              src="/assets/sites/moonbucks/card.png"
              width={155}
              height={98}
              alt=""
            />
            <figcaption className="py-2">
              <p className={`${LalezarType.className} text-xl leading-none`}>Donald Aiden</p>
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
        <section className="grid gap-2">
          <p className="flex justify-between px-4">
            GST (8%) <span>1.71</span>
          </p>
          <form className="grid px-4" action={formAction}>
            <button
              type="submit"
              name="amount"
              value={20}
              className={`${LalezarType.className} grid rounded-2xl bg-[#026939] p-4 text-center text-xl leading-none`}
            >
              Pay RM 23.11
            </button>
          </form>
        </section>
      </footer>
    </article>
  );
}
