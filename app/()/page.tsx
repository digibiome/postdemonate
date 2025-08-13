import Hero from '@/components/home/hero';
import How from '@/components/home/how';
import Sites from '@/components/home/sites';

export default function Home() {
  return (
    <main className="grid grid-cols-1 grid-rows-[1fr] items-start overflow-x-hidden">
      <Hero />
      <Sites />
      <How />
    </main>
  );
}
