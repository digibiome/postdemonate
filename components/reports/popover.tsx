'use client';
import { WorkSansType } from '@/libraries/fonts';
import {
  arrow,
  autoPlacement,
  FloatingArrow,
  FloatingContext,
  limitShift,
  offset,
  ReferenceType,
  shift,
  size,
  useFloating,
} from '@floating-ui/react';
import clsx from 'clsx';
import {
  createContext,
  createElement,
  CSSProperties,
  HTMLAttributes,
  JSX,
  ReactNode,
  RefObject,
  SVGAttributes,
  useContext,
  useRef,
} from 'react';
import { PopoverContext } from './context';

const RefContext = createContext(
  null as {
    step: string;
    setReference: (node: ReferenceType | null) => void;
    setFloating: (node: HTMLElement | null) => void;
    floatingStyles: CSSProperties;
    arrowRef: RefObject<SVGSVGElement | null>;
    floatingContext: FloatingContext;
  } | null,
);
export function PopoverRoot({ children, step }: { children: React.ReactNode; step: string }) {
  const [current] = useContext(PopoverContext) || [];
  const arrowRef = useRef<SVGSVGElement | null>(null);
  const {
    refs,
    floatingStyles,
    context: floatingContext,
  } = useFloating({
    placement: 'bottom-start',
    open: current === step,
    // whileElementsMounted: autoUpdate,
    // strategy: 'fixed',
    middleware: [
      shift({
        crossAxis: true,
        limiter: limitShift(),
      }),
      autoPlacement({
        // elementContext: 'reference',
        // altBoundary: true,
      }),
      arrow({
        element: arrowRef,
      }),
      offset({ mainAxis: 7 }),
      size({
        apply({ availableWidth, elements }) {
          //   elements.floating.style.maxWidth = `${Math.min(Math.max(0, availableWidth), 300)}px`;
        },
      }),
    ],
  });
  return (
    <RefContext.Provider
      value={{
        step,
        setReference: refs.setReference,
        setFloating: refs.setFloating,
        floatingStyles,
        arrowRef,
        floatingContext,
      }}
    >
      {children}
    </RefContext.Provider>
  );
}
export function PopoverReference({
  children,
  tag: TagName = 'div',
  ...props
}: {
  children: ReactNode;
  tag?: keyof JSX.IntrinsicElements;
} & HTMLAttributes<HTMLElement> &
  SVGAttributes<SVGElement>) {
  const refs = useContext(RefContext);
  return createElement(TagName, { ref: refs?.setReference, ...props }, children);
}
export function Popover({
  tag: TagName = 'div',
  className,
  currentStep,
  steps,
  totalSteps,
}: {
  tag?: keyof JSX.IntrinsicElements;
  className?: string;
  currentStep: string;
  steps: { key: string; desc: JSX.Element }[];
  totalSteps: number;
}) {
  const refs = useContext(RefContext);
  const context = useContext(PopoverContext);
  return (
    refs &&
    context?.[0] === refs.step &&
    createElement(
      TagName,
      {
        className: clsx(
          WorkSansType.className,
          'bg-stone-700 px-5 pt-4 pb-3 whitespace-normal max-w-[min(100%,60ch)] grid grid-cols-1 gap-y-1.5 text-sm leading-[1.3] text-stone-300 shadow-2xl z-50 text-start',
          className,
        ),
        ref: refs?.setFloating,
        style: refs?.floatingStyles,
      },
      <>
        <FloatingArrow
          ref={refs?.arrowRef}
          context={refs?.floatingContext}
          tipRadius={2}
          width={12}
          height={8}
          className="fill-stone-700"
        />
        {steps.find((step) => step.key === currentStep)?.desc}
        <PopoverMenu currentStep={currentStep} steps={steps} totalSteps={totalSteps} />
      </>,
    )
  );
}
function PopoverMenu({
  currentStep,
  steps,
  totalSteps,
  className,
}: {
  currentStep: string;
  steps: { key: string; desc: JSX.Element }[];
  totalSteps: number;
  className?: string;
} & HTMLAttributes<HTMLMenuElement>) {
  function nextStep() {
    if (currentStep === 'report') return { key: steps[0].key, label: 'Start tour' };
    if (currentStep === steps[totalSteps - 1]?.key) return { key: 'start', label: 'Complete' };
    return {
      key: steps[steps.findIndex((step) => step.key === currentStep) + 1].key,
      label: `${steps.findIndex((step) => step.key === currentStep) + 1}/${totalSteps} · Next`,
    };
  }
  return (
    <menu
      className={clsx(
        '-mx-5 mt-3 flex flex-row justify-between border-t border-t-stone-500 px-2.25 pt-3 text-sm',
        className,
      )}
    >
      <PopoverMenuList step="start">
        {currentStep === 'report' ? 'Skip' : 'Dismiss'}
      </PopoverMenuList>
      <PopoverMenuList step={nextStep().key} primary>
        {nextStep().label}
      </PopoverMenuList>
    </menu>
  );
}
function PopoverMenuList({
  step,
  children,
  className,
  primary = false,
  buttonStyle,
  ...props
}: {
  step: string;
  children: ReactNode;
  className?: string;
  primary?: boolean;
  buttonStyle?: string;
} & HTMLAttributes<HTMLLIElement>) {
  const [, setCurrent] = useContext(PopoverContext) || [];
  return (
    <li className={className} {...props}>
      <button
        className={clsx(
          'rounded-xl px-3 py-1 text-center',
          primary && 'border border-current/50',
          buttonStyle,
        )}
        type="button"
        onClick={() => setCurrent && setCurrent(step)}
      >
        {children}
      </button>
    </li>
  );
}
