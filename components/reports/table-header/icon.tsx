import { type ComponentType } from 'react';

export default function ReportHeadingIcon({
  Icon,
}: {
  Icon: ComponentType<{ className?: string; strokeWidth?: number }>;
}) {
  return <Icon className="box-content inline-block size-3 align-top" />;
}
