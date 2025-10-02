'use client';
import { CurrentSiteContext, SitePanelActiveStateContext } from '@/components/sites/context';
import { useContext, useEffect, useState } from 'react';
import { partners } from '@/components/sites/partners';
import Image from 'next/image';
import Step from '@/components/sites/step';

export default function PreviewPane({ className }: { className?: string }) {
  const [currentSite] = useContext(CurrentSiteContext) || [0, () => {}];
  const [sitePanelActiveState, setSitePanelActiveState] = useContext(
    SitePanelActiveStateContext,
  ) || [false, () => {}];
  const [step, setStep] = useState(0);
  useEffect(() => {
    setStep(0);
  }, [currentSite]);
  return (
    <article
      className={`${className} relative isolate grid h-0 min-h-full grid-rows-1 justify-items-center overflow-hidden p-8 text-stone-100`}
      onPointerLeave={() => {
        setSitePanelActiveState(false);
        setStep(0);
      }}
    >
      <Image
        className="absolute inset-0 -z-10 h-full w-full rounded object-cover brightness-50"
        src={`/assets/donaid/${partners[currentSite].hash}-start.jpg`}
        width={720}
        height={1024}
        alt=""
      />
      {sitePanelActiveState ? (
        <Step site={currentSite} step={[step, setStep]} />
      ) : (
        <article className="grid grid-cols-1 content-between">
          <h4 className="carouseling__list order-last text-[7rem] font-medium tracking-tighter whitespace-nowrap uppercase opacity-50">
            <span className="carouseling__item">{partners[currentSite].type}</span>
            <span aria-hidden="true" className="carouseling__item">
              {partners[currentSite].type}
            </span>
            <span aria-hidden="true" className="carouseling__item">
              {partners[currentSite].type}
            </span>
          </h4>
          <p className="text-xl">{partners[currentSite].text}</p>
        </article>
      )}
    </article>
  );
}
