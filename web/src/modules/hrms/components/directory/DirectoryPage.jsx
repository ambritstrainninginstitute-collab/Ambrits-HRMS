import React, { useState } from 'react';
import EmployeeCard from './EmployeeCard';
import DirectoryFilters from './DirectoryFilters';

/**
 * DirectoryPage — Main employee directory with search + department filters.
 * 
 * Props:
 *   employees = array of employee objects from mockData.js
 * 
 * TODO (Naymeen): Build the search bar, filters, and employee card grid.
 */
export default function DirectoryPage({ employees }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [activeFilter, setActiveFilter] = useState('All');

  // Get unique departments for filter buttons
  const departments = ['All', ...new Set(employees.map(emp => emp.department))];

  // Filter employees based on search and department
  const filtered = employees.filter(emp => {
    const matchesSearch = emp.name.toLowerCase().includes(searchTerm.toLowerCase()) 
      || emp.department.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesDept = activeFilter === 'All' || emp.department === activeFilter;
    return matchesSearch && matchesDept;
  });

  return (
    <div className="hrms-directory-page">
      {/* TODO: Search input */}
      {/* TODO: DirectoryFilters component */}
      {/* TODO: Grid of EmployeeCard components */}
      <p style={{ color: '#94a3b8', textAlign: 'center', padding: '40px' }}>
        🚧 DirectoryPage — Naymeen: Build this component (see guide Section 4, File 1)
      </p>
    </div>
  );
}
