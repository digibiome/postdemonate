'use client';
import Verdant from '@/components/sites/demos/verdant';
import McGyver from '@/components/sites/demos/mcgyver';
import Melodies from '@/components/sites/demos/melodies';
import AirMalaysia from '@/components/sites/demos/airmalaysia';
import FunRun from '@/components/sites/demos/funrun';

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
      return <Verdant formAction={formAction} />;
    case 2:
      return <Melodies formAction={formAction} />;
    case 3:
      return <AirMalaysia formAction={formAction} />;
    case 4:
      return <FunRun formAction={formAction} />;
    default:
      return <>Site not found</>;
  }
}
