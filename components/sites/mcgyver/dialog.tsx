'use client';
import DonaidSmall from '@/components/graphics/donaidSmall';
import DemoLink from '@/components/header/demo-link';
import { WorkSansType } from '@/libraries/fonts';
import clsx from 'clsx';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';

export default function McGyverDialog() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [step, setStep] = useState(1);
  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog) {
      dialog.showModal();
    }
  }, [dialogRef]);
  return (
    <dialog ref={dialogRef}>
      <form
        className="fixed inset-0 isolate grid grid-rows-[auto_auto_auto_1fr_auto] overflow-auto bg-stone-200 [&>*]:col-[1]"
        action=""
      >
        <picture className="relative row-[1/3]">
          <Image
            className="absolute inset-0 -z-10 h-full w-full object-cover brightness-50"
            src={`/assets/donaid/mcgyver-start.jpg`}
            width={300}
            height={720}
            alt=""
          />
        </picture>
        <h2 className="row-[1] pt-4 pb-2 text-center">
          <Link className={clsx('text-white', WorkSansType.className)} href="/">
            <DonaidSmall className="inline-block h-[0.7em] w-auto align-baseline [&_*]:fill-current" />{' '}
            <span className="font-bold tracking-[-0.5]">DonAid</span> OTC Donation
          </Link>
        </h2>
        <Image
          className="row-[2/4] self-start justify-self-center rounded border border-stone-300"
          src={`/assets/sites/mcgyver/screens/${step}.png`}
          width={240}
          height={520}
          alt=""
        />
        <p className="row-[4] px-4 text-center">
          {step === 1 && <>This is the dialog content.</>}
          {step === 2 && <>This is the second step content.</>}
          {step === 3 && <>This is the third step content.</>}
          {step === 4 && <>This is the fourth step content.</>}
        </p>
        <fieldset className="row-[5] grid gap-4 p-4">
          {step < 4 && (
            <button
              className="rounded bg-blue-700 px-4 py-3 text-blue-100"
              type="button"
              onClick={() => setStep(step + 1)}
            >
              Next
            </button>
          )}
          <button
            className="px-4 py-3"
            type="button"
            onClick={() => {
              dialogRef.current?.close();
              setStep(1);
            }}
          >
            {step === 4 ? 'Start' : 'Skip'}
          </button>
        </fieldset>
      </form>
    </dialog>
  );
}
