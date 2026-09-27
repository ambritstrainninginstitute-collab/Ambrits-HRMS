import React from 'react';

/**
 * HrmsIcon — shared inline line-icon set for the HRMS portal.
 * Zero-dependency stroke icons (24x24 grid), styled like a modern line-icon
 * library (Lucide-style). Colors inherit from `currentColor`.
 *
 * Usage:
 *   <HrmsIcon name="users" size={16} />
 *   <HrmsIcon name="shieldCheck" size={30} style={{ color: '#2563eb' }} />
 */
const PATHS = {
  /* Sidebar / module navigation */
  grid: (
    <>
      <rect x="3.2" y="3.2" width="7.6" height="7.6" rx="1.6" />
      <rect x="13.2" y="3.2" width="7.6" height="7.6" rx="1.6" />
      <rect x="3.2" y="13.2" width="7.6" height="7.6" rx="1.6" />
      <rect x="13.2" y="13.2" width="7.6" height="7.6" rx="1.6" />
    </>
  ),
  menu: (
    <>
      <path d="M4 7h16" />
      <path d="M4 12h16" />
      <path d="M4 17h16" />
    </>
  ),
  users: (
    <>
      <circle cx="8.6" cy="8.2" r="3.3" />
      <path d="M3.4 19.4c.9-3.1 2.9-4.7 5.2-4.7s4.3 1.6 5.2 4.7" />
      <path d="M15.8 5.6a3 3 0 0 1 0 5.6" />
      <path d="M15.9 14.9c2.1.4 3.7 1.8 4.5 4.1" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="7.4" r="3.5" />
      <path d="M4.6 19.8c1-3.4 4-5.2 7.4-5.2s6.4 1.8 7.4 5.2" />
    </>
  ),
  briefcase: (
    <>
      <rect x="3.5" y="7.4" width="17" height="11.8" rx="1.6" />
      <path d="M9.4 7.4V6.2A1.8 1.8 0 0 1 11.2 4.4h1.6a1.8 1.8 0 0 1 1.8 1.8v1.2" />
      <path d="M3.5 12.4h17" />
    </>
  ),
  banknote: (
    <>
      <rect x="2.8" y="6.2" width="18.4" height="11.6" rx="1.8" />
      <circle cx="12" cy="12" r="2.6" />
      <path d="M6.2 15.7h.01M17.8 8.3h.01" />
    </>
  ),
  building: (
    <>
      <rect x="4" y="3.2" width="7.2" height="17.6" rx="1.2" />
      <rect x="13.2" y="8.4" width="6.8" height="12.4" rx="1.2" />
      <path d="M6.8 8.6h.01M6.8 11.6h.01M6.8 14.6h.01M6.8 17.6h.01M15.6 12.6h.01M15.6 15.6h.01" />
    </>
  ),
  lifecycle: (
    <>
      <path d="M3.6 9h16.8" />
      <path d="m8.2 4.8-4.6 4.2 4.6 4.2" />
      <path d="M20.4 15H3.6" />
      <path d="m15.8 10.8 4.6 4.2-4.6 4.2" />
    </>
  ),
  packageBox: (
    <>
      <path d="M12 2.9 20 7v10l-8 4.1L4 17V7z" />
      <path d="M4 7l8 4.1L20 7" />
      <path d="M12 11.1V21" />
    </>
  ),
  sitemap: (
    <>
      <rect x="8.6" y="2.8" width="6.8" height="5" rx="1.4" />
      <rect x="2.6" y="16.2" width="6.8" height="5" rx="1.4" />
      <rect x="14.6" y="16.2" width="6.8" height="5" rx="1.4" />
      <path d="M12 7.8v4.4" />
      <path d="M6 16.2v-1.6a1.6 1.6 0 0 1 1.6-1.6h8.8a1.6 1.6 0 0 1 1.6 1.6v1.6" />
    </>
  ),
  layers: (
    <>
      <path d="m12 3.4 8.6 4.5L12 12.4 3.4 7.9z" />
      <path d="m4.6 12.2-1.2.7L12 17.4l8.6-4.5-1.2-.7" />
      <path d="m4.6 16.4-1.2.7L12 21.6l8.6-4.5-1.2-.7" />
    </>
  ),
  chevronDown: <path d="m6.4 9.4 5.6 5.6 5.6-5.6" />,
  chevronRight: <path d="m9.4 6.4 5.6 5.6-5.6 5.6" />,
  clock: (
    <>
      <circle cx="12" cy="12" r="8.6" />
      <path d="M12 7.2V12l3.2 1.9" />
    </>
  ),
  fingerPrint: (
    <>
      <path d="M11.2 21.2c-.9-2.3-1.4-4.6-1.4-6.9a2.2 2.2 0 0 1 4.4 0c0 2.3.5 4.6 1.4 6.9" />
      <path d="M6.9 19.5a15 15 0 0 1-1.1-5.2 6.2 6.2 0 0 1 12.4 0c0 1.8-.2 3.5-.6 5.2" />
      <path d="M9.3 8.6a4.4 4.4 0 0 1 5.4 0" />
      <path d="M4.3 9.3a8.6 8.6 0 0 1 15.4 0" />
    </>
  ),

  /* Status / signals */
  shieldCheck: (
    <>
      <path d="M12 2.6l7.2 2.7v5.3c0 4.7-3.1 7.9-7.2 9.9-4.1-2-7.2-5.2-7.2-9.9V5.3z" />
      <path d="m8.8 11.8 2.3 2.3 4.3-4.6" />
    </>
  ),
  alertTriangle: (
    <>
      <path d="M12 3.8 21.2 20H2.8z" />
      <path d="M12 9.8v4.4" />
      <path d="M12 16.7h.01" />
    </>
  ),
  lightbulb: (
    <>
      <path d="M12 3.4a5.8 5.8 0 0 0-3.4 10.5c.8.6 1.2 1.4 1.2 2.3v.3h4.4v-.3c0-.9.4-1.7 1.2-2.3A5.8 5.8 0 0 0 12 3.4z" />
      <path d="M9.6 18.4h4.8" />
      <path d="M10.3 21h3.4" />
    </>
  ),
  server: (
    <>
      <rect x="3" y="4" width="18" height="7" rx="1.8" />
      <rect x="3" y="13" width="18" height="7" rx="1.8" />
      <path d="M6.6 7.5h.01M6.6 16.5h.01M10.6 7.5h6.8M10.6 16.5h6.8" />
    </>
  ),
  clipboard: (
    <>
      <rect x="5.4" y="4.2" width="13.2" height="16.4" rx="1.6" />
      <path d="M9.2 4.2V3.6A1.4 1.4 0 0 1 10.6 2.2h2.8a1.4 1.4 0 0 1 1.4 1.4v.6" />
      <path d="M9 11h6M9 14.6h6" />
    </>
  ),

  /* Documents / files */
  fileText: (
    <>
      <path d="M13.9 2.8H7.3a1.8 1.8 0 0 0-1.8 1.8v14.8a1.8 1.8 0 0 0 1.8 1.8h9.4a1.8 1.8 0 0 0 1.8-1.8V7.9z" />
      <path d="M13.9 2.8v5.1h5.1" />
      <path d="M9 12.6h6M9 15.6h6" />
    </>
  ),
  folder: (
    <>
      <path d="M20 19.8a2 2 0 0 0 2-2V8.2a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.7-.9L9.6 3.9A2 2 0 0 0 7.9 3H4a2 2 0 0 0-2 2v12.8a2 2 0 0 0 2 2z" />
    </>
  ),
  printer: (
    <>
      <path d="M7.2 8V4.6h9.6V8" />
      <rect x="4.6" y="8" width="14.8" height="7.2" rx="1.4" />
      <path d="M7.2 13.2h9.6v6H7.2z" />
    </>
  ),

  /* Actions / communication */
  messageCircle: (
    <>
      <path d="M20.6 11.8a8.4 8.4 0 1 0-15 5.4L4 20l3.2-1.3a8.4 8.4 0 0 0 13.4-6.9z" />
      <path d="M9.6 12h.01M13 12h.01M16.4 12h.01" />
    </>
  ),
  downloadIn: (
    <>
      <path d="M12 3.6v10.6" />
      <path d="m7.6 10 4.4 4.4L16.4 10" />
      <path d="M4 17.4v1.6A1.8 1.8 0 0 0 5.8 20.6h12.4a1.8 1.8 0 0 0 1.8-1.8v-1.4" />
    </>
  ),
  logout: (
    <>
      <path d="M9.6 21H6.2a1.8 1.8 0 0 1-1.8-1.8V4.8A1.8 1.8 0 0 1 6.2 3h3.4" />
      <path d="m15.6 16.4 4.4-4.4-4.4-4.4" />
      <path d="M20 12H9.6" />
    </>
  ),
  trendUp: (
    <>
      <path d="m3.2 17.2 5.8-5.8 3.8 3.8 7.2-7.2" />
      <path d="M15.2 8h4.8v4.8" />
    </>
  ),

  /* Profile fields */
  idCard: (
    <>
      <rect x="2.8" y="5" width="18.4" height="14" rx="1.8" />
      <circle cx="8.8" cy="10.7" r="2" />
      <path d="M6.2 15.6c.7-1.5 1.6-2.3 2.6-2.3s1.9.8 2.6 2.3" />
      <path d="M14.6 10.6h4.8M14.6 13.7h4.8" />
    </>
  ),
  phone: (
    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.79 19.79 0 0 1 2.09 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z" />
  ),
  mail: (
    <>
      <rect x="2.6" y="5.2" width="18.8" height="13.6" rx="2" />
      <path d="m3.8 7.6 8.2 5.8 8.2-5.8" />
    </>
  ),
  // The real WhatsApp mark. Filled, unlike the stroke icons around it — the
  // logo is only recognisable solid, and HR asked for an unmistakable icon.
  whatsapp: (
    <path
      fill="currentColor"
      stroke="none"
      d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2 22l5.25-1.38a9.9 9.9 0 0 0 4.79 1.22h.01c5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2Zm0 18.15h-.01a8.2 8.2 0 0 1-4.19-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.22 8.22 0 0 1-1.26-4.38c0-4.54 3.7-8.23 8.25-8.23 2.2 0 4.27.86 5.83 2.41a8.18 8.18 0 0 1 2.41 5.83c0 4.54-3.7 8.23-8.24 8.23Zm4.52-6.16c-.25-.12-1.47-.72-1.69-.81-.23-.08-.39-.12-.56.13-.16.24-.64.8-.78.97-.14.16-.29.18-.54.06-.25-.13-1.05-.39-1.99-1.23-.74-.66-1.23-1.47-1.38-1.72-.14-.25-.01-.38.11-.5.11-.11.25-.29.37-.43.13-.15.17-.25.25-.41.08-.17.04-.31-.02-.43-.06-.12-.56-1.34-.76-1.84-.2-.48-.4-.42-.56-.43l-.48-.01c-.16 0-.43.06-.65.31-.22.25-.86.84-.86 2.05 0 1.21.88 2.38 1 2.54.12.17 1.73 2.64 4.19 3.7.59.25 1.04.4 1.4.52.59.19 1.12.16 1.54.1.47-.07 1.47-.6 1.67-1.18.21-.58.21-1.07.15-1.18-.06-.11-.22-.17-.47-.29Z"
    />
  ),
  calendar: (
    <>
      <rect x="3.4" y="5.2" width="17.2" height="15.4" rx="1.8" />
      <path d="M3.6 10.2h16.8" />
      <path d="M8.4 3.2v3.6M15.6 3.2v3.6" />
    </>
  ),
  mapPin: (
    <>
      <path d="M12 21.2S5.4 15.6 5.4 10.8a6.6 6.6 0 0 1 13.2 0c0 4.8-6.6 10.4-6.6 10.4z" />
      <circle cx="12" cy="10.8" r="2.3" />
    </>
  ),
  creditCard: (
    <>
      <rect x="2.6" y="5.4" width="18.8" height="13.2" rx="2" />
      <path d="M2.6 10.2h18.8" />
      <path d="M6.6 14.8h4.4" />
    </>
  ),
  wallet: (
    <>
      <rect x="2.8" y="6.4" width="18.4" height="11.6" rx="1.8" />
      <path d="M2.8 10.4h10.8a2 2 0 0 1 0 4H2.8" />
      <path d="M16.8 10.4h2a1.6 1.6 0 0 1 0 3.2h-2" />
    </>
  ),
  settings: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </>
  ),
  bell: (
    <>
      <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
      <path d="M13.73 21a2 2 0 0 1-3.46 0" />
    </>
  ),
  barChart: (
    <>
      <path d="M12 20V10" />
      <path d="M18 20V4" />
      <path d="M6 20v-4" />
    </>
  ),
  edit: (
    <>
      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
    </>
  ),
  plus: (
    <>
      <path d="M12 5v14M5 12h14" />
    </>
  ),
  check: (
    <>
      <path d="m5 12 5 5L20 7" />
    </>
  ),
  x: (
    <>
      <path d="M18 6 6 18M6 6l12 12" />
    </>
  ),
  trash: (
    <>
      <path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.35-4.35" />
    </>
  ),
  filter: (
    <>
      <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
    </>
  ),
};

export default function HrmsIcon({ name, size = 16, className = '', strokeWidth = 1.8, style }) {
  return (
    <svg
      className={`hrms-ic ${className}`}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      style={style}
      aria-hidden="true"
    >
      {PATHS[name] || PATHS.grid}
    </svg>
  );
}