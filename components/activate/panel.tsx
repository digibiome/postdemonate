import type { ReactNode } from 'react';
import Image from 'next/image';
import { LustriaType } from '@/libraries/google-fonts';

export default function ActivationPanel({
  step,
  children,
}: {
  step: 'activate' | 'otp';
  children: ReactNode;
}) {
  return (
    <div className="grid min-h-0 overflow-hidden bg-stone-100 pb-7 sm:m-2 sm:h-64 sm:grid-cols-[16.5rem_18.5rem] sm:pb-0">
      <div className="relative mx-5 mt-5 h-[7.5rem] overflow-hidden rounded sm:m-0 sm:h-64 sm:rounded-none">
        <Image
          src="/assets/postdonate/activation.png"
          alt="A smiling PostDonate supporter"
          fill
          sizes="(min-width: 640px) 16.5rem, calc(100vw - 2.5rem)"
          className="object-cover object-center"
          priority
        />
      </div>
      <div className="grid content-start gap-3 px-5 pt-4 sm:pt-11 sm:pr-4 sm:pl-6">
        <header>
          <h1 className={`${LustriaType.className} text-xl leading-none tracking-normal`}>
            {step === 'activate' ? 'Activate account' : 'Verify OTP'}
          </h1>
        </header>
        {children}
      </div>
    </div>
  );
}
