export default function Status() {
  return (
    <>
      <h3 className="font-semibold">Payment/Delivery Status</h3>
      <ul>
        <li>
          <h4 className="font-bold">Scheduled</h4>
          <p>Payment instruction has been created</p>
        </li>
        <li>
          <h4 className="font-bold">Issued</h4>
          <p>The payment instruction has been sent to the Trustee</p>
        </li>
        <li>
          <h4 className="font-bold">Delivered</h4>
          <p>The trustees have released all donations to the charity</p>
        </li>
      </ul>
    </>
  );
}
