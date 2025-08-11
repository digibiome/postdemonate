import Hero from '@/components/home/hero';
import HeroSection from '@/components/home/heroSection';
import Sites from '@/components/home/sites';

export default function Home() {
  return (
    <main className="grid grid-cols-1 grid-rows-[1fr] overflow-x-hidden">
      <HeroSection />
      {/* <Hero />
      <Sites /> */}
    </main>
  );
}
