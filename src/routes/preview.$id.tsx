import { createFileRoute } from '@tanstack/react-router';
import { PuckPageRenderer } from '@/features/editor/components/PuckPageRenderer';

function WebsitePreviewPage() {
  const { id } = Route.useParams();
  return (
    <main className="min-h-screen w-full bg-white antialiased">
      <PuckPageRenderer key={id} websiteId={id} isPreview />
    </main>
  );
}

export const Route = createFileRoute('/preview/$id')({
  component: WebsitePreviewPage,
});
