import * as React from 'react';
import { cn } from '../lib/utils';
import { SidebarTemplate } from './SidebarTemplate';
import { LayoutContext } from './LayoutContext';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '../components/ui/sheet';
import { DS } from '../lib/utils';

/**
 * MainLayoutTemplate — Sidebar + Content.
 *
 * Desktop: gradient sidebar (64px → 224px on hover) beside the content.
 * Mobile: sidebar hidden; the hamburger in the page header opens a bottom
 * sheet with rounded top corners and the same gradient.
 *
 * Like the real HrmsAdminPortal, there is exactly ONE heading per screen:
 * each page template renders <HeaderTemplate …/> as its first element with
 * the page title, subtitle and its own action buttons (ESS, Sign Out, Add
 * Employee, …). The layout contributes nav sections, the signed-in user and
 * the notification count through LayoutContext.
 *
 * `sections` mirrors the real portal's NAV_SECTIONS grouping
 * (Overview / Time & Leave / People / Pay & Talent / Documents & Ops);
 * a flat `nav` array is also accepted. UI only — pass any page template
 * as children.
 */
export function MainLayoutTemplate({
  sections,
  nav,
  activeKey = 'dashboard',
  onSelect,
  pageTitle,
  pageSubtitle = 'Ambrits Training Institute • Production Isolated Portal',
  notificationCount = 3,
  children,
  className,
}) {
  const [mobileOpen, setMobileOpen] = React.useState(false);

  const allItems = React.useMemo(
    () => (sections?.length ? sections.flatMap((s) => s.items) : nav || []),
    [sections, nav],
  );

  const handleSelect = (key) => {
    setMobileOpen(false);
    onSelect?.(key);
  };

  const layoutValue = React.useMemo(
    () => ({
      sections,
      nav,
      activeKey,
      pageTitle,
      pageSubtitle,
      notificationCount,
      openMobileNav: () => setMobileOpen(true),
    }),
    [sections, nav, activeKey, pageTitle, pageSubtitle, notificationCount],
  );

  return (
    <LayoutContext.Provider value={layoutValue}>
      <div data-slot="main-layout" className="bg-surface flex min-h-dvh">
        <SidebarTemplate sections={sections} nav={nav} activeKey={activeKey} onSelect={onSelect} />

        {/* containerType lets the page header bleed to the full column width
            (100cqw) despite the centered max-w-7xl wrapper below */}
        <main style={{ containerType: 'inline-size' }} className={cn('flex min-w-0 flex-1 flex-col px-4 pb-10 md:px-8', className)}>
          {/* max-w-7xl keeps the card frames compact on wide monitors (like the approved design);
              the page header bleeds over the padding + centering for the full-width band */}
          <div className="mx-auto w-full max-w-7xl">{children}</div>
        </main>
      </div>

      {/* Mobile bottom-sheet navigation — grouped like the desktop sidebar */}
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="bottom" className="max-h-[80dvh] overflow-y-auto px-3 pt-2 pb-6">
          <SheetHeader>
            <SheetTitle className="flex items-center gap-2">
              <span className="flex size-6 items-center justify-center rounded-md bg-white/15 text-[10px] font-bold">
                A
              </span>
              Ambrits HRMS
            </SheetTitle>
          </SheetHeader>
          <div className="flex flex-col gap-3">
            {(sections || [{ label: null, items: allItems }]).map((section, si) => (
              <div key={section.label || `m-group-${si}`}>
                {section.label && (
                  <p className="mb-1 px-1 text-[10px] font-semibold tracking-widest text-white/45 uppercase">
                    {section.label}
                  </p>
                )}
                <nav className="grid grid-cols-2 gap-2">
                  {section.items.map(({ key, label, icon: Icon }) => {
                    const isActive = key === activeKey;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => handleSelect(key)}
                        className={cn(
                          'flex h-11 items-center gap-2 rounded-lg border-l-4 px-3 text-sm font-medium transition-colors',
                          isActive
                            ? 'border-accent bg-white text-primary'
                            : 'border-transparent text-white/85 hover:bg-white/10',
                        )}
                      >
                        <Icon className="size-4 shrink-0" />
                        <span className="truncate">{label}</span>
                      </button>
                    );
                  })}
                </nav>
              </div>
            ))}
          </div>
        </SheetContent>
      </Sheet>
    </LayoutContext.Provider>
  );
}
