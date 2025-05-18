'use client';
import { useContext, useRef, useState } from 'react';
import { authClient } from '@/libraries/globals';
import { AuthContext } from './context';
import clsx from 'clsx';

export default function AuthDialog() {
  const { data: sessionData } = authClient.useSession();
  const [phone, setPhone] = useState('');
  const [step, setStep] = useState('phone');
  const dialogRef = useRef<HTMLDialogElement>(null);
  const { setAuthData } = useContext(AuthContext);

  async function handlePhone() {
    const validatedPhone = String(phone);
    if (validatedPhone.length > 0) {
      try {
        console.log(validatedPhone);
        await authClient.phoneNumber.sendOtp({
          phoneNumber: String(validatedPhone),
        });
      } catch (error) {
        console.log(error);
      } finally {
        setStep('otp');
      }
    }
  }
  async function handleOtp(formData: FormData) {
    const rawPhone = formData.get('phone') || '';
    const validatedPhone = String(rawPhone);
    const rawOtp = formData.get('otp') || '';
    const validatedOtp = String(rawOtp);
    if (validatedOtp.length === 6) {
      console.log(validatedPhone, validatedOtp);
      try {
        await authClient.phoneNumber.verify({
          phoneNumber: validatedPhone,
          code: validatedOtp,
        });
      } catch (error) {
        console.log(error);
      } finally {
        setAuthData(sessionData);
        dialogRef.current?.close();
      }
    }
  }
  const submitStyle = clsx('rounded-xl bg-blue-600 p-4 text-blue-100');
  return (
    <dialog ref={dialogRef} className="group" id="auth-dialog">
      <section className="dialog__bg">
        <button className="dialog__bgclose" onClick={() => dialogRef.current?.close()}>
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
              onChange={(e) => setPhone(e.target.value)}
              value={phone}
            />
            <button name="otp-request" className={`mx-3 mb-5 sm:mb-3 ${submitStyle}`}>
              Request OTP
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
                onChange={(e) => setPhone(e.target.value)}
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
            />
            <button name="otp-validate" className={`mx-3 mb-5 sm:mb-3 ${submitStyle}`}>
              <span>Create account</span>
            </button>
          </form>
        )}
      </section>
    </dialog>
  );
}
