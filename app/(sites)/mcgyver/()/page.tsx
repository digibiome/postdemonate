'use client';
import DonationForm from '@/components/donation/create/form';
import { sites } from '@/components/demo/sites';
import { ActionResult } from '@/domain/types';
import { DonateResponse, handleDonate } from '@/services/collection/donation';
import { useActionState, useRef } from 'react';

export default function Site() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const site = sites[0];
  const [status, formAction, isPending] = useActionState<
    ActionResult<DonateResponse> | undefined,
    FormData
  >(handleDonate, undefined);
  return (
    <main className="">
      <header>
        <h2>McGyver</h2>
        <h1>Order list</h1>
        <p>RM</p>
      </header>
      <ul>
        <li>
          <p>
            <b>McBurgher Set</b>
            16.90
          </p>
          <ul>
            <li>McBurgher Deluxe</li>
            <li>McGee Fries</li>
            <li>Cola Xero</li>
          </ul>
        </li>
        <li>
          <p>
            <b>Mint McWhurries</b>
            4.60
          </p>
          <p>Mint ⸱ Medium</p>
        </li>
      </ul>
      <p>
        SST (8%) 1.92 <b>Total 25.92</b>
      </p>
      <button type="button" onClick={() => dialogRef.current?.show()}>
        Checkout
      </button>
      <dialog ref={dialogRef} open>
        <button type="button" onClick={() => dialogRef.current?.close()}>
          Close
        </button>
        <aside>
          <p>
            At the checkout stage, they’re invited to donate. Try it now. Choose the amount you want
            to donate
          </p>
        </aside>
        <section aria-labelledby="donate-title">
          <h2 id="donate-title">Help babies on the lifeline</h2>
          <p>We're raising $2.5 million to fund life support devices for the tiniest heroes.</p>
          <DonationForm
            action={formAction}
            partnershipId={site.partnershipId}
            pointId={site.pointId}
            isPending={isPending}
            status={status}
          >
            <fieldset>
              <legend className="sr-only">Round up donation</legend>
              <button disabled={isPending} name="amount" type="submit" value="8">
                {isPending ? '...' : 'Round up RM0.08'}
              </button>
            </fieldset>
            <fieldset>
              <legend className="sr-only">Fixed donation</legend>
              <button disabled={isPending} name="amount" type="submit" value="100">
                {isPending ? '...' : 'RM1'}
              </button>
              <button disabled={isPending} name="amount" type="submit" value="500">
                {isPending ? '...' : 'RM5'}
              </button>
            </fieldset>
          </DonationForm>
        </section>
      </dialog>
    </main>
  );
}
