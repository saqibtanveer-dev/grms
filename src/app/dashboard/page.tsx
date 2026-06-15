import { AppShell } from '@/components/layout/app-shell';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { prisma } from '@/lib/prisma';
import { getDashboardSummary, getStudentsOverview, getSupervisorsOverview } from '@/lib/queries';

export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  const [summary, students, supervisors, recentAssignments] = await Promise.all([
    getDashboardSummary(),
    getStudentsOverview(),
    getSupervisorsOverview(),
    prisma.supervisorAssignment.findMany({
      take: 4,
      orderBy: { assignedAt: 'desc' },
      include: { student: true, supervisor: true }
    })
  ]);

  const recentStudents = students.slice(0, 4);
  const recentSupervisors = supervisors.slice(0, 4);

  return (
    <AppShell title="Dashboard" subtitle="Snapshot of the graduate research workflow.">
      <div className="space-y-6">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {[
            { label: 'Students', value: summary.totalStudents, tone: 'from-cyan-500 to-blue-600' },
            { label: 'Supervisors', value: summary.totalSupervisors, tone: 'from-slate-700 to-slate-900' },
            { label: 'Eligible students', value: summary.eligibleStudents, tone: 'from-emerald-500 to-teal-600' },
            { label: 'Active assignments', value: summary.activeAssignments, tone: 'from-amber-500 to-orange-500' },
            { label: 'Research proposals', value: summary.totalProposals, tone: 'from-violet-500 to-purple-600' },
            { label: 'Pre-GRC cleared', value: summary.preGRCCleared, tone: 'from-sky-500 to-cyan-600' },
            { label: 'GRC approved', value: summary.grcApproved, tone: 'from-emerald-600 to-green-700' },
            { label: 'Progress reviews', value: summary.totalProgressReviews, tone: 'from-indigo-500 to-blue-600' },
            { label: 'Thesis in progress', value: summary.thesisInProgressStudents, tone: 'from-teal-500 to-emerald-600' },
            { label: 'Delayed students', value: summary.delayedStudents, tone: 'from-rose-500 to-red-600' },
            { label: 'Pending reviews', value: summary.pendingProgressReviews, tone: 'from-amber-500 to-yellow-600' }
          ].map((card) => (
            <Card key={card.label} className="overflow-hidden">
              <div className={`h-1 bg-gradient-to-r ${card.tone}`} />
              <CardContent>
                <p className="text-sm text-slate-500">{card.label}</p>
                <p className="mt-3 text-3xl font-semibold text-slate-900">{card.value}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="grid gap-4 xl:grid-cols-3">
          <DashboardList title="Recent students" count={recentStudents.length}>
            {recentStudents.map((student) => (
              <div key={student.id} className="rounded-xl border border-slate-200 p-3">
                <p className="font-medium text-slate-900">{student.fullName}</p>
                <p className="text-sm text-slate-500">
                  {student.program} - CGPA {student.cgpa.toFixed(2)}
                </p>
                <p className="mt-2 text-xs text-slate-500">{student.assignedSupervisorName ?? 'Not assigned yet'}</p>
              </div>
            ))}
          </DashboardList>

          <DashboardList title="Supervisor load" count={recentSupervisors.length}>
            {recentSupervisors.map((supervisor) => (
              <div key={supervisor.id} className="rounded-xl border border-slate-200 p-3">
                <p className="font-medium text-slate-900">{supervisor.fullName}</p>
                <p className="text-sm text-slate-500">{supervisor.designation}</p>
                <p className="mt-2 text-xs text-slate-500">{supervisor.loadLabel}</p>
              </div>
            ))}
          </DashboardList>

          <DashboardList title="Recent assignments" count={recentAssignments.length}>
            {recentAssignments.map((assignment) => (
              <div key={assignment.id} className="rounded-xl border border-slate-200 p-3">
                <p className="font-medium text-slate-900">{assignment.student.fullName}</p>
                <p className="text-sm text-slate-500">{assignment.supervisor.fullName}</p>
                <p className="mt-2 text-xs text-slate-500">{assignment.assignedAt.toLocaleDateString()}</p>
              </div>
            ))}
          </DashboardList>
        </div>
      </div>
    </AppShell>
  );
}

function DashboardList({
  title,
  count,
  children
}: {
  title: string;
  count: number;
  children: React.ReactNode;
}) {
  return (
    <Card>
      <CardContent>
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-base font-semibold text-slate-900">{title}</h3>
          <Badge variant="outline">{count}</Badge>
        </div>
        <div className="space-y-3">{children}</div>
      </CardContent>
    </Card>
  );
}
