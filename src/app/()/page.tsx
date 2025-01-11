import QRCode from '../assets/common/qrCode';
import Drawer from '../components/overview/drawer';
import HeroSection from '../components/overview/heroSection';
import HowSection from '../components/overview/howSection';

export default function Home() {
  return (
    <main>
      <HeroSection />
      <HowSection />
    </main>
  );
}
