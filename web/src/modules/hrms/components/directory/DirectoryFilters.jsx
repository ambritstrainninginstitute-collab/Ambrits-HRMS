import React from 'react';

/**
 * DirectoryFilters — Row of department filter pill buttons.
 * 
 * Props:
 *   departments = ['All', 'IELTS Faculty', 'PTE Faculty', ...]
 *   activeFilter = currently selected department string
 *   onFilterChange = function(departmentName)
 * 
 * TODO (Naymeen): Render horizontal row of pill buttons. Active = darker background.
 */
export default function DirectoryFilters({ departments, activeFilter, onFilterChange }) {
  return (
    <div className="hrms-directory-filters">
      {/* TODO: Map departments to pill-shaped buttons */}
      {/* Active button should have class 'active' */}
      {/* onClick calls onFilterChange(departmentName) */}
      <p style={{ color: '#94a3b8' }}>
        🚧 DirectoryFilters — Build filter pills (see guide Section 4, File 3)
      </p>
    </div>
  );
}
