'use client';
import { AuthDialogStateContext, AuthFormContext, type AuthForm } from '@/components/auth/context';
import FollowTrigger from '@/components/donations/follow-trigger';
import { authClient } from '@/libraries/globals';
import { cn } from '@sglara/cn';
import { useParams } from 'next/navigation';
import { useContext, useEffect, useRef, useState, useTransition } from 'react';

export default function AuthDialog() {
  const [isPending, startTransition] = useTransition();
  const [dialogState, setDialogState] = useContext(AuthDialogStateContext) || [false, () => {}];
  const [step, setStep] = useState(0);
  const [phoneNumber, setPhoneNumber] = useState<string>('');
  const authDialogRef = useRef<HTMLDialogElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (dialogState) {
      authDialogRef.current?.showModal();
      formRef.current?.animate(
        [
          { transform: 'translateY(100%)', opacity: 0 },
          { transform: 'translateY(0)', opacity: 1 },
        ],
        {
          duration: 300,
          easing: 'ease-in-out',
        },
      );
    } else {
      const animation = formRef.current?.animate(
        [
          { transform: 'translateY(0)', opacity: 1 },
          { transform: 'translateY(100%)', opacity: 0 },
        ],
        {
          duration: 500,
          easing: 'ease-in-out',
        },
      );
      animation?.addEventListener('finish', () => {
        authDialogRef.current?.close();
        setPhoneNumber('');
        setStep(0);
      });
    }
  }, [dialogState]);
  return (
    <AuthFormContext.Provider
      value={{ step: [step, setStep], phoneNumber: [phoneNumber, setPhoneNumber] }}
    >
      <dialog
        ref={authDialogRef}
        className={cn(
          'group fixed inset-0 isolate h-full max-h-full w-full max-w-full grid-cols-1 grid-rows-1 transition backdrop:bg-transparent open:grid',
          dialogState ? 'bg-stone-700/50' : 'bg-transparent',
        )}
        onCancel={(event) => {
          event.preventDefault();
          setDialogState(false);
        }}
        id="auth-dialog"
      >
        <button
          className={cn(
            'grid items-end px-4 py-3 text-white transition-all transition-discrete focus:outline-none starting:opacity-0',
            dialogState
              ? 'opacity-100 focus-visible:outline-2 focus-visible:-outline-offset-8 focus-visible:outline-current focus-visible:outline-solid'
              : 'opacity-0',
          )}
          type="button"
          onClick={() => setDialogState(false)}
        >
          Close
        </button>
        <AuthForm ref={formRef} />
      </dialog>
    </AuthFormContext.Provider>
  );
}
function AuthForm({ ref }: { ref?: React.Ref<HTMLFormElement> }) {
  const { tag } = useParams();
  const [, setDialogState] = useContext(AuthDialogStateContext) || [false, () => {}];
  const {
    step: [step, setStep],
    phoneNumber: [phoneNumber, setPhoneNumber],
  } = useContext(AuthFormContext) || ({} as AuthForm);
  const [isPending, startTransition] = useTransition();
  const copies = [
    { title: 'Activate account' },
    { title: 'Enter one-time pin' },
    { title: 'Account activated' },
  ];
  function handleForm(formData: FormData) {
    // sanitise phoneNumber
    const rawPhoneNumber = formData.get('phone');
    if (typeof rawPhoneNumber !== 'string' || rawPhoneNumber === '') {
      setPhoneNumber('');
      setStep(0);
      return;
    }
    const phoneNumber = '+' + rawPhoneNumber.replace(/[^0-9]/g, '');
    switch (step) {
      case 0:
        startTransition(async () => {
          try {
            await authClient.phoneNumber.sendOtp({ phoneNumber });
          } catch (error) {
            console.error('Failed to send OTP:', error);
          } finally {
            setPhoneNumber(phoneNumber);
            setStep(1);
          }
        });
        break;
      case 1:
        // sanitise OTP code
        const code = formData.get('otp');
        if (typeof code !== 'string' || code.length !== 6) {
          setStep(0);
          break;
        }
        startTransition(async () => {
          try {
            await authClient.phoneNumber.verify({ phoneNumber, code });
          } catch (error) {
            console.error('Failed to verify OTP:', error);
          } finally {
            setStep(2);
          }
        });
      default:
        break;
    }
  }
  return (
    <form action={handleForm} className="grid gap-y-2 bg-stone-200 px-4" ref={ref}>
      <h3 className="-mx-4 border-b border-b-stone-300 px-4 py-3 text-xl font-medium">
        {copies[step].title}
      </h3>
      {step === 2 ? (
        // success
        <>
          {typeof tag === 'string' && tag.length > 0 && (
            <FollowTrigger
              transition={[isPending, startTransition]}
              onSuccess={() => setDialogState(false)}
              className="rounded border border-stone-300 p-4"
              tag={decodeURIComponent(tag)}
            />
          )}
          <button
            type="button"
            className={`mb-6 rounded bg-stone-500 p-4 text-stone-100`}
            onClick={() => setDialogState(false)}
            autoFocus
          >
            Dismiss
          </button>
        </>
      ) : (
        // request
        <>
          <label htmlFor="phone">WhatsApp Number</label>
          <div className="grid grid-flow-col grid-cols-1 gap-x-2">
            <input
              readOnly={step > 0}
              className="rounded border border-stone-300 px-4 py-3 text-stone-500"
              type="tel"
              name="phone"
              id="phone"
              defaultValue={phoneNumber}
            />
            {step === 1 && (
              <button
                className="rounded border border-stone-400 px-4 py-3 text-stone-600"
                type="button"
                onClick={() => setStep(step - 1)}
              >
                Change
              </button>
            )}
          </div>
          {step === 0 && (
            // validate phoneNumber
            <button
              type="submit"
              name="otp-request"
              className={`'rounded mt-2 mb-6 rounded bg-blue-600 p-4 text-blue-100`}
            >
              {isPending ? '...' : 'Request OTP'}
            </button>
          )}
          {step === 1 && (
            // validate OTP code
            <>
              <label htmlFor="otp-input">6-digit pin</label>
              <input
                className="rounded border border-stone-500 px-4 py-3"
                type="number"
                pattern="[0-9]*"
                inputMode="numeric"
                autoComplete="one-time-code"
                name="otp"
                id="otp-input"
                autoFocus
              />
              <button
                type="submit"
                name="otp-validate"
                className={`mt-2 mb-6 rounded bg-blue-600 p-4 text-blue-100`}
              >
                {isPending ? '...' : 'Create account'}
              </button>
            </>
          )}
        </>
      )}
    </form>
  );
}
