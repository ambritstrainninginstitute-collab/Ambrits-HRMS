import React, { useEffect, useMemo, useRef, useState } from 'react';
import { initialOrgHierarchy } from '../../mockData';
import HrmsIcon from '../common/HrmsIcon';
import { isExcludedAccount } from '../../services/hrmsAccountUtils';

const AVATAR_FALLBACK_COLORS = ['#dbe7f5', '#dcfce7', '#fef3c7', '#ede9fe', '#cffafe', '#ffedd5'];

const initialsOf = (name) =>
  (name || '?')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');

const TAG_TONE = {
  'CEO / Governing Body': 'org-tag-ceo',
  'Department Head': 'org-tag-head',
  Manager: 'org-tag-mgr',
  Employee: 'org-tag-emp',
};

const tagTone = (tag) => TAG_TONE[tag] || 'org-tag-emp';

const initialsStyle = (employeeId) => {
  const index = employeeId
    ? employeeId.split('').reduce((sum, ch) => sum + ch.charCodeAt(0), 0) %
      AVATAR_FALLBACK_COLORS.length
    : 0;
  return { background: AVATAR_FALLBACK_COLORS[index], color: '#1f2937' };
};

const nodeCount = (node) =>
  1 + (node.children ? node.children.reduce((sum, child) => sum + nodeCount(child), 0) : 0);

/**
 * OrgChart — the important screen of the Organization Management module.
 * Renders the reporting hierarchy as a centered vertical (top-down) chart:
 *
 *            [CEO / Company]
 *        ┌────────┼─────────┐
 *   [Dept Head] [Dept Head] …
 *        │
 *   [Manager → Employees]
 *
 * Each level is a horizontal row centered beneath its parent, joined by
 * connector lines. Nodes with reports collapse/expand via the chevron.
 */
