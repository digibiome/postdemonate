'use client';
import { useContext } from 'react';
import { CurrentSiteContext, SitePanelActiveStateContext } from '@/components/sites/context';
import { partners } from '@/components/sites/partners';
import clsx from 'clsx';

export default function PreviewList({ className }: { className?: string }) {
  const [currentSite, setCurrentSite] = useContext(CurrentSiteContext) || [0, () => {}];
  const [sitePanelActive, setSitePanelActive] = useContext(SitePanelActiveStateContext) || [
    false,
    () => {},
  ];
  return (
    <menu className={`${className}`}>
      {partners.map((partner, index) => (
        <li
          className={clsx(
            'group flex items-center gap-x-2 border-b border-b-gray-300 px-4 py-3 hover:bg-stone-100 hover:text-current',
            currentSite === index && sitePanelActive && 'bg-blue-500 text-blue-100',
          )}
          key={partner.hash}
          onClick={() => {
            setCurrentSite(index);
            setSitePanelActive(!sitePanelActive);
          }}
          onPointerEnter={() => !sitePanelActive && setCurrentSite(index)}
        >
          <span className="inline-flex gap-x-2">
            {partner.icon}
            {partner.name}
          </span>
          <span className="rounded border border-current/25 px-1.25 py-0.75 text-xs leading-none text-current/75">
            {partner.type}
          </span>
          <button
            className={clsx(
              'invisible ms-auto rounded border px-3 py-1.25 group-hover:visible',
              sitePanelActive
                ? 'border-current/50'
                : 'botder-transparent bg-blue-600 text-blue-100 hover:bg-blue-500',
            )}
            type="button"
          >
            {sitePanelActive ? (currentSite === index ? 'Reset' : 'Switch') : 'Try demo'}
          </button>
        </li>
      ))}
    </menu>
  );
}
