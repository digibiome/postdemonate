import Link from 'next/link';
export default function Terms() {
  return (
    <main className="mx-auto mb-auto flex max-w-5xl flex-col lg:px-10">
      <header className="px-4 py-3">
        <h1 className="text-xl font-medium">
          <Link href="/activate">Terms & Conditions</Link>
          <br /> for Postdonate Demo
        </h1>
      </header>
      <section className="space-y-4 px-4 py-3">
        <p>
          If you're trying out one of our Demonstration Services, the only relevant Terms &
          Conditions relate to our handling of personal data.
        </p>
        <p>
          Our policy is that if you share contact details with us in this demonstration, you can
          choose to delete that data at any time by going to Delete Profile.
        </p>
        <p>
          Alternatively, towards the end of each month we will automatically delete any profile that
          has not been used in the previous four weeks.
        </p>
        <p>
          If you're using a commercial Postdonate service, visit the service's{' '}
          <Link className="font-medium underline" href="https://www.donaid.com/terms">
            Terms and Conditions
          </Link>
        </p>
      </section>
    </main>
  );
}
