import {
  handleCreateJob,
  handleGroundDonate,
  handleRunJob,
  handleRunStage,
  handleSwitchJobs,
} from '@/actions/ground/operate';
import GroundForm from '@/components/ground/form';
import GroundSignIn from '@/components/ground/sign-in';
import SignOut from '@/components/profile/sign-out';
import { withCurrency } from '@/libraries/money';
import { getDateTimeLocale } from '@/libraries/temporal';
import { listDemoJourneys } from '@/services/demo';
import { readGroundAccess } from '@/services/ground/access';
import { jobResultHref, listJobOptions, listRecentDonations } from '@/system/operator/options';
import { listRecentJobs } from '@/system/operator/manual';
import { readDonationStages, type DonationStages } from '@/system/operator/stages';
import { readJobSwitch } from '@/system/scheduling/alarm/switch';
import Link from 'next/link';

export const dynamic = 'force-dynamic';
// Running every stage in one go is several database-heavy jobs in a row.
export const maxDuration = 120;

const sectionStyle = 'grid gap-4 rounded bg-field p-4';
const headingStyle = 'text-lg font-semibold';
const selectStyle = 'h-10 w-full rounded border border-line-control bg-control px-2';
const linkStyle = 'underline underline-offset-2';

type Props = { searchParams: Promise<{ donation?: string | string[] }> };

