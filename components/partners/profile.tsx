import News from '@/components/graphics/news';
import Image from 'next/image';
import type { ComponentType, ReactNode } from 'react';

/** The page of one merchant, charity or campaign. */
export default function PartnerProfile({
  path,
  name,
  partner,
  logo = false,
  contact,
  numbers,
  headerLink,
  children,
}: {
  /** The section's address, which its pictures share. */
  path: 'merchants' | 'charities' | 'campaigns';
  name: string;
  partner: { name: string | null; slug: string | null; url: string | null; about: string | null };
  /** Whether the partner has a logo of its own. */
  logo?: boolean;
  contact: string;
  numbers: { icon: ComponentType<{ className?: string }>; text: ReactNode }[];
  /** Shown beside the name. */
  headerLink?: ReactNode;
  children?: ReactNode;
}) {
  const heading = 'text-xl leading-none sm:text-3xl';
  return (
    <main className="partner__profile group" aria-labelledby="hero">
      <header className="partner__header">
        <hgroup className="grid gap-2">
          <h1 className="text-xs leading-none">{name}</h1>
          {logo ? (
            <h2 className={`inline-flex items-center gap-2 ${heading}`}>
              <Image
                className="border-line rounded-xl border bg-white p-1"
                src={`/assets/${path}/${partner.slug}/logo.png`}
                alt=""
                width={32}
                height={32}
              />
              {partner.name}
            </h2>
          ) : (
            <h2 className={heading}>{partner.name}</h2>
          )}
        </hgroup>
        {headerLink}
      </header>

      <nav className="partner__tabs">
        <fieldset className="me-4 flex shrink-0 gap-4">
          <label className="inline-flex items-center gap-2">
            <input className="peer sr-only" type="radio" name="menu" id="overview" defaultChecked />
            <span className="text-ink-muted peer-checked:border-b-ink peer-checked:text-ink inline-flex items-center gap-1.5 border-b-2 border-b-transparent py-2 peer-checked:font-medium">
              <News className="size-3.5" />
              Overview
            </span>
          </label>
        </fieldset>
        <a
          className="border-line-control my-1 ms-auto me-1 shrink-0 rounded-xl border px-3 py-1"
          href={`mailto:${contact}`}
        >
          Contact
        </a>
        {partner.url && (
          <a
            className="border-line-control my-1 shrink-0 rounded-xl border px-3 py-1"
            href={`https://${partner.url}`}
          >
            Visit site
          </a>
        )}
      </nav>

      <article className="partner__content group-[:has(#overview:checked)]:grid">
        <picture className="partner__bg">
          <Image
            className="partner__img"
            src={`/assets/${path}/${partner.slug}/hero.jpg`}
            alt=""
            width={720}
            height={240}
          />
        </picture>
        <p className="partner__desc">{partner.about}</p>
        <ul aria-label="Campaign numbers" className="partner__numbers">
          {numbers.map(({ icon: Icon, text }, index) => (
            <li className="partner__number" key={index}>
              <Icon className="partner__numbericon" />
              <p className="partner__numbertext">{text}</p>
            </li>
          ))}
        </ul>
        {children}
      </article>
    </main>
  );
}
