'use client';
import Besco from '@/components/sites/demos/besco';
import McGyver from '@/components/sites/demos/mcgyver';
import Melodies from '@/components/sites/demos/melodies';
import Moonbucks from '@/components/sites/demos/moonbucks';
import RunRise from '@/components/sites/demos/runrise';

export default function Demo({
  site,
  formAction,
}: {
  site: number;
  formAction: (payload: FormData) => void;
}) {
  switch (site) {
    case 0:
      return <McGyver formAction={formAction} />;
    case 1:
      return <Besco formAction={formAction} />;
    case 2:
      return <Melodies formAction={formAction} />;
    case 3:
      return <Moonbucks formAction={formAction} />;
    case 4:
      return <RunRise formAction={formAction} />;
    default:
      return <>Site not found</>;
  }
}
