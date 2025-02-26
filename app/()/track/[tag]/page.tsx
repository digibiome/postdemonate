import { read } from '../../../../services/donation';

export default async function Tag({ params }: { params: Promise<{ tag: string }> }) {
  const tag = decodeURIComponent((await params).tag);
  const donation = read(tag);
  const parts = tag.split('-');
  const version = parts[0];
  const service = parts[1];
  const charity = parts[2];
  const campaign = parts[3];
  const merchant = parts[4];
  const site = parts[5];
  const point = parts[6];
  const currency = parts[7];
  const amount = parts[8];
  const date = parts[9];
  const time = parts[10];

  return (
    <main className="grid">
      <img
        className="col-start-1 row-start-1 h-[50vh] w-full object-cover sm:col-span-4 sm:mx-4 sm:h-[75vh] sm:w-[calc(100%-2rem)] sm:max-w-screen-xl sm:justify-self-center sm:rounded-md"
        src="https://placehold.co/1280x720"
        alt=""
      />
      <article className="mx-2 -mt-8 mb-2 grid max-w-max grid-cols-[1fr_auto] gap-1.5 justify-self-center rounded-md border border-stone-300 bg-stone-50 p-4 sm:col-span-2 sm:col-start-2 sm:grid-cols-[auto_1fr_auto] sm:grid-rows-[auto_1fr] sm:gap-x-8 sm:gap-y-4 sm:p-6">
        <dl className="sm:row-start-1 sm:row-end-3">
          <dd className="sr-only">Donation Details</dd>
          <dt className="text-2xl leading-none font-semibold sm:text-3xl">RM0.04</dt>
          <dt className="text-sm text-stone-500">
            <time dateTime="">4:30pm, today</time>
          </dt>
        </dl>
        <h2 className="relative col-span-2 text-xl leading-[1.1] sm:col-span-1 sm:text-3xl">
          Campaign Name
          <a className="before:absolute before:inset-0" href="#">
            <span className="sr-only">Visit Campaign</span>
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth="1.25"
              stroke="currentColor"
              className="mb-[0.15em] inline-block size-[0.75em] align-middle"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="m8.25 4.5 7.5 7.5-7.5 7.5"
                vectorEffect="non-scaling-stroke"
              />
            </svg>
          </a>
        </h2>
        <dl className="col-span-2 flex flex-wrap gap-[0.5em] sm:col-span-1 sm:col-start-2 sm:grid sm:content-start">
          <dd className="sr-only">From</dd>
          <dt className="relative">
            <img className="inline-block" src="https://placehold.co/28" alt="" />
            {' Merchant Site Name'}
            <a className="before:absolute before:inset-0" href="#">
              <span className="sr-only">Visit Merchant</span>
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth="1.25"
                stroke="currentColor"
                className="mb-[0.15em] inline-block size-[0.75em] align-middle"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="m8.25 4.5 7.5 7.5-7.5 7.5"
                  vectorEffect="non-scaling-stroke"
                />
              </svg>
            </a>
          </dt>
          <dd className="sr-only">To</dd>
          <dt className="relative">
            <img className="inline-block" src="https://placehold.co/28" alt="" />
            {' Charity Name'}
            <a className="before:absolute before:inset-0" href="#">
              <span className="sr-only">Visit Charity</span>
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth="1.25"
                stroke="currentColor"
                className="mb-[0.15em] inline-block size-[0.75em] align-middle"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="m8.25 4.5 7.5 7.5-7.5 7.5"
                  vectorEffect="non-scaling-stroke"
                />
              </svg>
            </a>
          </dt>
        </dl>
        <a className="col-start-2 row-start-1 sm:col-start-3 sm:row-end-3" href="#">
          <img className="size-10 sm:size-24" src="https://placehold.co/72" alt="QR Code" />
        </a>
      </article>
      <p>{tag}</p>
      <aside className="px-2 py-5 text-center sm:col-start-2 sm:my-8 sm:mr-8 sm:text-right">
        <h2 className="mb-3 text-xl leading-[1.1] font-medium">
          Get <strong className="font-script">notified</strong> to see <br />
          the money arrive
        </h2>
        <a
          className="inline-flex items-center gap-[0.25em] border border-stone-500 px-[0.5em] py-[0.25em]"
          href="#"
        >
          WhatsApp <img src="https://placehold.co/24" alt="" />
        </a>
      </aside>
      <aside className="p-4 sm:col-span-2 sm:-ml-8">
        <ol>
          <li>
            <time
              className="relative inline-grid grid-cols-[auto_1fr] gap-[1em] font-semibold before:size-[0.5em] before:self-center before:rounded-full before:bg-stone-800 before:outline before:outline-[0.25px] before:outline-offset-2 after:absolute after:col-[1/2] after:row-[1/2] after:-m-2 after:aspect-square after:w-full after:place-self-center after:rounded-full after:border after:outline after:outline-[0.25px] after:outline-offset-8 after:outline-stone-300"
              dateTime=""
            >
              4:30pm, Yesterday
            </time>
            <p className="ml-1 border-l border-stone-500 pl-5">
              This donation was made at <br />
              <a className="" href="#">
                <img
                  className="mt-1 mb-[0.25em] inline-block"
                  src="https://placehold.co/28"
                  alt=""
                />
                {' Merchant Site Name'}
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth="1.25"
                  stroke="currentColor"
                  className="mb-[0.15em] inline-block size-[0.75em]"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="m8.25 4.5 7.5 7.5-7.5 7.5"
                    vectorEffect="non-scaling-stroke"
                  />
                </svg>
              </a>
            </p>
            <p className="ml-1 max-w-[48ch] border-l border-stone-500 pr-2 pb-4 pl-5 text-sm text-stone-600">
              Include a message for the merchant here to boost their CSR profile and possibly an
              affiliate promotion
              <img className="my-4" src="https://placehold.co/540" alt="" />
              <a className="" href="#">
                Merchant's call to action
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth="1.25"
                  stroke="currentColor"
                  className="mb-[0.15em] inline-block size-[0.75em]"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="m8.25 4.5 7.5 7.5-7.5 7.5"
                    vectorEffect="non-scaling-stroke"
                  />
                </svg>
              </a>
            </p>
          </li>
        </ol>
      </aside>
    </main>
  );
}
