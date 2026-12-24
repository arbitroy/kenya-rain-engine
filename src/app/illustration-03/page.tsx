import type { Metadata } from 'next';
import { MonsoonReliefScene } from '@/components/illustrations/MonsoonReliefScene';

export const metadata: Metadata = {
  title: 'Indian Ocean Monsoon Winds — Relief Tile',
};

export default function Illustration03Page() {
  return (
    <main>
      <MonsoonReliefScene />
    </main>
  );
}