export default function OrgChart({ hierarchy, employees = [] }) {
  const dynamicHierarchy = useMemo(() => {
    if (hierarchy && hierarchy !== initialOrgHierarchy) return hierarchy;
    if (!employees || employees.length === 0) return initialOrgHierarchy;

    // Filter out Rashad Ahmed & system accounts from staff list (they belong in root only)
    const validStaff = employees.filter((e) => !isExcludedAccount(e));

    // Construct dynamic tree with Rashad Ahmed as Institute Owner & Director at the root
    const rootNode = {
      id: 'ORG-ROOT',
      employeeId: 'AMB-KEAR',
      name: 'Rashad Ahmed',
      title: 'Institute Owner & Director',
      tag: 'CEO / Governing Body',
      department: 'Executive Leadership',
      avatar: null,
      children: [],
    };

    // Identify canonical department heads
    const findLead = (pred) => validStaff.find(pred);
    const habiba = findLead(
      (e) => (e.name && e.name.toLowerCase().includes('habiba')) || e.employeeId === 'AMB-001' || e.employeeId === 'AMB-QRGM'
    );
    const hannan = findLead(
      (e) => (e.name && (e.name.toLowerCase().includes('hannan') || e.name.toLowerCase().includes('al hannan'))) || e.employeeId === 'AMB-002' || e.employeeId === 'AMB-02'
    );
    const syid = findLead(
      (e) => (e.name && (e.name.toLowerCase().includes('syid') || e.name.toLowerCase().includes('syed'))) || e.employeeId === 'AMB-004' || e.employeeId === 'AMB-04'
    );
    const sabita = findLead(
      (e) => (e.name && e.name.toLowerCase().includes('sabita')) || e.employeeId === 'AMB-005' || e.employeeId === 'AMB-05'
    );

    const deptHeads = [habiba, hannan, syid, sabita].filter(Boolean);
    const deptHeadIds = new Set(deptHeads.map((d) => d.employeeId || d.id));

    // Index staff by ID and by Name for fast lookup
    const staffById = new Map();
    const staffByName = new Map();
    validStaff.forEach((e) => {
      const idKey = (e.employeeId || e.id || '').toLowerCase();
      const nameKey = (e.name || '').toLowerCase().trim();
      if (idKey) staffById.set(idKey, e);
      if (nameKey) staffByName.set(nameKey, e);
    });

    // Resolve an employee's direct manager
    const getManagerEmp = (emp) => {
      if (!emp.manager) return null;
      const mgrStr = String(emp.manager).toLowerCase().trim();
      if (mgrStr.includes('rashad') || mgrStr === 'amb-kear') return null; // reports directly to root
      if (staffById.has(mgrStr)) return staffById.get(mgrStr);
      if (staffByName.has(mgrStr)) return staffByName.get(mgrStr);
      for (const [name, s] of staffByName.entries()) {
        if (mgrStr.includes(name) || name.includes(mgrStr)) return s;
      }
      return null;
    };

    // Build children grouping: parentId -> array of child employees
    const childrenMap = new Map();
    const rootChildren = [];
    const assignedIds = new Set();

    validStaff.forEach((emp) => {
      const empId = emp.employeeId || emp.id;
      const mgr = getManagerEmp(emp);
      if (!mgr) {
        if (deptHeadIds.has(empId)) {
          rootChildren.push(emp);
        } else {
          // Fallback: match by department head
          let matchedHead = null;
          const dept = (emp.department || '').toLowerCase();
          if (dept.includes('admissions') || dept.includes('counseling')) matchedHead = hannan || habiba;
          else if (dept.includes('overseas') || dept.includes('pte')) matchedHead = syid;
          else if (dept.includes('operations') || dept.includes('facilities')) matchedHead = sabita;
          else if (dept.includes('faculty') || dept.includes('academic')) matchedHead = habiba;

          if (matchedHead && (matchedHead.employeeId || matchedHead.id) !== empId) {
            const pId = matchedHead.employeeId || matchedHead.id;
            if (!childrenMap.has(pId)) childrenMap.set(pId, []);
            childrenMap.get(pId).push(emp);
          } else {
            rootChildren.push(emp);
          }
        }
      } else {
        const mgrId = mgr.employeeId || mgr.id;
        if (!childrenMap.has(mgrId)) childrenMap.set(mgrId, []);
        childrenMap.get(mgrId).push(emp);
      }
    });

    // Recursive node creation with ancestor tracking to prevent circular loops
    function createNode(emp, ancestors = new Set()) {
      const empId = emp.employeeId || emp.id;
      assignedIds.add(empId);
      const isHead = deptHeadIds.has(empId);
      const hasSubordinates = (childrenMap.get(empId) || []).length > 0;
      const tag = isHead ? 'Department Head' : hasSubordinates ? 'Manager' : 'Employee';

      const node = {
        id: `ORG-NODE-${empId}`,
        employeeId: empId,
        name: emp.name,
        title: emp.designation || emp.role || (isHead ? 'Department Lead' : 'Staff Member'),
        tag,
        department: emp.department || 'Academic Faculty',
        avatar: emp.avatar || null,
        children: [],
      };

      const nextAncestors = new Set(ancestors);
      nextAncestors.add(empId);

      const directReports = childrenMap.get(empId) || [];
      directReports.forEach((sub) => {
        const subId = sub.employeeId || sub.id;
        if (nextAncestors.has(subId)) {
          console.warn('[OrgChart] Circular reporting cycle broken between', empId, 'and', subId);
          return;
        }
        if (assignedIds.has(subId)) return;
        node.children.push(createNode(sub, nextAncestors));
      });

      return node;
    }

    // First, attach all root children (Department heads and direct root reports)
    rootChildren.forEach((lead) => {
      const leadId = lead.employeeId || lead.id;
      if (!assignedIds.has(leadId)) {
        rootNode.children.push(createNode(lead));
      }
    });

    // Any remaining unassigned staff (safety sweep)
    validStaff.forEach((emp) => {
      const empId = emp.employeeId || emp.id;
      if (!assignedIds.has(empId)) {
        rootNode.children.push(createNode(emp));
      }
    });

    return rootNode;
  }, [hierarchy, employees]);

  // `null` → everything expanded; otherwise a Set of collapsed node ids.
  const [collapsed, setCollapsed] = useState(() => new Set());
  const [selectedId, setSelectedId] = useState(null);

  // Zoom: 1 = 100%. Auto-fits the tree to the canvas width (clamped to a
  // readable 75%), manual −/+ and Ctrl+wheel below that. A ResizeObserver
  // re-fits whenever the canvas or tree size changes (drawer, tab, fonts).
  const canvasRef = useRef(null);
  const treeRef = useRef(null);
  const [zoom, setZoom] = useState(1);
  const zoomRef = useRef(1); // live value for stable callbacks
  const manualZoomRef = useRef(false); // once the user zooms by hand, auto-fit must stop overriding it

  if (!dynamicHierarchy) {
    return <div className="hrms-kanban-empty">No organization hierarchy defined</div>;
  }

  useEffect(() => {
    zoomRef.current = zoom;
  }, [zoom]);

  const fitToScreen = () => {
    const canvas = canvasRef.current;
    const tree = treeRef.current;
    if (!canvas || !tree) return;
    if (manualZoomRef.current) return;
    const current = zoomRef.current || 1;
    const natural = tree.scrollWidth / current; // unzoomed layout width
    const available = canvas.clientWidth - 36; // canvas padding + breathing room
    if (natural > available && available > 100) {
      const next = Math.max(0.75, Math.floor((available / natural) * 20) / 20); // 5% steps, readable floor
      if (Math.abs(next - current) >= 0.01) setZoom(next);
    } else if (current < 1 && Math.abs(current - 1) >= 0.01) {
      // Only spring back to 100% if the tree genuinely fits now.
      requestAnimationFrame(() => {
        if (canvas.scrollWidth <= canvas.clientWidth + 2) setZoom(1);
      });
    }
  };

  // Auto-fit on mount and whenever the canvas/tree box changes.
  useEffect(() => {
    const t = setTimeout(fitToScreen, 80);
    const ro = new ResizeObserver(() => fitToScreen());
    if (canvasRef.current) ro.observe(canvasRef.current);
    if (treeRef.current) ro.observe(treeRef.current);
    let debounce;
    const onResize = () => {
      clearTimeout(debounce);
      debounce = setTimeout(fitToScreen, 150);
    };
    window.addEventListener('resize', onResize);
    return () => {
      clearTimeout(t);
      clearTimeout(debounce);
      ro.disconnect();
      window.removeEventListener('resize', onResize);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const zoomIn = () => { manualZoomRef.current = true; setZoom((z) => Math.min(1.5, Math.round((z + 0.1) * 100) / 100)); };
  const zoomOut = () => { manualZoomRef.current = true; setZoom((z) => Math.max(0.4, Math.round((z - 0.1) * 100) / 100)); };
  const resetZoom = () => { manualZoomRef.current = true; setZoom(1); };
  const fitClick = () => { manualZoomRef.current = false; fitToScreen(); };

  // Ctrl/Cmd + wheel zooms like a design tool.
  const handleWheel = (e) => {
    if (!e.ctrlKey && !e.metaKey) return;
    e.preventDefault();
    manualZoomRef.current = true;
    setZoom((z) => {
      const next = e.deltaY > 0 ? z - 0.08 : z + 0.08;
      return Math.min(1.5, Math.max(0.4, Math.round(next * 100) / 100));
    });
  };

  const totalPeople = useMemo(() => nodeCount(dynamicHierarchy) - 1, [dynamicHierarchy]);

  const toggleNode = (id) => {
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const collapseAll = () => {
    const ids = new Set();
    const walk = (node) => {
      if (!node) return;
      if (node.children && node.children.length) {
        ids.add(node.id);
        node.children.forEach(walk);
      }
    };
    walk(dynamicHierarchy);
    setCollapsed(ids);
  };

  const findNode = (node, id) => {
    if (!node || !id) return null;
    if (node.id === id || node.employeeId === id) return node;
    if (node.children) {
      for (const child of node.children) {
        const found = findNode(child, id);
        if (found) return found;
      }
    }
    return null;
  };

  const selectedNode = useMemo(() => findNode(dynamicHierarchy, selectedId), [dynamicHierarchy, selectedId]);

  const handleKeyDown = (event, node) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      toggleNode(node.id);
    }
  };

  const renderNode = (node) => {
    const hasChildren = node.children && node.children.length > 0;
    const isCollapsed = collapsed.has(node.id);
    const employee = employees.find((emp) => (emp.employeeId || emp.id) === (node.employeeId || node.id));
    const selected = selectedId === node.id;

    return (
      <li key={node.id} className="org-tree-node">
        <div
          className={`org-node-card ${selected ? 'selected' : ''} ${hasChildren ? 'has-children' : ''}`}
          onClick={() => setSelectedId(selected ? null : node.id)}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => handleKeyDown(e, node)}
          aria-expanded={hasChildren ? !isCollapsed : undefined}
        >
          {hasChildren ? (
            <button
              type="button"
              className="org-node-toggle"
              onClick={(e) => {
                e.stopPropagation();
                toggleNode(node.id);
              }}
              aria-label={isCollapsed ? `Expand ${node.name}` : `Collapse ${node.name}`}
            >
              <HrmsIcon name={isCollapsed ? 'chevronRight' : 'chevronDown'} size={13} />
            </button>
          ) : (
            <span className="org-node-toggle org-node-toggle-leaf" aria-hidden="true" />
          )}

          {(employee && employee.avatar) || node.avatar ? (
            <img className="org-node-avatar" src={(employee && employee.avatar) || node.avatar} alt={node.name} />
          ) : (
            <span className="org-node-avatar org-node-avatar-fallback" style={initialsStyle(node.employeeId || node.id)}>
              {initialsOf(node.name)}
            </span>
          )}

          <div className="org-node-main">
            <div className="org-node-name" title={node.name}>{node.name}</div>
            <div className="org-node-tagrow">
              <span className={`org-tag ${tagTone(node.tag || (node.id === 'ORG-ROOT' ? 'Board' : 'Employee'))}`}>
                {node.tag || (node.id === 'ORG-ROOT' ? 'Leadership' : 'Faculty')}
              </span>
            </div>
            <div className="org-node-role" title={node.role || node.title}>{node.role || node.title}</div>
            <div className="org-node-meta">
              {node.department && <span className="org-node-dept">{node.department}</span>}
              {node.location && (
                <span className="org-node-loc">
                  <HrmsIcon name="mapPin" size={11} /> {node.location}
                </span>
              )}
            </div>
          </div>

          {hasChildren && (
            <span className="org-node-count" title={`${nodeCount(node) - 1} reports`}>
              {nodeCount(node) - 1}
            </span>
          )}
        </div>

        {hasChildren && !isCollapsed && (
          <ul className="org-children">
            {node.children.map((child) => renderNode(child))}
          </ul>
        )}
      </li>
    );
  };

  return (
    <div className="org-chart">
      <div className="org-chart-toolbar">
        <div className="org-chart-legend">
          <span className="org-tag org-tag-ceo">CEO</span>
          <span className="org-tag org-tag-head">Dept Head</span>
          <span className="org-tag org-tag-mgr">Manager</span>
          <span className="org-tag org-tag-emp">Employee</span>
        </div>
        <div className="org-chart-actions">
          <span className="org-chart-total">
            {totalPeople} people in hierarchy
          </span>
          <div className="org-zoom" role="group" aria-label="Zoom controls">
            <button
              type="button"
              className="hrms-filter-btn org-zoom-btn"
              onClick={zoomOut}
              disabled={zoom <= 0.4}
              aria-label="Zoom out"
            >
              −
            </button>
            <button
              type="button"
              className="hrms-filter-btn org-zoom-btn org-zoom-val"
              onClick={resetZoom}
              title="Reset zoom to 100%"
            >
              {Math.round(zoom * 100)}%
            </button>
            <button
              type="button"
              className="hrms-filter-btn org-zoom-btn"
              onClick={zoomIn}
              disabled={zoom >= 1.5}
              aria-label="Zoom in"
            >
              +
            </button>
            <button type="button" className="hrms-filter-btn" onClick={fitClick}>
              Fit
            </button>
          </div>
          <button
            type="button"
            className="hrms-filter-btn"
            onClick={() => setCollapsed(new Set())}
          >
            Expand All
          </button>
          <button type="button" className="hrms-filter-btn" onClick={collapseAll}>
            Collapse All
          </button>
        </div>
      </div>

      <div className="org-chart-canvas" ref={canvasRef} onWheel={handleWheel}>
        {/* width:max-content wrapper keeps wide levels centered but scrollable;
            CSS `zoom` scales the whole tree (cards + connectors) so scroll
            bounds stay correct at every zoom level. */}
        <div className="org-chart-scroll">
          <ul className="org-tree-root" ref={treeRef} style={{ zoom }}>{renderNode(dynamicHierarchy)}</ul>
        </div>
      </div>

      {selectedNode && (
        <div className="hrms-card" style={{ marginTop: 14, padding: '14px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, background: '#f9fafb', border: '1px solid #d1d5db' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span className="org-node-avatar" style={{ width: 40, height: 40, fontSize: 15, ...initialsStyle(selectedNode.employeeId || selectedNode.id) }}>
              {initialsOf(selectedNode.name)}
            </span>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <strong style={{ fontSize: 15, color: '#1f2937' }}>{selectedNode.name}</strong>
                <code>{selectedNode.employeeId || selectedNode.id}</code>
                <span className={`org-tag ${tagTone(selectedNode.tag)}`}>{selectedNode.tag || 'Staff'}</span>
              </div>
              <p style={{ margin: '3px 0 0', fontSize: 12, color: '#4b5563' }}>
                {selectedNode.title || selectedNode.role} • <strong>{selectedNode.department}</strong>
                {selectedNode.children?.length > 0 && ` • ${selectedNode.children.length} direct report(s)`}
              </p>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {selectedNode.children?.length > 0 && (
              <button
                type="button"
                className="hrms-btn-sm btn-print"
                onClick={() => toggleNode(selectedNode.id)}
              >
                {collapsed.has(selectedNode.id) ? 'Expand Branch' : 'Collapse Branch'}
              </button>
            )}
            <button
              type="button"
              className="hrms-btn-sm btn-undo"
              onClick={() => setSelectedId(null)}
            >
              Clear Selection ✕
            </button>
          </div>
        </div>
      )}

      {selectedId != null && !selectedNode && (
        <p className="org-chart-hint">
          Tip: use the chevron on a node to collapse or expand its branch.
        </p>
      )}
    </div>
  );
}
