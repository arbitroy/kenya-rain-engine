import type { Metadata } from 'next';
import { DeforestationScene } from '@/components/illustrations/DeforestationScene';

export const metadata: Metadata = {
  title: 'Deforestation & Rain Shadow — Cutaway',
};

export default function Illustration04Page() {
  return (
    <main>
      <DeforestationScene />
    </main>
  );
}
