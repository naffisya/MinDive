import Link from 'next/link';
import BrandLogo from '../shared/BrandLogo';
import MindiveLoadingScreen from '../shared/MindiveLoadingScreen';

export type WorkspaceView =
  | 'dashboard'
  | 'check-in'
  | 'journal'
  | 'insights'
  | 'warnings'
  | 'recovery'
  | 'companion'
  | 'reflection'
  | 'support'
  | 'settings'
  | 'onboarding'
  | 'admin'
  | 'admin-users'
  | 'admin-contents'
  | 'admin-reports'
  | 'admin-system'
  | 'login'
  | 'register';

export function WorkspaceIcon({
  view,
  className = 'h-[18px] w-[18px]',
}: {
  view: WorkspaceView;
  className?: string;
}) {
  const common = {
    className,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 2,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true as const,
  };
  switch (view) {
    case 'dashboard':
      return (
        <svg {...common}>
          <path d="m3.5 10 8.5-7 8.5 7v10a1 1 0 0 1-1 1h-5v-7h-5v7h-5a1 1 0 0 1-1-1z" />
        </svg>
      );
    case 'check-in':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <path d="M8 14s1.5 2 4 2 4-2 4-2M9 9h.01M15 9h.01" />
        </svg>
      );
    case 'journal':
      return (
        <svg {...common}>
          <path d="M6 3.5h12a1.5 1.5 0 0 1 1.5 1.5v14a1.5 1.5 0 0 1-1.5 1.5H6A2.5 2.5 0 0 1 3.5 18V6A2.5 2.5 0 0 1 6 3.5Z" />
          <path d="M7.5 8h8M7.5 12h8M7.5 16h5" />
        </svg>
      );
    case 'insights':
      return (
        <svg {...common}>
          <path d="M4 19V5M4 19h16" />
          <path d="m7 15 4-4 3 2 5-6" />
          <circle cx="19" cy="7" r="1" />
        </svg>
      );
    case 'warnings':
      return (
        <svg {...common}>
          <path d="m12 3 9 17H3z" />
          <path d="M12 9v4M12 17h.01" />
        </svg>
      );
    case 'recovery':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="8.5" />
          <path d="M12 7v5l3.5 2" />
          <path d="M12 3.5v1" />
        </svg>
      );
    case 'companion':
      return (
        <svg {...common}>
          <path d="M12 3a8 8 0 0 0-4.5 14.6V21l4.5-2 4.5 2v-3.4A8 8 0 0 0 12 3Z" />
          <path d="M9 11h.01M15 11h.01M9.5 14s1 1 2.5 1 2.5-1 2.5-1" />
        </svg>
      );
    case 'reflection':
      return (
        <svg {...common}>
          <path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5H7l-3 2v-6.5A7.5 7.5 0 1 1 20 11.5Z" />
          <path d="M8 11h8M8 14h5" />
        </svg>
      );
    case 'support':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <path d="M9.6 9a2.5 2.5 0 1 1 4.2 1.8c-1.2 1-1.8 1.3-1.8 2.7M12 17h.01" />
        </svg>
      );
    case 'settings':
      return (
        <svg {...common}>
          <path d="M10 3.5h4l.55 2.2a6.9 6.9 0 0 1 1.45.84l2.15-.6 2 3.46-1.6 1.6a7 7 0 0 1 0 1.68l1.6 1.6-2 3.46-2.15-.6a6.9 6.9 0 0 1-1.45.84L14 20.2h-4l-.55-2.2A6.9 6.9 0 0 1 8 17.16l-2.15.6-2-3.46 1.6-1.6a7 7 0 0 1 0-1.68l-1.6-1.6 2-3.46 2.15.6a6.9 6.9 0 0 1 1.45-.84z" />
          <circle cx="12" cy="12" r="3.1" />
        </svg>
      );
    default:
      return (
        <svg {...common}>
          <rect x="4" y="4" width="16" height="16" rx="3" />
          <path d="M8 9h8M8 12h8M8 15h5" />
        </svg>
      );
  }
}

