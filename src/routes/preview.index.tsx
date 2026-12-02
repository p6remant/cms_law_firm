import { createFileRoute } from '@tanstack/react-router';
import { PuckPageRenderer } from '@/features/editor/components/PuckPageRenderer';

function PreviewPage() {
  return (
    <main className="min-h-screen w-full bg-white antialiased">
      <PuckPageRenderer isPreview />
    </main>
  );
}

export const Route = createFileRoute('/preview/')({
  component: PreviewPage,
});
