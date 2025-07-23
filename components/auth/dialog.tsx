'use client';
import { ChangeEvent, Dispatch, useContext, useState } from 'react';
import { authClient } from '@/libraries/globals';
import clsx from 'clsx';
import { AuthContext } from '../shared/context';

export default function AuthDialog() {
  // values
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');

  // sanitise phone
  function sanitise(event: ChangeEvent<HTMLInputElement>) {
    return setPhone('+' + event.target.value.replace(/[^0-9]/g, ''));
  }

  // states
  const [step, setStep] = useState('phone');
  const dialogRef = useContext(AuthContext);

  const [loading, setLoading] = useState(false);

  async function handlePhone() {
    if (phone.length > 0) {
      console.log(phone);
      try {
        setLoading(true);
        await authClient.phoneNumber.sendOtp({
          phoneNumber: phone,
        });
      } catch (error) {
        console.log(error);
      } finally {
        setLoading(false);
        setStep('otp');
      }
    }
  }
  async function handleOtp() {
    if (otp.length === 6) {
      console.log(phone, otp);
      try {
        setLoading(true);
        await authClient.phoneNumber.verify({
          phoneNumber: phone,
          code: otp,
        });
      } catch (error) {
        console.log(error);
      } finally {
        setLoading(false);
        dialogRef?.current?.close();
      }
    }
  }
  const submitStyle = clsx('rounded-xl bg-blue-600 p-4 text-blue-100');
  return (
    <dialog ref={dialogRef} className="group" id="auth-dialog">
      <section className="dialog__bg">
        <button className="dialog__bgclose" onClick={() => dialogRef?.current?.close()}>
          Close
        </button>
        {step === 'phone' && (
          <form className="dialog__fg" action={handlePhone}>
            <h3 className="dialog__title">Account</h3>
            <label className="mx-3" htmlFor="phone-input">
              WhatsApp Number
            </label>
            <input
              className="mx-3 rounded-xl border border-stone-500 p-4"
              type="tel"
              name="phone"
              id="phone-input"
              onChange={sanitise}
              value={phone}
            />
            <button name="otp-request" className={`mx-3 mb-5 sm:mb-3 ${submitStyle}`}>
              {loading ? 'Loading' : 'Request OTP'}
            </button>
          </form>
        )}
        {step === 'otp' && (
          <form className="dialog__fg" action={handleOtp}>
            <h3 className="dialog__title">Enter one-time pin</h3>
            <fieldset className="mx-3 flex gap-2">
              <label htmlFor="phone-mirror" className="sr-only">
                WhatsApp Number
              </label>
              <input
                readOnly
                className="grow rounded-xl border border-stone-300 px-4 py-3 text-stone-500"
                type="tel"
                name="phone"
                id="phone-mirror"
                value={phone}
                onChange={sanitise}
              />
              <button
                className="rounded-xl border border-stone-400 px-4 py-3 text-stone-600"
                type="button"
                onClick={() => setStep('phone')}
              >
                Change
              </button>
            </fieldset>
            <label className="mx-3" htmlFor="otp-input">
              6-digit pin
            </label>
            <input
              className="mx-3 rounded-xl border border-stone-500 px-4 py-3"
              type="number"
              pattern="[0-9]*"
              inputMode="numeric"
              autoComplete="one-time-code"
              name="otp"
              id="otp-input"
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
            />
            <button name="otp-validate" className={`mx-3 mb-5 sm:mb-3 ${submitStyle}`}>
              {loading ? 'Loading' : 'Create account'}
            </button>
          </form>
        )}
      </section>
    </dialog>
  );
}
export function AuthDialogTrigger({
  state = true,
  setState,
  className,
  children,
}: {
  state?: boolean;
  setState?: Dispatch<React.SetStateAction<boolean>>;
  className?: string;
  children: React.ReactNode;
}) {
  const dialogRef = useContext(AuthContext);
  return (
    <button
      type="button"
      className={className}
      onClick={() => {
        setState?.(state);
        dialogRef?.current?.showModal();
      }}
    >
      {children}
    </button>
  );
}
