import { ActivistToolkit } from '@/components/sections/ActivistToolkit';
import { GreenTurkanaChapter } from '@/components/sections/GreenTurkanaChapter';
import { HeroSection, StickyHeader } from '@/components/sections/HeroSection';
import { RainEngineChapter } from '@/components/sections/RainEngineChapter';
import { TippingPointChapter } from '@/components/sections/TippingPointChapter';
import { SimulatorHUD } from '@/components/simulator/SimulatorHUD';
import { ToastBanner } from '@/components/simulator/ToastBanner';

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col">
      <ToastBanner />
      <StickyHeader />
      <main className="flex-1">
        <HeroSection />
        <SimulatorHUD />
        <GreenTurkanaChapter />
        <RainEngineChapter />
        <TippingPointChapter />
        <ActivistToolkit />
      </main>
    </div>
  );
}
