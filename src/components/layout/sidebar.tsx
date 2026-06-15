import Link from 'next/link';
import { BarChart3, BookOpen, ClipboardCheck, FileText, Gavel, GraduationCap, LayoutDashboard, Presentation, ShieldCheck, Users } from 'lucide-react';
import { cn } from '@/lib/utils';

const navigation = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, comingSoon: false },
  { href: '/students', label: 'Students', icon: GraduationCap, comingSoon: false },
  { href: '/supervisors', label: 'Supervisors', icon: Users, comingSoon: false },
  { href: '/assignments', label: 'Assignments', icon: ShieldCheck, comingSoon: false },
  { href: '/proposals', label: 'Research Proposals', icon: FileText, comingSoon: false },
  { href: '/pre-grc', label: 'Pre-GRC Review', icon: ClipboardCheck, comingSoon: false },
  { href: '/grc', label: 'GRC Review', icon: Gavel, comingSoon: false },
  { href: '/progress-reviews', label: 'Progress Reviews', icon: Presentation, comingSoon: false },
  { href: '#', label: 'QEC', icon: BookOpen, comingSoon: true },
  { href: '#', label: 'ASRB', icon: BookOpen, comingSoon: true },
  { href: '#', label: 'Thesis', icon: BookOpen, comingSoon: true },
  { href: '#', label: 'Reports', icon: BarChart3, comingSoon: true }
];

export function Sidebar() {
  return (
    <aside className="flex h-full w-full flex-col border-r border-slate-200 bg-slate-950 text-slate-100 lg:w-72">
      <div className="border-b border-white/10 px-6 py-6">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-cyan-300/80">Phase 3</p>
        <h1 className="mt-2 text-xl font-semibold text-white">Research Management</h1>
        <p className="mt-1 text-sm text-slate-400">Graduate thesis administration</p>
      </div>
      <nav className="flex-1 space-y-1 px-3 py-4">
        {navigation.map((item) => {
          const Icon = item.icon;

          if (item.comingSoon) {
            return (
              <div key={item.label} className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm text-slate-500 opacity-70">
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
                <span className="ml-auto rounded-full border border-white/10 px-2 py-0.5 text-[10px] uppercase tracking-wide">Soon</span>
              </div>
            );
          }

          return (
            <Link
              key={item.label}
              href={item.href}
              className={cn('flex items-center gap-3 rounded-xl px-3 py-3 text-sm text-slate-300 transition hover:bg-white/8 hover:text-white')}
            >
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
      <div className="border-t border-white/10 px-6 py-4 text-xs text-slate-500">Student to thesis progress workflow</div>
    </aside>
  );
}
