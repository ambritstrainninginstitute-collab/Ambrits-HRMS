import React from 'react';

// Default departments shown when the parent does not pass a `departments` list.
const DEFAULT_DEPARTMENTS = [
  'All',
  'IELTS Faculty',
  'PTE Faculty',
  'Admissions & Front Office',
  'IT & Lab',
];

/**
 * File 3: DirectoryFilters
 * A row of clickable filter buttons (one per department + an "All" button).
 *
 * Props:
 *   departments    = ['All', 'IELTS Faculty', ...] (optional)
 *   activeFilter   = currently selected department string
 *   onFilterChange = function(departmentName)
 */
export default function DirectoryFilters({
  departments = DEFAULT_DEPARTMENTS,
  activeFilter = 'All',
  onFilterChange,
}) {
  const handleClick = (department) => {
    if (typeof onFilterChange === 'function') {
      onFilterChange(department);
    }
  };

  return (
    <div className="hrms-directory-filters">
      {departments.map((department) => (
        <button
          key={department}
          type="button"
          className={`hrms-filter-btn ${
            activeFilter === department ? 'active' : ''
          }`}
          onClick={() => handleClick(department)}
        >
          {department}
        </button>
      ))}
    </div>
  );
}
