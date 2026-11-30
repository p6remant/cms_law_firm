import { createFileRoute } from '@tanstack/react-router';
import { CreateWebsiteRedirect } from '@/features/editor/components/CreateWebsiteRedirect';

export const Route = createFileRoute('/_authenticated/editor/')({
  component: CreateWebsiteRedirect,
});
