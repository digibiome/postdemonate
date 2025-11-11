export default function Status() {
  return (
    <>
      <h3 className="font-semibold">Report Status</h3>
      <ul>
        <li>
          <h4 className="font-bold">Issued</h4>
          <p>
            Remittance Advice has been closed off, and has now been sent to the fundraising partner,
            and remittance is expected on the due date
          </p>
        </li>
        <li>
          <h4 className="font-bold">Notified</h4>
          <p>The fundraising partner has been notified about the expected remittance</p>
        </li>
        <li>
          <h4 className="font-bold">Delayed</h4>
          <p>The remittance is late</p>
        </li>
        <li>
          <h4 className="font-bold">Received</h4>
          <p>The remittance has been received, in full into the clearing account.</p>
        </li>
        <li>
          <h4 className="font-bold">Announced</h4>
          <p>
            All trackers following this donation have been informed about the remittance from the
            fundraising partner to the trustees
          </p>
        </li>
      </ul>
    </>
  );
}
