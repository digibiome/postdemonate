'use client';
import { useContext, useRef, useState } from 'react';
import { authClient } from '@/libraries/globals';
import { AuthContext } from './context';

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
  return (
    <dialog ref={dialogRef} className="backdrop:bg-stone-700/75" id="auth-dialog">
      <section className="fixed inset-0 isolate grid grid-rows-1">
        <button
          className="grid items-end px-4 py-2 text-end text-sm text-stone-50"
          onClick={() => dialogRef.current?.close()}
        >
          <span className="absolute inset-0 -z-10"></span>
          Close
        </button>
        {step === 'phone' && (
          <form className="grid gap-2 bg-stone-200 px-4 pt-4 pb-6" action={handlePhone}>
            <h3 className="text-2xl font-semibold">Let's get started</h3>
            <label htmlFor="phone-input">WhatsApp Number</label>
            <input
              className="rounded border border-stone-500 px-4 py-3"
              type="tel"
              name="phone"
              id="phone-input"
              onChange={(e) => setPhone(e.target.value)}
              value={phone}
            />
            <button name="otp-request" className="rounded bg-blue-600 px-4 py-3 text-blue-100">
              <span>Request OTP</span>
            </button>
          </form>
        )}
        {step === 'otp' && (
          <form className="grid gap-2 bg-stone-200 px-4 pt-4 pb-6" action={handleOtp}>
            <h3 className="text-2xl font-semibold">Enter one-time pin</h3>
            <fieldset className="flex gap-2">
              <label htmlFor="phone-mirror" className="sr-only">
                WhatsApp Number
              </label>
              <input
                readOnly
                className="grow rounded border border-stone-300 px-4 py-3 text-stone-500"
                type="tel"
                name="phone"
                id="phone-mirror"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
              <button
                className="rounded border border-stone-400 px-4 py-3 text-stone-600"
                type="button"
                onClick={() => setStep('phone')}
              >
                Change
              </button>
            </fieldset>
            <label htmlFor="otp-input">6-digit pin</label>
            <input
              className="rounded border border-stone-500 px-4 py-3"
              type="number"
              pattern="[0-9]*"
              inputMode="numeric"
              autoComplete="one-time-code"
              name="otp"
              id="otp-input"
            />
            <button name="otp-validate" className="rounded bg-blue-600 px-4 py-3 text-blue-100">
              <span>Create account</span>
            </button>
          </form>
        )}
      </section>
    </dialog>
  );
}
