import Clock from '@/components/graphics/clock';
import News from '@/components/graphics/news';
import QRCode from '@/components/graphics/qrCode';
import DateText from '@/components/reports/date-text';
import ReportNav from '@/components/reports/nav';
import { Popover, PopoverReference, PopoverRoot } from '@/components/reports/popover';
import TimeText from '@/components/reports/time-text';
import { ID, RM } from '@/libraries/utilities';
import { RemReport } from '@/services/remittance';
import Image from 'next/image';
import { JSX } from 'react';

export default function RemHeader({
  title,
  steps,
  totalSteps,
  rem,
}: {
  title: string;
  steps: { key: string; desc: JSX.Element }[];
  totalSteps: number;
  rem: RemReport;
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
              <td className="headerdetails__td">{rem.tag}</td>
            </tr>
            <tr className="headerdetails__row">
              <PopoverRoot step="period">
                <th className="headerdetails__th">
                  <PopoverReference tag="span">
                    <Clock className="headerdetails__thicon" />
                  </PopoverReference>
                  <span className="hidden pe-6 sm:inline">Period</span>
                  <Popover currentStep="period" steps={steps} totalSteps={totalSteps} />
                </th>
              </PopoverRoot>
              <td className="headerdetails__td">
                <time>
                  <DateText className="text-stone-400" date={rem.acknowledgementStart} />{' '}
                  <TimeText date={rem.acknowledgementStart} />
                  {' - '}
                  <DateText className="text-stone-400" date={rem.acknowledgementEnd} />{' '}
                  <TimeText date={rem.acknowledgementEnd} />
                </time>
              </td>
            </tr>
            <tr className="headerdetails__row">
              <PopoverRoot step="status">
                <th className="headerdetails__th">
                  <PopoverReference tag="span">
                    <News className="headerdetails__thicon" />
                  </PopoverReference>
                  <span className="hidden pe-6 sm:inline">Status</span>
                  <Popover currentStep="status" steps={steps} totalSteps={totalSteps} />
                </th>
              </PopoverRoot>
              <td className="headerdetails__td">
                <span className="rounded-full bg-stone-600 px-1.5 py-0.5 text-stone-300 uppercase">
                  {rem.status}
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </section>
      <section aria-label="Partnership details" className="contents">
        <dl className="s xs:grid-cols-[1fr_auto] grid justify-items-start ps-4 md:grid-cols-1 md:justify-items-end md:ps-0 md:pe-9">
          <div aria-labelledby="from" className="xs:col-[1] xs:row-[1]">
            <dt id="from" className="sr-only">
              From
            </dt>
            <dd className="flex flex-row-reverse gap-x-1.5 md:flex-row">
              <div className="xs:text-end grid justify-items-start gap-y-1 pt-1.5 md:justify-items-end">
                {rem.merchant.name}
                <div className="flex flex-row-reverse items-baseline gap-1 text-xs leading-none text-stone-400 md:flex-row">
                  {ID(rem.merchant.id)}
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
                  className="rounded-xl border border-stone-300 bg-white p-1"
                  src={`/assets/merchants/${rem.merchant.slug}/logo.png`}
                  alt="Merchant"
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
              Amount payable
            </dt>
            <dd className="xs:justify-items-end grid gap-0.5">
              <p className="block text-xl leading-none text-stone-700">{RM(rem.amount)}</p>
              <PopoverRoot step="total">
                <PopoverReference tag="p" className="text-end text-xs leading-none text-stone-500">
                  Due by <DateText date={rem.dueBy} />
                </PopoverReference>
                <Popover currentStep="total" steps={steps} totalSteps={totalSteps} />
              </PopoverRoot>
            </dd>
          </div>
        </dl>
      </section>
    </header>
  );
}