export default async function Ground({ searchParams }: Props) {
  const access = await readGroundAccess();
  if (!access.allowed) {
    return (
      <main className="grid gap-4">
        <h1 className="text-2xl font-semibold">Staff controls</h1>
        <GroundSignIn signedInAs={access.signedInAs} />
      </main>
    );
  }

  const { shared } = access;
  const { donation: requested } = await searchParams;
  const tag = (Array.isArray(requested) ? requested[0] : requested)?.trim();
  const [journeys, recent, donation, jobOptions, jobs, jobSwitch] = await Promise.all([
    listDemoJourneys(),
    listRecentDonations(),
    tag ? readDonationStages(tag) : null,
    listJobOptions(),
    listRecentJobs(),
    readJobSwitch(),
  ]);

  return (
    <>
      <header className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">Staff controls</h1>
        {shared && <SignOut to="/ground" className={linkStyle} />}
      </header>
      {shared && (
        <p className="rounded bg-amber-200 p-3 font-medium text-amber-950">
          Shared environment. Actions affect all demo data.
        </p>
      )}
      <main className="grid min-w-0 gap-6">
        {tag && !donation && (
          <p className="text-danger-deep" role="alert">
            There is no donation with the tag {tag}.
          </p>
        )}
        {donation && <Stages key={donation.tag} donation={donation} />}

        <section className={sectionStyle}>
          <h2 className={headingStyle}>Start with a donation</h2>
          <GroundForm action={handleGroundDonate} buttons={[{ label: 'Make a donation' }]}>
            <div className="grid gap-1">
              <label htmlFor="demo">Demo and amount</label>
              <select className={selectStyle} id="demo" name="demo">
                {journeys.map(({ key, title, currency, amounts }) => (
                  <optgroup key={key} label={`${title} (${key})`}>
                    {amounts.map((amount) => (
                      <option key={amount} value={`${key}:${amount}`}>
                        {key}, {withCurrency(amount, ['en-MY', currency])}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>
          </GroundForm>
          <form className="grid gap-1" action="/ground">
            <label htmlFor="donation">Or open one by its tag</label>
            <div className="flex gap-2">
              <input
                className={`${selectStyle} min-w-0`}
                id="donation"
                name="donation"
                autoComplete="off"
                required
              />
              <button className="border-line-strong bg-control rounded border px-3 text-sm">
                Open
              </button>
            </div>
          </form>
          {recent.length > 0 && (
            <div className="grid gap-1">
              <h3 className="font-medium">Latest donations</h3>
              <ul className="grid gap-1 text-sm">
                {recent.map(({ tag, amount, currency, status, createdAt, partnership }) => (
                  <li key={tag}>
                    <Link
                      className={linkStyle}
                      href={`/ground?donation=${encodeURIComponent(tag)}`}
                      prefetch={false}
                    >
                      {partnership.merchant.name}, {withCurrency(amount, ['en-MY', currency])}
                    </Link>{' '}
                    {getDateTimeLocale(createdAt)}, {status.toLowerCase()}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        <section className={sectionStyle}>
          <h2 className={headingStyle}>Scheduled jobs: {jobSwitch.on ? 'on' : 'off'}</h2>
          <p className="text-sm">
            {jobSwitch.on
              ? 'Donations move by themselves, and followers hear about it.'
              : 'Donations wait where they are. You can still move them by hand here.'}
            {jobSwitch.until &&
              ` This preview turns them off by itself at ${getDateTimeLocale(jobSwitch.until)}.`}
          </p>
          <GroundForm
            key={jobSwitch.on ? 'on' : 'off'}
            action={handleSwitchJobs}
            buttons={[
              jobSwitch.on
                ? { label: 'Turn scheduled jobs off', mode: 'off' }
                : { label: 'Turn scheduled jobs on', mode: 'on' },
            ]}
          />
        </section>

        <section className={sectionStyle}>
          <h2 className={headingStyle}>Run a single job</h2>
          <p className="text-sm">
            Adds the job at the next free minute. Closing an acknowledgement or issuing an advice
            ends the current period early. The scheduler finishes any job left part-way.
          </p>
          <GroundForm action={handleCreateJob} buttons={[{ label: 'Add job' }]}>
            <div className="grid gap-1">
              <label htmlFor="job">Job</label>
              <select className={selectStyle} id="job" name="job">
                {jobOptions.map(({ title, options }) => (
                  <optgroup key={title} label={title}>
                    {options.map(({ value, name }) => (
                      <option key={value} value={value}>
                        {title}: {name}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>
          </GroundForm>
          <h3 className="font-medium">Latest jobs</h3>
          {jobs.length === 0 && <p className="text-sm">No jobs yet.</p>}
          <ul className="grid gap-3">
            {jobs.map((job) => {
              const href = jobResultHref(job.resultKey);
              return (
                <li key={job.id} className="border-line grid gap-2 border-t pt-3 text-sm">
                  <p>
                    <span className="font-medium">{job.title}</span>, {job.status.toLowerCase()}
                    {job.manual && ', by hand'}
                  </p>
                  <p className="text-ink-muted break-all">
                    {job.id}, {getDateTimeLocale(job.scheduledAt)}
                  </p>
                  {href ? (
                    <Link className={`${linkStyle} break-all`} href={href} prefetch={false}>
                      {job.resultKey}
                    </Link>
                  ) : (
                    job.resultKey && <p>Result: {job.resultKey}</p>
                  )}
                  {job.lastError && <p className="text-danger-deep break-words">{job.lastError}</p>}
                  {job.nextStep && (
                    <GroundForm
                      action={handleRunJob}
                      buttons={[
                        { label: `Run step: ${job.nextStep.replaceAll('-', ' ')}`, mode: 'step' },
                        { label: 'Finish', mode: 'finish' },
                      ]}
                    >
                      <input name="jobId" type="hidden" value={job.id} />
                    </GroundForm>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      </main>
    </>
  );
}

function Stages({ donation }: { donation: DonationStages }) {
  const { tag, amount, currency, merchant, charity, stages, next } = donation;
  return (
    <section className={sectionStyle}>
      <div>
        <h2 className={headingStyle}>
          {withCurrency(amount, ['en-MY', currency])} from {merchant.name} to {charity}
        </h2>
        <p className="text-ink-muted text-sm break-all">{tag}</p>
      </div>
      <ol className="grid gap-2">
        {stages.map(({ key, title, done, evidence }) => (
          <li key={key} className="flex gap-2" data-stage={key} data-done={done}>
            <span aria-hidden="true">{done ? '✓' : '○'}</span>
            <span className={done ? undefined : 'text-ink-muted'}>
              {title}
              <span className="sr-only">{done ? ' (done)' : ' (to do)'}</span>
              {evidence.map(({ label, href }) => (
                <Link
                  key={label}
                  className={`${linkStyle} ml-2 text-sm`}
                  href={href}
                  prefetch={false}
                  target="_blank"
                >
                  {label}
                </Link>
              ))}
            </span>
          </li>
        ))}
      </ol>
      {next ? (
        <GroundForm
          action={handleRunStage}
          buttons={[
            { label: `Next: ${next.title}`, mode: 'one' },
            { label: 'Run the rest', mode: 'all' },
          ]}
        >
          <input name="tag" type="hidden" value={tag} />
        </GroundForm>
      ) : (
        <p>This donation has reached the charity.</p>
      )}
    </section>
  );
}
