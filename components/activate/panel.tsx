import type { ReactNode } from 'react';
import Image from 'next/image';

export default function ActivationPanel({
  step,
  children,
}: {
  step: 'activate' | 'otp';
  children: ReactNode;
}) {
  return (
    <div className="grid min-h-0 overflow-hidden bg-stone-100 sm:grid-cols-[minmax(15rem,0.9fr)_minmax(19rem,1.1fr)]">
      <div className="relative hidden min-h-[34rem] overflow-hidden sm:block">
        <Image
          src="/assets/donaid/activation.png"
          alt="A smiling DonAid supporter"
          fill
          sizes="24rem"
          className="object-cover object-[50%_35%]"
          priority
        />
        <div className="from-brand-800/90 absolute inset-x-0 bottom-0 bg-linear-to-t to-transparent p-7 pt-20 text-white">
          <p className="text-lg font-semibold">
            Follow every donation, from acknowledgement to delivery.
          </p>
        </div>
      </div>
      <div className="grid content-center gap-6 p-6 sm:p-9">
        <header>
          <p className="text-brand-600 text-xs font-semibold tracking-wider uppercase">
            DonAid Demo
          </p>
          <h1 className="mt-2 text-2xl font-semibold">
            {step === 'activate' ? 'Activate account' : 'Verify OTP'}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-stone-500">
            {step === 'activate'
              ? 'Use your WhatsApp number to receive donation progress updates.'
              : 'Enter the 6-digit code sent to your WhatsApp number.'}
          </p>
        </header>
        {children}
      </div>
    </div>
  );
}
