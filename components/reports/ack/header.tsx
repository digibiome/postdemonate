import Clock from '@/components/graphics/clock';
import Forward from '@/components/graphics/forward';
import News from '@/components/graphics/news';
import QRCode from '@/components/graphics/qrCode';
import DateText from '@/components/reports/date-text';
import ReportNav from '@/components/reports/nav';
import { Popover, PopoverReference, PopoverRoot } from '@/components/reports/popover';
import TimeText from '@/components/reports/time-text';
import { ID, RM } from '@/libraries/utilities';
import { AckReport } from '@/services/acknowledgment';
import Image from 'next/image';
import Link from 'next/link';
import { JSX } from 'react/jsx-runtime';

export default function AckHeader({
  ack,
  title,
  steps,
  totalSteps,
}: {
  ack: AckReport;
  title: string;
  steps: { key: string; desc: JSX.Element }[];
  totalSteps: number;
}) {
  return (
    <header className="flex flex-col pt-6 md:flex-row">
      <section aria-label="Report details" className="grid grow grid-rows-[auto_1fr_auto]">
        <ReportNav title={title} steps={steps} totalSteps={totalSteps} />
        <table className="headerdetails__table">
          <tbody>
            <tr className="headerdetails__row">
              <th className="headerdetails__th">
                <QRCode className="headerdetails__thicon" />
                <span className="headerdetails__thtext">ID</span>
              </th>
              <td className="headerdetails__td">{ack.tag}</td>
            </tr>
            <tr className="headerdetails__row">
              <th className="headerdetails__th">
                <PopoverRoot step="period">
                  <p className="flex items-center gap-1">
                    <PopoverReference tag="span">
                      <Clock className="headerdetails__thicon" />
                    </PopoverReference>
                    <span className="headerdetails__thtext">Period</span>
                  </p>
                  <Popover currentStep="period" steps={steps} totalSteps={totalSteps} />
                </PopoverRoot>
              </th>
              <td className="headerdetails__td">
                <time>
                  <DateText className="text-stone-400" date={ack.createdAt} />{' '}
                  <TimeText date={ack.createdAt} />
                  {' - '}
                  <DateText className="text-stone-400" date={ack.closedAt} />{' '}
                  <TimeText date={ack.closedAt} />
                </time>
              </td>
            </tr>
            <tr className="headerdetails__row">
              <PopoverRoot step="status">
                <th className="headerdetails__th">
                  <PopoverReference tag="span" className="self-center">
                    <News className="headerdetails__thicon" />
                  </PopoverReference>
                  <span className="headerdetails__thtext">Status</span>
                  <Popover currentStep="status" steps={steps} totalSteps={totalSteps} />
                </th>
              </PopoverRoot>
              <td className="headerdetails__td">
                <div className="grid grid-cols-[auto_minmax(0,1fr)] items-baseline gap-x-1">
                  <span className="-my-0.5 rounded-full bg-stone-600 px-1.5 py-0.5 text-stone-300 uppercase">
                    {ack.status}
                  </span>
                  <Link
                    className="inline-flex max-w-max items-baseline"
                    href={`/rem/${ack.remittanceTag}?tag=${ack.tag}`}
                  >
                    <span className="min-w-0 flex-1 overflow-x-clip text-ellipsis whitespace-nowrap">
                      {ack.remittanceTag}
                    </span>
                    <Forward className="inline-block size-2.25 self-center" />
                  </Link>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
        <PopoverRoot step="campaign">
          <PopoverReference
            tag="h1"
            className="xs:mb-6 mb-4 max-w-max space-y-2 px-4 sm:mb-10.25 md:ps-9 md:pe-0"
          >
            <span className="block text-xs leading-none text-stone-400">Campaign</span>
            <span className="xs:text-2xl block text-xl leading-none text-balance">
              {ack.partnership.campaign.name}
            </span>
          </PopoverReference>
          <Popover currentStep="campaign" steps={steps} totalSteps={totalSteps} />
        </PopoverRoot>
      </section>
      <section aria-label="Partnership details" className="contents">
        <dl className="xs:grid-cols-[1fr_auto] grid justify-items-start ps-4 md:grid-cols-1 md:justify-items-end md:ps-0 md:pe-9">
          <div aria-labelledby="from" className="xs:col-[1] xs:row-[1]">
            <dt id="from" className="sr-only">
              From
            </dt>
            <dd className="flex flex-row-reverse gap-x-1.5 md:flex-row">
              <div className="xs:text-end grid justify-items-start gap-y-1 pt-1.5 md:justify-items-end">
                {ack.partnership.merchant.name}
                <div className="flex flex-row-reverse items-baseline gap-1 text-xs leading-none text-stone-400 md:flex-row">
                  {ID(ack.partnership.merchant.id)}
                  <PopoverRoot step="partner">
                    <PopoverReference
                      tag="span"
                      className="rounded-full border border-stone-300 px-1.5 py-0.5 text-start text-stone-500 uppercase"
                    >
                      Partner
                    </PopoverReference>
                    <Popover currentStep="partner" steps={steps} totalSteps={totalSteps} />
                  </PopoverRoot>
                </div>
              </div>
              <picture className="grid shrink-0">
                <Image
                  className="rounded-xl border border-stone-300 bg-white"
                  src={`/assets/merchants/${ack.partnership.merchant.slug}/logo.png`}
                  alt="Partner"
                  width={32}
                  height={32}
                />
              </picture>
            </dd>
          </div>
          <div
            aria-labelledby="progress"
            className="xs:col-[2] xs:row-[1/3] xs:justify-self-end xs:content-end xs:justify-items-end xs:py-4 row-[3] grid gap-2 pe-4 pb-4 md:col-auto md:row-auto md:me-4 md:content-center md:border-e md:border-e-stone-300 md:pe-5.5"
          >
            <dt id="progress" className="text-xs leading-none text-stone-400">
              Report total
            </dt>
            <dd className="xs:justify-items-end grid gap-0.5">
              <p className="block text-xl leading-none text-stone-700">{RM(ack.amount)}</p>
              <PopoverRoot step="total">
                <PopoverReference tag="p" className="block text-xs leading-none">
                  {ack.count} donations
                </PopoverReference>
                <Popover currentStep="total" steps={steps} totalSteps={totalSteps} />
              </PopoverRoot>
            </dd>
          </div>
          <div aria-labelledby="to" className="xs:col-[1] xs:row-[2] md:col-auto md:row-auto">
            <dt id="to" className="sr-only">
              To
            </dt>
            <dd className="flex flex-row-reverse gap-x-1.5 py-3 md:flex-row">
              <div className="xs:text-end grid justify-items-start gap-y-1 pt-1.5 md:justify-items-end">
                {ack.partnership.campaign.charity.name}
                <div className="text-xs text-stone-400">
                  {ID(ack.partnership.campaign.charity.id)}
                  <PopoverRoot step="charity">
                    <PopoverReference
                      tag="span"
                      className="rounded-full border border-stone-300 px-1.5 py-0.5 text-start text-stone-500 uppercase"
                    >
                      Charity
                    </PopoverReference>
                    <Popover currentStep="charity" steps={steps} totalSteps={totalSteps} />
                  </PopoverRoot>
                </div>
              </div>
              <picture className="grid shrink-0">
                <Image
                  className="rounded-xl border border-stone-300 bg-white"
                  src={`/assets/charities/${ack.partnership.campaign.charity.slug}/logo.png`}
                  alt="Charity"
                  width={32}
                  height={32}
                />
              </picture>
            </dd>
          </div>
        </dl>
      </section>
    </header>
  );
}
