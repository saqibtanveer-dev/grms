import Link from 'next/link';

const activeLinks = [
  { href: '/dashboard', label: 'Dashboard' },
  { href: '/students', label: 'Students' },
  { href: '/supervisors', label: 'Supervisors' },
  { href: '/assignments', label: 'Assignments' },
  { href: '/proposals', label: 'Proposals' },
  { href: '/pre-grc', label: 'Pre-GRC' },
  { href: '/grc', label: 'GRC' },
  { href: '/progress-reviews', label: 'Progress Reviews' }
];

const comingSoonLinks = ['QEC', 'ASRB', 'Thesis', 'Reports'];

export function MobileNavigation() {
  return (
    <nav aria-label="Mobile navigation" className="border-b border-slate-200 bg-white px-4 py-3 lg:hidden">
      <div className="flex gap-2 overflow-x-auto pb-1">
        {activeLinks.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="whitespace-nowrap rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700"
          >
            {item.label}
          </Link>
        ))}
        {comingSoonLinks.map((label) => (
          <span
            key={label}
            aria-disabled="true"
            className="whitespace-nowrap rounded-lg border border-dashed border-slate-200 px-3 py-2 text-sm text-slate-400"
          >
            {label} - Soon
          </span>
        ))}
      </div>
    </nav>
  );
}
