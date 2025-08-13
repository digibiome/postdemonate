import Carousel from '@/components/home/carousel';

export default function Sites() {
  return (
    <section
      className="grid grid-cols-1 grid-rows-[auto_1fr] self-start overflow-x-hidden py-4 text-center"
      aria-labelledby="demo-sites"
      id="sites"
    >
      <h1 id="demo-sites" className="px-4 text-[0.625rem] leading-[1] tracking-[0.25em] uppercase">
        Demo sites
      </h1>
      <Carousel />
    </section>
  );
}
