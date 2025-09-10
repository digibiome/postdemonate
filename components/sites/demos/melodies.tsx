'use client';
import Image from 'next/image';
export default function Melodies({
  formAction,
  isPending,
}: {
  formAction: (payload: FormData) => void;
  isPending: boolean;
}) {
  return (
    <article className="relative grid grid-rows-[1fr_auto_auto] overflow-y-auto rounded-md bg-stone-200 text-stone-700">
      <header className="grid grid-cols-1 grid-rows-[auto_auto_1fr] text-center">
        <Image
          className="col-[1/-1] row-[1/-1] h-full w-full object-cover"
          src="/assets/sites/melodies/gala-hero.jpg"
          width={720}
          height={240}
          alt=""
        />
        <h1 className="col-[1/-1] row-[1/-1] px-4 pt-8 leading-none tracking-[5] uppercase">
          Charity Gala
        </h1>
      </header>
      <section className="mx-4 -mt-32 bg-stone-100">
        <h2
          className={`border-b border-b-stone-300 px-4 py-3 text-center text-xs leading-none tracking-[2] text-stone-500 uppercase`}
        >
          Order summary
        </h2>
        <dl className="px-4 py-3">
          <div className="grid grid-cols-[1fr_auto]">
            <dt>1 Charity Gala Seat</dt>
            <dd>RM 150.00</dd>
            <dd className="col-[1/-1] pb-2 text-sm leading-[1.15] italic">
              50% of the sales goes to <br />
              KL Orchestra
            </dd>
          </div>
          <div className="flex justify-between text-stone-500">
            <dt>Subtotal</dt>
            <dd>RM 150.00</dd>
          </div>
          <div className="flex justify-between text-stone-500">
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
        <form className="grid p-4" action={formAction}>
          <button
            disabled={isPending}
            name="amount"
            type="submit"
            value={7500}
            className="bg-blue-400 p-4 text-center font-semibold text-blue-50 disabled:bg-transparent disabled:text-inherit"
          >
            {isPending ? 'Processing...' : 'Make payment'}
          </button>
        </form>
      </footer>
    </article>
  );
}
