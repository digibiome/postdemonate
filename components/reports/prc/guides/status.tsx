export default function Status() {
  return (
    <>
      <h3 className="font-semibold">Report Status</h3>
      <ul>
        <li>
          <h4 className="font-bold">Issued</h4>
          <p>
            A remittance advice is issued summing up the donations acknowledged within a time period
            by a fundraising partner
          </p>
        </li>
        <li>
          <h4 className="font-bold">Notified</h4>
          <p>The fundraising partner has been notified about the expected remittance</p>
        </li>
        <li>
          <h4 className="font-bold">Delayed</h4>
          <p>
            The fundraising partner is delayed from remitting the total donation amount to the
            Trustee
          </p>
        </li>
        <li>
          <h4 className="font-bold">Received</h4>
          <p>
            DonAid has verified the total donation amount received by the trustees from the
            fundraising partner
          </p>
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
