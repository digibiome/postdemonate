import DemoLink from '@/components/header/demo-link';
import { Popover, PopoverReference, PopoverRoot } from '@/components/reports/popover-stub';
import { JSX } from 'react';

export default function ReportNav({
  title,
  steps,
  totalSteps,
}: {
  title: string;
  steps: { key: string; desc: JSX.Element }[];
  totalSteps: number;
}) {
  return (
    <nav className="xs:items-baseline flex w-full items-center px-4">
      <DemoLink className="shrink-0" />
      <PopoverRoot step="report">
        <PopoverReference
          tag="p"
          className="xs:text-base ms-4 border-s border-s-stone-400 ps-4 text-sm leading-none"
        >
          {title} <span className="text-xs">v0</span>
        </PopoverReference>
        <Popover currentStep="report" steps={steps} totalSteps={totalSteps} />
      </PopoverRoot>
    </nav>
  );
}
