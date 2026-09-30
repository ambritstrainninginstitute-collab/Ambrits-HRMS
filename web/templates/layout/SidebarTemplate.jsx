import * as React from 'react';
import {
  Building2,
  CalendarCheck,
  FolderKanban,
  LayoutDashboard,
  LifeBuoy,
  Settings,
  Users,
  Wallet,
} from 'lucide-react';
import { cn, DS } from '../lib/utils';

/**
 * SidebarTemplate — collapsed 64px, expands to 224px on hover, 300ms
 * transition, brand gradient background. Active item: white background,
 * blue text, green left border. UI only — activeKey is a plain prop.
 *
 * Grouped navigation mirrors the real HrmsAdminPortal NAV_SECTIONS:
 *   sections = [{ label: 'Overview', items: [{ key, label, icon }] }, …]
 * A flat `nav` array is also accepted (rendered as one unlabelled group).
 *
 * Fit rules that keep everything readable at BOTH widths:
 *  - collapsed: nav button is exactly the 64px rail minus 2×8px padding,
 *    icon dead-centered; group labels collapse to a thin separator rule.
 *  - expanded: labels are 13px, single-line, `truncate` guards any overflow,
 *    and the rail reserves 40px of icon slot + 8px right gutter so the last
 *    letters of long items ("Policy Rules & Settings") never clip.
 */
export const defaultNav = [
  { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { key: 'recruitment', label: 'Recruitment', icon: FolderKanban },
  { key: 'employees', label: 'Employees', icon: Users },
  { key: 'organization', label: 'Organization', icon: Building2 },
  { key: 'attendance', label: 'Attendance', icon: CalendarCheck },
  { key: 'payroll', label: 'Payroll', icon: Wallet },
  { key: 'settings', label: 'Settings', icon: Settings },
  { key: 'help', label: 'Help', icon: LifeBuoy },
];

export function SidebarTemplate({ sections, nav, activeKey = 'dashboard', onSelect }) {
  const [hovered, setHovered] = React.useState(false);
  const expanded = hovered;
  const groups = React.useMemo(
    () => (sections?.length ? sections : nav?.length ? [{ label: null, items: nav }] : []),
    [sections, nav],
  );

  return (
    <aside
      data-slot="sidebar"
      aria-expanded={expanded}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className={cn(
        'ds-gradient sticky top-0 z-40 hidden h-dvh shrink-0 flex-col overflow-hidden md:flex',
        'transition-[width] duration-300 ease-[var(--ease-sidebar)]',
      )}
      style={{ width: expanded ? DS.sidebar.expanded : DS.sidebar.collapsed }}
    >
      {/* Logo lock-up — fixed slots so it never shifts while expanding */}
      <div className="flex h-[72px] shrink-0 items-center px-3">
        <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-white/15 text-[10px] font-bold text-white">
          A
        </span>
        {expanded && (
          <span className="ml-3 truncate text-[13px] font-semibold whitespace-nowrap text-white">
            Ambrits HRMS
          </span>
        )}
      </div>

      {/* Scroll area: scrollbar invisible but still scrollable (many items) */}
      <nav className="ds-sidebar-scroll flex-1 overflow-y-auto overflow-x-hidden px-2 py-2">
        {groups.map((group, gi) => (
          <div key={group.label || `group-${gi}`} className={gi > 0 ? 'mt-4' : ''}>
            {/* Group label: text when expanded, 24px hairline when collapsed */}
            {group.label ? (
              <div className="mb-1.5 px-3">
                {expanded ? (
                  <p className="text-[10px] font-semibold tracking-[0.14em] whitespace-nowrap text-white/45 uppercase">
                    {group.label}
                  </p>
                ) : (
                  <div aria-hidden="true" className="bg-white/15 h-px w-6" />
                )}
              </div>
            ) : null}

            <ul className="flex flex-col gap-1 overflow-hidden">
              {group.items.map(({ key, label, icon: Icon }) => {
                const isActive = key === activeKey;
                return (
                  <li key={key}>
                    <button
                      type="button"
                      onClick={onSelect ? () => onSelect(key) : undefined}
                      aria-current={isActive ? 'page' : undefined}
                      aria-label={label}
                      title={expanded ? undefined : label}
                      className={cn(
                        // Fixed geometry tuned so the longest label
                        // ("Policy Rules & Settings", 23 chars @13px Poppins)
                        // fits fully inside the 224px expanded rail.
                        'relative flex h-10 w-full items-center rounded-lg border-l-4 text-[13px] font-medium transition-colors duration-200',
                        'focus-visible:ring-2 focus-visible:ring-white/50 focus-visible:outline-none',
                        'px-2',
                        isActive
                          ? 'border-accent bg-white text-primary shadow-sm'
                          : 'border-transparent text-white/85 hover:bg-white/10 hover:text-white',
                      )}
                    >
                      {/* Icon slot: fixed 20px, centers the 20px glyph in both states */}
                      <span className="flex w-5 shrink-0 items-center justify-center">
                        <Icon className="size-5" />
                      </span>
                      {expanded && (
                        <span className="ml-2 whitespace-nowrap">{label}</span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="shrink-0 px-3 pb-4 pt-2">
        {expanded ? (
          <div className="rounded-lg bg-white/10 p-3">
            <p className="text-xs font-medium text-white">Ambrits HRMS</p>
            <p className="mt-0.5 text-[11px] text-white/60">Design System v1.0</p>
          </div>
        ) : (
          <div aria-hidden="true" className="bg-white/15 mx-1 h-px w-6" />
        )}
      </div>
    </aside>
  );
}
