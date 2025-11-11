import Clock from '@/components/graphics/clock';
import News from '@/components/graphics/news';
import QRCode from '@/components/graphics/qrCode';
import DateText from '@/components/reports/date-text';
import ReportNav from '@/components/reports/nav';
import { Popover, PopoverReference, PopoverRoot } from '@/components/reports/popover';
import ReportTable from '@/components/reports/table-header/base';
import ReportHeadingIcon from '@/components/reports/table-header/icon';
import ReportRow from '@/components/reports/table-header/row';
import StatusLink from '@/components/reports/table-header/status-link';
import ReportCell from '@/components/reports/table-header/td';
import ReportHeading from '@/components/reports/table-header/th';
import ReportTitle from '@/components/reports/table-header/title';
import ReportTag from '@/components/reports/tag';
import TimeText from '@/components/reports/time-text';
import { ID, RM } from '@/libraries/utilities';
import { RemReport } from '@/services/remittance';
import Image from 'next/image';
import { JSX } from 'react';

export default function Header({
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
              <ReportTag tag={rem.tag} />
            </ReportCell>
          </ReportRow>
          <ReportRow>
            <ReportHeading>
              <PopoverRoot step="period">
                <PopoverReference tag="span" className="inline-grid self-center">
                  <ReportHeadingIcon Icon={Clock} />
                </PopoverReference>
                <ReportTitle>Period</ReportTitle>
                <Popover currentStep="period" steps={steps} totalSteps={totalSteps} />
              </PopoverRoot>
            </ReportHeading>
            <ReportCell>
              <time className="text-stone-400">
                <DateText date={rem.acknowledgementStart} />{' '}
                <TimeText date={rem.acknowledgementStart} />
                {' - '}
                <DateText date={rem.acknowledgementEnd} />{' '}
                <TimeText date={rem.acknowledgementEnd} />
              </time>
            </ReportCell>
          </ReportRow>
          <ReportRow>
            <ReportHeading>
              <PopoverRoot step="status">
                <PopoverReference tag="span" className="inline-grid self-center">
                  <ReportHeadingIcon Icon={News} />
                </PopoverReference>
                <ReportTitle>Status</ReportTitle>
                <Popover currentStep="status" steps={steps} totalSteps={totalSteps} />
              </PopoverRoot>
            </ReportHeading>
            <ReportCell>
              <StatusLink status={rem.status} />
            </ReportCell>
          </ReportRow>
        </ReportTable>
      </section>
      <section aria-label="Partnership details" className="contents">
        <dl className="xs:grid-cols-[1fr_auto] grid justify-items-start ps-4 md:grid-cols-1 md:justify-items-end md:ps-0 md:pe-9">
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
                  className="rounded-xl border border-stone-300 bg-white"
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
            className="xs:col-[2] xs:row-[1/2] xs:justify-self-end xs:content-end xs:justify-items-end xs:pb-4 row-[3] grid gap-2 pe-4 pb-4 md:col-auto md:row-auto md:me-4 md:content-center md:border-e md:border-e-stone-300 md:pe-5.5"
          >
            <dt id="progress" className="text-xs leading-none text-stone-400">
              Amount payable
            </dt>
            <dd className="xs:justify-items-end grid gap-0.5">
              <p className="block text-xl leading-none text-stone-700">{RM(rem.amount)}</p>
              <PopoverRoot step="total">
                <PopoverReference tag="p" className="block text-xs leading-none">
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
