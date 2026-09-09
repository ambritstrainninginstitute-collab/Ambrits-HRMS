import React, { useEffect, useMemo, useRef, useState } from 'react';
import { initialOrgHierarchy, initialEmployees } from '../../mockData';
import HrmsIcon from '../common/HrmsIcon';

const AVATAR_FALLBACK_COLORS = ['#dbeafe', '#dcfce7', '#fef3c7', '#ede9fe', '#cffafe', '#ffedd5'];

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
  return { background: AVATAR_FALLBACK_COLORS[index], color: '#1e293b' };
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
export default function OrgChart({ hierarchy = initialOrgHierarchy, employees = [] }) {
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

  if (!hierarchy) {
    return <div className="hrms-kanban-empty">No organization hierarchy defined</div>;
  }

  useEffect(() => {
    zoomRef.current = zoom;
  }, [zoom]);

  const fitToScreen = () => {
    const canvas = canvasRef.current;
    const tree = treeRef.current;
    if (!canvas || !tree) return;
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

  const zoomIn = () => setZoom((z) => Math.min(1.5, Math.round((z + 0.1) * 100) / 100));
  const zoomOut = () => setZoom((z) => Math.max(0.4, Math.round((z - 0.1) * 100) / 100));

  // Ctrl/Cmd + wheel zooms like a design tool.
  const handleWheel = (e) => {
    if (!e.ctrlKey && !e.metaKey) return;
    e.preventDefault();
    setZoom((z) => {
      const next = e.deltaY > 0 ? z - 0.08 : z + 0.08;
      return Math.min(1.5, Math.max(0.4, Math.round(next * 100) / 100));
    });
  };

  const totalPeople = useMemo(() => nodeCount(hierarchy) - 1, [hierarchy]);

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
      if (node.children && node.children.length) {
        ids.add(node.id);
        node.children.forEach(walk);
      }
    };
    walk(hierarchy);
    setCollapsed(ids);
  };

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
              onClick={() => setZoom(1)}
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
            <button type="button" className="hrms-filter-btn" onClick={fitToScreen}>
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
          <ul className="org-tree-root" ref={treeRef} style={{ zoom }}>{renderNode(hierarchy)}</ul>
        </div>
      </div>

      {selectedId != null && (
        <p className="org-chart-hint">
          Tip: use the chevron on a node to collapse or expand its branch.
        </p>
      )}
    </div>
  );
}
