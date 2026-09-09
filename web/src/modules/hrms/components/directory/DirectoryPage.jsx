import React, { useMemo, useState } from 'react';
import { initialEmployees } from '../../mockData';
import EmployeeCard from './EmployeeCard';
import DirectoryFilters from './DirectoryFilters';

/**
 * File 1: DirectoryPage
 * Main page showing all employees in a grid layout with a search bar on top.
 *
 * Props:
 *   employees = array of employee objects (falls back to [])
 */
export default function DirectoryPage({ employees = [] }) {
  const allEmployees = useMemo(
    () => (employees && employees.length ? employees : []),
    [employees]
  );

  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState('All');

  // Build the department list from real employee data + the "All" option.
  const departments = useMemo(() => {
    const unique = [
      ...new Set(allEmployees.map((emp) => emp.department).filter(Boolean)),
    ];
    return ['All', ...unique];
  }, [allEmployees]);

  // Live search by name or department, then apply the department filter.
  const filteredEmployees = useMemo(() => {
    const query = search.trim().toLowerCase();
    return allEmployees.filter((emp) => {
      const matchesSearch =
        !query ||
        (emp.name || '').toLowerCase().includes(query) ||
        (emp.department || '').toLowerCase().includes(query);
      const matchesDepartment =
        activeFilter === 'All' || emp.department === activeFilter;
      return matchesSearch && matchesDepartment;
    });
  }, [allEmployees, search, activeFilter]);

  return (
    <div className="hrms-directory-page">
      {/* Search bar */}
      <input
        type="text"
        className="hrms-directory-search"
        placeholder="Search employees by name or department..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      {/* Department filter pills */}
      <DirectoryFilters
        departments={departments}
        activeFilter={activeFilter}
        onFilterChange={setActiveFilter}
      />

      {/* Employee grid */}
      {filteredEmployees.length === 0 ? (
        <div className="hrms-directory-empty">
          No employees match “{search || activeFilter}”. Try a different search
          or filter.
        </div>
      ) : (
        <div className="hrms-directory-grid">
          {filteredEmployees.map((emp) => (
            <EmployeeCard key={emp.id || emp.employeeId} employee={emp} />
          ))}
        </div>
      )}

      <div className="hrms-directory-count">
        Showing {filteredEmployees.length} of {allEmployees.length} employees
      </div>
    </div>
  );
}
