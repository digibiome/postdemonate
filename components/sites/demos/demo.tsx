'use client';
import Verdant from '@/components/sites/demos/verdant';
import McGyver from '@/components/sites/demos/mcgyver';
import Melodies from '@/components/sites/demos/melodies';
import AirMalaysia from '@/components/sites/demos/airmalaysia';
import FunRun from '@/components/sites/demos/funrun';

export default function Demo({
  site,
  formAction,
  isPending,
}: {
  site: number;
  formAction: (payload: FormData) => void;
  isPending: boolean;
}) {
  switch (site) {
    case 0:
      return <McGyver formAction={formAction} isPending={isPending} />;
    case 1:
      return <Verdant formAction={formAction} isPending={isPending} />;
    case 2:
      return <Melodies formAction={formAction} isPending={isPending} />;
    case 3:
      return <AirMalaysia formAction={formAction} isPending={isPending} />;
    case 4:
      return <FunRun formAction={formAction} isPending={isPending} />;
    default:
      return <>Site not found</>;
  }
}