export const workspaceNavigation: {
  label: string;
  view: WorkspaceView;
  href: string;
  icon: string;
  adminOnly?: boolean;
}[] = [
  { label: 'Dashboard', view: 'dashboard', href: '/dashboard', icon: '⌂' },
  { label: 'Daily Mind Check', view: 'check-in', href: '/check-in', icon: '⊕' },
  { label: 'My Journal', view: 'journal', href: '/journal', icon: '♙' },
  { label: 'Wellbeing Insight', view: 'insights', href: '/insights', icon: '▥' },
  { label: 'Early Warning', view: 'warnings', href: '/warnings', icon: '!' },
  { label: 'Recovery Plan', view: 'recovery', href: '/recovery', icon: '✦' },
  { label: 'Weekly Reflection', view: 'reflection', href: '/reflection', icon: '◌' },
  { label: 'Support Center', view: 'support', href: '/support', icon: '?' },
  { label: 'Settings', view: 'settings', href: '/settings', icon: '⚙' },
  { label: 'Admin Overview', view: 'admin', href: '/admin', icon: '▦', adminOnly: true },
  { label: 'User Management', view: 'admin-users', href: '/admin/users', icon: '♧', adminOnly: true },
  { label: 'Educational Content', view: 'admin-contents', href: '/admin/contents', icon: '▤', adminOnly: true },
  { label: 'Report Management', view: 'admin-reports', href: '/admin/reports', icon: '▧', adminOnly: true },
  { label: 'System Monitoring', view: 'admin-system', href: '/admin/system', icon: '◷', adminOnly: true },
];

type WorkspaceLoadingShellProps = {
  mode?: 'user' | 'admin';
  message?: string;
  submessage?: string;
};

/**
 * Renders the persistent workspace sidebar alongside an inline loading panel
 * inside the main content column during route-level Suspense transitions.
 */
export default function WorkspaceLoadingShell({
  mode = 'user',
  message,
  submessage,
}: WorkspaceLoadingShellProps) {
  const navItems = workspaceNavigation.filter((item) =>
    mode === 'admin' ? item.adminOnly : !item.adminOnly
  );

  return (
    <main className="workspace-screen min-h-screen bg-[#FAF9FC] font-sans text-[#111827] lg:flex">
      <aside className="hidden w-48 shrink-0 flex-col justify-between border-r border-[#E2E8F0] bg-white p-4 lg:flex xl:w-64 xl:p-6">
        <div>
          <Link href="/" className="mb-8 flex items-center gap-3 text-[#111827] no-underline">
            <BrandLogo className="h-10 w-10 shrink-0 object-contain" />
            <span>
              <span className="block font-display text-lg font-bold leading-tight">MinDive</span>
              <span className="text-[10px] text-[#64748B]">Wawasan Kesejahteraan</span>
            </span>
          </Link>
          <nav aria-label="Workspace navigation" className="flex flex-col gap-2">
            {navItems.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                className="group flex items-center gap-3 rounded-2xl px-3 py-2.5 text-left text-xs font-semibold text-[#52627A] transition-all duration-150 hover:bg-[#F8F9FA] hover:text-[#21005E]"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-[#7A8496] transition-colors group-hover:bg-white group-hover:text-[#4F319C]">
                  <WorkspaceIcon view={item.view} />
                </span>
                <span>{item.label}</span>
              </Link>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8F9FA] p-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#FFD84E] to-[#FB923C] text-sm font-bold text-[#301400]">
            M
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-xs font-semibold text-[#111827]">MinDive</span>
            <span className="block text-[10px] text-[#64748B]">Memuat halaman…</span>
          </span>
        </div>
      </aside>

      <div className="min-w-0 flex-1 px-4 pb-24 pt-4 sm:px-6 lg:px-7 lg:pb-8 lg:pt-7">
        <div className="mx-auto max-w-[1400px] space-y-5">
          <header className="mb-2 flex items-center justify-between lg:hidden">
            <Link href="/" className="flex items-center gap-2 text-[#111827] no-underline">
              <BrandLogo className="h-9 w-9 shrink-0 object-contain" />
              <span className="font-display text-lg font-bold">MinDive</span>
            </Link>
          </header>
          <MindiveLoadingScreen
            fullScreen={false}
            message={message}
            submessage={submessage}
          />
        </div>
      </div>

      <nav
        aria-label="Mobile workspace navigation"
        className="fixed bottom-3 left-1/2 z-40 flex max-w-[calc(100vw-24px)] -translate-x-1/2 gap-1 overflow-x-auto rounded-full border border-[#DFE5EF] bg-white/95 p-1.5 shadow-xl backdrop-blur-xl lg:hidden"
      >
        {navItems.map((item) => (
          <Link
            key={item.label}
            href={item.href}
            aria-label={item.label}
            className="group flex h-10 min-w-10 shrink-0 items-center justify-center rounded-full px-1 text-sm text-[#64748B] transition-colors hover:bg-[#F8F9FA] hover:text-[#4F319C]"
          >
            <span className="grid h-8 w-8 place-items-center rounded-full transition-all duration-200 group-hover:bg-white">
              <WorkspaceIcon view={item.view} className="h-5 w-5" />
            </span>
          </Link>
        ))}
      </nav>
    </main>
  );
}
