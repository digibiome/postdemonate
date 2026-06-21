import Menu from '@/components/shared/header/menu';
import DonaidSmall from '@/components/graphics/donaidSmall';

export default function Header() {
  return (
    <header className="flex items-center justify-between rounded-tr-xl bg-stone-200 p-5">
      <h2 className="flex rounded-t bg-stone-200">
        <a
          className="text-brand-500 flex items-baseline gap-x-[0.2em] text-[1.25rem] font-bold xl:text-[2rem]"
          href="/"
        >
          DonAid
          <DonaidSmall className="inline-block h-[0.7em] w-auto align-baseline" />
          Verify
        </a>
      </h2>
      <Menu />
    </header>
  );
}
