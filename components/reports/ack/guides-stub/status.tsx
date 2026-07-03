export default function Status() {
  return (
    <>
      <h3 className="font-semibold">Report Status</h3>
      <p>
        When the status is OPEN, data is still being added to this report. The status POSTED means
        the report has been closed off, and the data has been posted (added) to a REMittance Advice.
        The ID of the REM is shown. Clicking on the REM id calls up that REM Advice report
      </p>
    </>
  );
}
