'use client';
import { LalezarType } from '@/libraries/google-fonts';
import Image from 'next/image';
export default function FunRun({
  formAction,
  isPending,
}: {
  formAction: (payload: FormData) => void;
  isPending: boolean;
}) {
  return (
    <article className="relative grid grid-rows-[auto_auto_1fr_auto] gap-2 overflow-y-auto rounded-md bg-stone-200 p-4 text-stone-700">
      <header className="contents">
        <Image
          className="aspect-video h-auto w-full rounded-lg object-cover"
          src="/assets/sites/runrise/runrise-hero.png"
          width={1080}
          height={799}
          alt=""
        />
        <div className="rounded-lg border-t-4 border-orange-400 bg-stone-100 p-4">
          <h1 className={`${LalezarType.className} text-xl leading-none uppercase`}>Fun Run</h1>
          <p>11 Sep 2025 · MAEPS Serdang</p>
        </div>
      </header>
      <section className="rounded-lg border-t-4 border-orange-400 bg-stone-100 p-4">
        <header className={`${LalezarType.className} text-lg leading-none uppercase`}>
          Ticket booking
        </header>
        <p className="py-2 text-sm text-stone-500">
          For every ticket, RM25 goes to Education Outreach supporting volunteers tutoring for free
          in rural areas.
        </p>
        <ul className="grid gap-2 pt-2">
          <li className="flex justify-between">
            1 Half Marathon Ticket <span>RM 50.00</span>
          </li>
          <li className="flex justify-between">
            Platform fee <span>RM 5.00</span>
          </li>
          <li className="flex justify-between text-lg font-semibold">
            Amount due <span>RM 55.00</span>
          </li>
        </ul>
      </section>
      <footer>
        <form className="grid" action={formAction}>
          <button
            disabled={isPending}
            type="submit"
            name="amount"
            value={10000}
            className={`${LalezarType.className} rounded-lg bg-orange-400 p-4 text-lg leading-none text-white uppercase disabled:bg-transparent disabled:text-inherit`}
          >
            {isPending ? 'Processing...' : 'Pay'}
          </button>
        </form>
      </footer>
    </article>
  );
}
