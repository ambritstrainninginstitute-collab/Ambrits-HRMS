import * as React from 'react';
import { Bell, LogOut, Menu, User } from 'lucide-react';
import { cn } from '../lib/utils';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { useLayoutContext } from './LayoutContext';

/**
 * HeaderTemplate — the ONE header row of every screen, exactly like the real
 * HRMS `hrms-header`: bold page title + "Ambrits Training Institute •
 * Production Isolated Portal" subtitle on the left; bell, "Open Employee
 * Portal (ESS)" + "Sign Out" (the real portal's global actions, shown on
 * every module) and any per-page actions on the right.
 * No user chip — identity lives in the sidebar, exactly like the real portal.
 * Not sticky — it scrolls away with the content like in the real portal.
 *
 * It sits at the top of each page's content column (page templates render it
 * first) and pulls nav sections / user / notifications from LayoutContext so
 * pages don't have to pass them.
 *
 * Standalone usage still works:
 *   <HeaderTemplate title="Attendance & Time" actions={<>…</>} />
 */
/** Global header actions the real portal shows on every module — DS button
 * variants (primary + outline), like the rest of the design system. */
const GLOBAL_ACTIONS = (
  <>
    <Button
      variant="default"
      size="sm"
      className="font-semibold"
      onClick={() => window.dispatchEvent(new CustomEvent('template-navigate', { detail: { key: 'ess' } }))}
    >
      <User className="size-3.5" /> Open Employee Portal (ESS)
    </Button>
    <Button variant="outline" size="sm" className="font-semibold">
      <LogOut className="size-3.5" /> Sign Out
    </Button>
  </>
);

export function HeaderTemplate({
  title,
  description,
  badges = [],
  actions,
  notificationCount,
  onMenuClick,
  /** ESS portal pages render their own persona/switch actions instead of the
   * admin portal's global ESS + Sign Out pair (matches the real portals). */
  showGlobalActions = true,
  className,
}) {
  const layout = useLayoutContext();
  const resolvedTitle = title ?? layout.pageTitle ?? 'Dashboard';
  const resolvedDescription =
    description !== undefined ? description : layout.pageSubtitle ?? 'Ambrits Training Institute • Production Isolated Portal';
  const resolvedCount = notificationCount ?? layout.notificationCount ?? 3;
  const handleMenu = onMenuClick ?? layout.openMobileNav;

  return (
    <header
      data-slot="header"
      className={cn(
        // Full-bleed white band: negative margins computed from the main
        // container's inline size (100cqw) span the whole content column —
        // over the padding AND the max-w-7xl centering — while the text
        // stays aligned with the card frames. Matches the real portal,
        // where hrms-header runs edge-to-edge above the cards.
        // Sticky frosted-glass band: translucent white + backdrop blur, so
        // cards slide under it with a glassy blur while scrolling.
        'border-line supports-[backdrop-filter]:bg-card/70 bg-card/90 sticky top-0 z-30 shrink-0 flex flex-col gap-3 border-b py-4 backdrop-blur-md sm:flex-row sm:items-center sm:justify-between sm:gap-x-4 sm:gap-y-3 md:py-5',
        // inner padding mirrors the bleed calc so the title sits exactly on
        // the card-frame edge (max-w-7xl centering included)
        'px-[calc(1rem+max(0px,(100cqw-1280px)/2))] md:px-[calc(2rem+max(0px,(100cqw-1280px)/2))]',
        '-mx-[calc(1rem+max(0px,(100cqw-1280px)/2))] md:-mx-[calc(2rem+max(0px,(100cqw-1280px)/2))]',
        className,
      )}
    >
      {/* Left: single title + subtitle (the only heading on the screen).
          flex-auto (basis = content, not 0) puts the title block's natural
          width into the flex-shrink math: when the hover-expanded sidebar
          narrows the column, BOTH sides donate proportionally — the wide
          action cluster gives most, the title block only a sliver, so the
          title/subtitle keep their natural size (a basis-0 flex-1 here would
          instead just GROW into whatever crumbs remain and get crushed). */}
      <div className="flex min-w-0 flex-auto items-center gap-2">
        {/* Mobile: opens the bottom-sheet nav */}
        <Button
          variant="ghost"
          size="icon"
          className="md:hidden shrink-0"
          aria-label="Open navigation"
          onClick={handleMenu}
        >
          <Menu className="size-5" />
        </Button>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-ink line-clamp-2 text-[18px] leading-tight font-bold">{resolvedTitle}</h1>
            {badges.map((b, i) => (
              <Badge key={i} variant={b.variant || 'secondary'}>
                {b.label}
              </Badge>
            ))}
          </div>
          {/* Real portal subtitle (12px #64748b) never clips — only the title shrinks */}
          <p className="text-muted mt-0.5 text-xs break-words">{resolvedDescription}</p>
        </div>
      </div>

      {/* Right: bell + global/per-page actions — the real header has no search box.
          min-w-0 makes this the ELASTIC side: when the hover-expanded sidebar
          squeezes the column (≥sm), the ESS persona select shrinks with an
          ellipsis instead of the title. flex-wrap stays for narrow (<640px)
          widths, where the sidebar is hidden and there is no squeeze. */}
      <div className="flex min-w-0 flex-wrap items-center gap-2 sm:flex-nowrap">
        <Button variant="ghost" size="icon" aria-label="Notifications" className="relative">
          <Bell className="size-5" />
          {resolvedCount > 0 && (
            <span className="bg-accent absolute top-1.5 right-1.5 flex size-4 items-center justify-center rounded-full text-[10px] font-bold text-[#0b3a17]">
              {resolvedCount}
            </span>
          )}
        </Button>

        {/* Real portal header actions on every module, plus any per-page extras */}
        {showGlobalActions && GLOBAL_ACTIONS}
        {actions}
      </div>
    </header>
  );
}
