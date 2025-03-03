import Image from 'next/image';
import Link from 'next/link';
type Props = {
  className?: string;
  text: string;
  imageSrc?: string;
  linkHref?: string;
  linkText?: string;
};
export default function Description({ className, text, imageSrc, linkHref, linkText }: Props) {
  return (
    <p className={`${className} ml-1 border-l border-stone-500 pl-5`}>
      {text}
      {linkHref && <br />}
      {linkHref && (
        <Link href={linkHref}>
          {imageSrc && (
            <Image
              className="mt-1 mb-[0.25em] inline-block"
              src={imageSrc}
              alt=""
              width={28}
              height={28}
            />
          )}
          {linkText}
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth="1.25"
            stroke="currentColor"
            className="mb-[0.15em] inline-block size-[0.75em]"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="m8.25 4.5 7.5 7.5-7.5 7.5"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
        </Link>
      )}
    </p>
  );
}
