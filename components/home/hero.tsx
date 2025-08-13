import Back from '@/components/graphics/back';
import Forward from '@/components/graphics/forward';
import { GochiHandType } from '@/libraries/fonts';

export default function Hero() {
  return (
    <section className="px-4 py-4 text-center">
      <h1 className="mb-3 text-[1.5rem] leading-[1] font-medium tracking-[-0.04em]">
        Get{' '}
        <span className={`${GochiHandType.className} text-[1.25em] leading-none`}>first-hand</span>{' '}
        experience
        <br /> with DonAid Demo simulation
      </h1>
      <p className="max-w-[40ch]">
        We simulate five popular types of fundraising partnerships. Try them, it’s on us
      </p>
      <a href="#how" className="inline-block py-2 text-blue-800">
        How it works
        <Back className="mx-auto size-3 -rotate-90 align-middle" />
      </a>
    </section>
  );
}
