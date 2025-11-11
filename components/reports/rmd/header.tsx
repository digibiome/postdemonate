import Clock from '@/components/graphics/clock';
import QRCode from '@/components/graphics/qrCode';
import DateText from '@/components/reports/date-text';
import ReportNav from '@/components/reports/nav';
import { Popover, PopoverReference, PopoverRoot } from '@/components/reports/popover';
import ReportTable from '@/components/reports/table-header/base';
import ReportHeadingIcon from '@/components/reports/table-header/icon';
import ReportRow from '@/components/reports/table-header/row';
import ReportCell from '@/components/reports/table-header/td';
import ReportHeading from '@/components/reports/table-header/th';
import ReportTitle from '@/components/reports/table-header/title';
import ReportTag from '@/components/reports/tag';
import TimeText from '@/components/reports/time-text';
import { ID, RM } from '@/libraries/utilities';
import { RemReminder } from '@/services/remittance';
import Image from 'next/image';
import { JSX } from 'react/jsx-runtime';

export default function Header({
  rmd,
  title,
  steps,
  totalSteps,
}: {
  rmd: RemReminder;
  title: string;
  steps: { key: string; desc: JSX.Element }[];
  totalSteps: number;
}) {
  return (
    <header className="flex flex-col pt-6 md:flex-row">
      <section
        aria-label="Report details"
        className="grid grow grid-cols-1 grid-rows-[auto_1fr_auto]"
      >
        <ReportNav title={title} steps={steps} totalSteps={totalSteps} />
        <ReportTable>
          <ReportRow>
            <ReportHeading>
              <PopoverRoot step="id">
                <PopoverReference tag="span" className="inline-grid self-center">
                  <ReportHeadingIcon Icon={QRCode} />
                </PopoverReference>
                <ReportTitle>Report ID</ReportTitle>
                <Popover currentStep="id" steps={steps} totalSteps={totalSteps} />
              </PopoverRoot>
            </ReportHeading>
            <ReportCell>
              <ReportTag tag={rmd.tag} />
            </ReportCell>
          </ReportRow>
          <ReportRow>
            <ReportHeading>
              <PopoverRoot step="timestamp">
                <PopoverReference tag="span" className="inline-grid self-center">
                  <ReportHeadingIcon Icon={Clock} />
                </PopoverReference>
                <ReportTitle>Period</ReportTitle>
                <Popover currentStep="timestamp" steps={steps} totalSteps={totalSteps} />
              </PopoverRoot>
            </ReportHeading>
            <ReportCell>
              <time className="text-stone-400">
                <DateText date={rmd.createdAt} /> <TimeText date={rmd.createdAt} />
              </time>
            </ReportCell>
          </ReportRow>
        </ReportTable>
        <h1 className="xs:mb-6 mb-4 max-w-max space-y-2 px-4 sm:mb-10.25 md:ps-9 md:pe-0">
          <span className="block text-xs leading-none text-stone-400">{title}</span>
          <span className="xs:text-2xl block text-xl leading-none text-balance">Remittance</span>
        </h1>
      </section>
      <section aria-label="Partnership details" className="contents">
        <dl className="xs:grid-cols-[1fr_auto] grid justify-items-start ps-4 md:grid-cols-1 md:justify-items-end md:ps-0 md:pe-9">
          <div aria-labelledby="from" className="xs:col-[1] xs:row-[1]">
            <dt id="from" className="sr-only">
              From
            </dt>
            <dd className="flex flex-row-reverse gap-x-1.5 md:flex-row">
              <div className="xs:text-end grid justify-items-start gap-y-1 pt-1.5 md:justify-items-end">
                {rmd.remittance.merchant.name}
                <div className="flex flex-row-reverse items-baseline gap-1 text-xs leading-none text-stone-400 md:flex-row">
                  {ID(rmd.remittance.merchant.id)}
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
                  src={`/assets/merchants/${rmd.remittance.merchant.slug}/logo.png`}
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
              Expected amount
            </dt>
            <dd className="xs:justify-items-end grid gap-0.5">
              <PopoverRoot step="total">
                <PopoverReference tag="p" className="block text-xl leading-none text-stone-700">
                  {RM(rmd.remittance.amount)}
                </PopoverReference>
                <Popover currentStep="total" steps={steps} totalSteps={totalSteps} />
              </PopoverRoot>
              <p className="block text-end text-xs leading-none">
                Remittance Advice total: {RM(rmd.remittance.amount)}
              </p>
            </dd>
          </div>
        </dl>
      </section>
    </header>
  );
}
