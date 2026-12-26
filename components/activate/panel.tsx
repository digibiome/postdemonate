import type { ReactNode } from 'react';
import Image from 'next/image';
import type { AccountMode } from '@/components/activate/utilities';
import { LustriaType } from '@/libraries/google-fonts';

export default function ActivationPanel({
  mode,
  children,
}: {
  mode: AccountMode;
  children: ReactNode;
}) {
  return (
    <div className="grid min-h-0 overflow-hidden bg-stone-100 pb-7 sm:m-2 sm:min-h-64 sm:grid-cols-[16.5rem_18.5rem] sm:pb-0">
      <div className="relative mx-5 mt-5 h-[7.5rem] overflow-hidden rounded sm:m-0 sm:h-full sm:rounded-none">
        <Image
          src="/assets/postdonate/activation.png"
          alt="A smiling Postdonate supporter"
          fill
          sizes="(min-width: 640px) 16.5rem, calc(100vw - 2.5rem)"
          className="object-cover object-center"
          priority
        />
      </div>
      <div className="grid content-start gap-3 px-5 pt-4 sm:py-6 sm:pr-4 sm:pl-6">
        <header>
          <h1 className={`${LustriaType.className} text-xl leading-none tracking-normal`}>
            {mode === 'create' ? 'Create account' : 'Sign in'}
          </h1>
        </header>
        {children}
      </div>
    </div>
  );
}
