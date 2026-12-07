import { createFileRoute } from '@tanstack/react-router';
import { PuckEditor } from '@/features/editor/components/PuckEditor';
import { MediaPickerProvider } from '@/features/media/MediaPickerProvider';

function WebsiteEditorPage() {
  const { id } = Route.useParams();
  return (
    <MediaPickerProvider>
      <PuckEditor key={id} websiteId={id} />
    </MediaPickerProvider>
  );
}

export const Route = createFileRoute('/_authenticated/editor/$id')({
  component: WebsiteEditorPage,
});
