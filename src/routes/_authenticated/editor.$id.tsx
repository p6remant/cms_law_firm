import { createFileRoute } from '@tanstack/react-router';
import { PuckEditor } from '@/features/editor/components/PuckEditor';

function WebsiteEditorPage() {
  const { id } = Route.useParams();
  return <PuckEditor key={id} websiteId={id} />;
}

export const Route = createFileRoute('/_authenticated/editor/$id')({
  component: WebsiteEditorPage,
});
