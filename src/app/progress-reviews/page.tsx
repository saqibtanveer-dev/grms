import { AppShell } from '@/components/layout/app-shell';
import { ProgressReviewManagement } from '@/components/progress-reviews/progress-review-management';
import { getProgressReviewOverview } from '@/lib/queries';

export const dynamic = 'force-dynamic';

export default async function ProgressReviewsPage() {
  const overview = await getProgressReviewOverview();

  return (
    <AppShell
      title="Progress Reviews"
      subtitle="Track three-month thesis presentations and ongoing graduate research progress."
    >
      <ProgressReviewManagement
        initialReviews={overview.reviews}
        initialStudents={overview.students}
      />
    </AppShell>
  );
}
