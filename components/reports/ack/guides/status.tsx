export default function Status() {
  return (
    <>
      <h3 className="font-semibold">Report Status</h3>
      <p>
        When the status is OPEN, data is still being added to this report. The status POSTED means
        the report has been closed off, and the data has been posted (added) to a REMittance Advice.
        The ID of the REM is shown. Clicking on the REM id calls up that REM Advice report
      </p>
      {/* <ul>
        <li>
          <h4 className="font-bold">Open</h4>
          <p>
            The report is still open to log incoming donations. It will close at the end of the
            specified time period
          </p>
        </li>
        <li>
          <h4 className="font-bold">Closed</h4>
          <p>
            When the report is closed from logging incoming donations, it will later be compiled
            with other acknowledgement reports in a remittance advice
          </p>
        </li>
        <li>
          <h4 className="font-bold">Issued</h4>
          <p>
            The report has been compiled in a remittance advice linked next to the report status for
            the fundraising partner to send the total donation amount to the trustees
          </p>
        </li>
        <li>
          <h4 className="font-bold">Remitted</h4>
          <p>
            The trustees have received the total donation amount. Refer the remittance advice for
            further audit trail
          </p>
        </li>
      </ul> */}
    </>
  );
}
