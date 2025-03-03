type Props = {
  className?: string;
  text: string;
};

export default function Time({ className, text }: Props) {
  return (
    <time
      className={`${className} relative inline-grid grid-cols-[auto_1fr] gap-[1em] font-semibold`}
      dateTime=""
    >
      <span className="size-[0.5em] self-center rounded-full bg-stone-800 outline-[0.25px] outline-offset-2"></span>
      <span className="first-letter:uppercase">{text}</span>
      <span className="absolute col-[1/2] row-[1/2] -m-2 aspect-square w-full place-self-center rounded-full border outline-[0.25px] outline-offset-8 outline-stone-300"></span>
    </time>
  );
}
