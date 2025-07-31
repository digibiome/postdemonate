import Nav from '@/components/header/nav';
import HomeLink from '@/components/header/home-link';
import MenuButton from '@/components/header/menu-trigger';
import RightSidebar from '@/components/graphics/right-sidebar';

export default function BaseHeader() {
  return (
    <header className="flex px-4 py-1 text-stone-500 lg:px-14">
      <HomeLink className="me-auto" />
      <MenuButton className="inline-flex items-center gap-1 self-center rounded-xl border border-stone-300 px-2 py-1.25 text-xs">
        Menu <RightSidebar className="size-3.5 text-stone-500" />
      </MenuButton>
      <Nav />
    </header>
  );
}
