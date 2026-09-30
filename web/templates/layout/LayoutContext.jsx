import * as React from 'react';

/**
 * LayoutContext — optional bridge from MainLayoutTemplate to the page-level
 * HeaderTemplate. The real HRMS has ONE header row per screen (title +
 * subtitle on the left, bell/actions on the right), so the header is rendered
 * by each page template — but the nav sections, signed-in user and mobile
 * menu live at the layout level. Context carries them down without drilling
 * props through all 20 page templates. Absent when HeaderTemplate is used
 * standalone — every consumer must default gracefully.
 */
export const LayoutContext = React.createContext(null);

export function useLayoutContext() {
  return React.useContext(LayoutContext) || {};
}
