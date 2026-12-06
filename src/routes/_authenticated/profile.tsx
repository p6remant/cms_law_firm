import { createFileRoute } from '@tanstack/react-router';
import { DashboardShell } from '@/app/components/layout/DashboardShell';
import { PageContainer } from '@/app/components/layout/PageContainer';
import { ProfileSettingsView } from '@/features/auth/components/ProfileSettingsView';

function ProfilePage() {
  return (
    <DashboardShell activeSection="profile">
      <PageContainer>
        <ProfileSettingsView />
      </PageContainer>
    </DashboardShell>
  );
}

export const Route = createFileRoute('/_authenticated/profile')({
  component: ProfilePage,
});
