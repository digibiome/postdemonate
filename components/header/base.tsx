import Nav from '@/components/header/nav';
import HomeLink from '@/components/header/home-link';
import MenuButton from '@/components/header/menu-trigger';
import RightSidebar from '@/components/graphics/right-sidebar';

export default function BaseHeader() {
  return (
    <header className="text-ink-muted flex px-4 py-1 lg:px-14">
      <HomeLink className="me-auto" />
      <MenuButton className="border-line-control inline-flex items-center gap-1 self-center rounded-xl border px-2 py-1.25 text-xs">
        Menu <RightSidebar className="text-ink-muted size-3.5" />
      </MenuButton>
      <Nav />
    </header>
  );
}
