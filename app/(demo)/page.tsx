import SiteDialog from '@/components/sites/dialog';
import Drawer from '@/components/sites/drawer';
import PreviewList from '@/components/sites/preview-list';
import PreviewPane from '@/components/sites/preview-pane';
import { GochiHandType } from '@/libraries/google-fonts';

export default function Home() {
  return (
    <main className="grid grid-cols-1 grid-rows-[auto_1fr] items-start gap-y-3 self-stretch lg:grid-cols-2 lg:gap-x-5 lg:px-10">
      <div>
        <h1 className="px-4 pt-2 text-[1.5rem] leading-[1.1] font-medium tracking-[-0.04em] lg:pb-2 lg:text-[1.75rem]">
          Get{' '}
          <span className={`${GochiHandType.className} text-[1.25em] leading-[0]`}>first-hand</span>{' '}
          experience
          <br className="xs:block hidden" /> with DonAid Demo simulation
        </h1>
        <p className="max-w-[40ch] px-4">
          We simulate five popular types of fundraising partnerships. Try them, it’s on us
        </p>
      </div>
      <Drawer className="lg:hidden" />
      <PreviewList className="hidden lg:grid" />
      <PreviewPane className="col-[2] row-[1/3] hidden self-stretch lg:grid" />
      <SiteDialog />
    </main>
  );
}
