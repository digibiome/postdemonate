'use client';
import AuthContext from '@/components/auth/context';
import { AuthFormDetails, setStep, Step } from '@/components/auth/form-processing';
import CTA from '@/components/donations/cta';
import FollowProvider from '@/components/tracking/provider';
import { useParams } from 'next/navigation';
import { useActionState, useContext, useRef, useState } from 'react';

export default function AuthDialog() {
  const [details, handleForm, isPending] = useActionState(setStep, { step: Step.Phone });
  const dialogRef = useContext(AuthContext);
  return (
    <dialog ref={dialogRef} className="group" id="auth-dialog">
      <section className="dialog__bg">
        <form action={handleForm} className="dialog__bgclose">
          <input type="hidden" name="cancel" value="true" />
          <button
            className="dialog__btnclose"
            type="submit"
            onClick={() => dialogRef?.current?.close()}
          >
            {details.step === Step.Success ? 'Close' : 'Cancel'}
          </button>
        </form>
        {details.step === Step.Phone && (
          <PhoneForm isPending={isPending} details={details} action={handleForm} />
        )}
        {details.step === Step.Otp && (
          <OtpForm isPending={isPending} details={details} action={handleForm} />
        )}
        {details.step === Step.Success && <SuccessForm isPending={isPending} action={handleForm} />}
      </section>
    </dialog>
  );
}

// internal components
function PhoneForm({
  isPending,
  details,
  action,
}: {
  isPending: boolean;
  details: AuthFormDetails;
  action: (formData: FormData) => void;
}) {
  return (
    <form className="dialog__fg" action={action}>
      <h3 className="dialog__title">Account</h3>
      <label className="mx-4" htmlFor="phone-input">
        WhatsApp Number
      </label>
      <input
        className="mx-4 rounded border border-stone-500 px-4 py-3.5 leading-none"
        type="tel"
        name="phone"
        id="phone-input"
        defaultValue={details.phone || ''}
      />
      <button
        type="submit"
        name="otp-request"
        className={`'rounded-xl mx-4 mt-1 mb-8 rounded bg-blue-600 p-4 text-blue-100 sm:mb-3`}
      >
        {isPending ? 'Loading' : 'Request OTP'}
      </button>
    </form>
  );
}
function OtpForm({
  details,
  isPending,
  action,
}: {
  details: AuthFormDetails;
  isPending: boolean;
  action: (formData: FormData) => void;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [change, setChange] = useState('false');
  return (
    <form ref={formRef} className="dialog__fg" action={action}>
      <h3 className="dialog__title">Enter one-time pin</h3>
      <fieldset className="mx-3 flex gap-2">
        <label htmlFor="phone-mirror" className="sr-only">
          WhatsApp Number
        </label>
        <input
          readOnly
          className="grow rounded border border-stone-300 px-4 py-3 text-stone-500"
          type="tel"
          name="phone"
          id="phone-mirror"
          value={details.phone || ''}
        />
        <input type="hidden" name="change" value={change} />
        <button
          className="rounded border border-stone-400 px-4 py-3 text-stone-600"
          type="button"
          onClick={() => {
            setChange('true');
            return formRef.current?.requestSubmit();
          }}
        >
          Change
        </button>
      </fieldset>
      <label className="mx-3" htmlFor="otp-input">
        6-digit pin
      </label>
      <input
        className="mx-3 rounded border border-stone-500 px-4 py-3"
        type="number"
        pattern="[0-9]*"
        inputMode="numeric"
        autoComplete="one-time-code"
        name="otp"
        id="otp-input"
      />
      <button
        type="submit"
        name="otp-validate"
        className={`'rounded-xl mx-3 mt-1 mb-5 rounded bg-blue-600 p-4 text-blue-100 sm:mb-3`}
      >
        {isPending ? 'Loading' : 'Create account'}
      </button>
    </form>
  );
}
function SuccessForm({
  isPending,
  action,
}: {
  isPending: boolean;
  action: (formData: FormData) => void;
}) {
  const { tag } = useParams();
  const dialogRef = useContext(AuthContext);
  return (
    <form className="dialog__fg" action={action}>
      <h3 className="dialog__title">Account created</h3>
      <input type="hidden" name="success" value="true" />
      {typeof tag === 'string' && tag.length > 0 && (
        <FollowProvider>
          <CTA tag={decodeURIComponent(tag)} className="mx-4" />
        </FollowProvider>
      )}
      <button
        type="submit"
        name="success"
        className={`'rounded-xl mx-4 mb-5 rounded-sm border border-stone-300 p-4 sm:mb-3`}
        onClick={() => dialogRef?.current?.close()}
      >
        {isPending ? 'Loading' : 'Dismiss'}
      </button>
    </form>
  );
}
