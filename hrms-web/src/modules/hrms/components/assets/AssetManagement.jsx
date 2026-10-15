import React, { useState, useEffect, useMemo } from 'react';
import { collection, onSnapshot, deleteDoc, doc } from 'firebase/firestore';
import { firestore } from '../../../../config/firebase';
import { db } from '../../services/HrmsDataAdapter';
import HrmsIcon from '../common/HrmsIcon';
import ModalHero from '../common/ModalHero';
import { toast } from '../../../../components/Toast';
import { assetMailData, recipientEmail, callHrMail } from '../../services/hrMailClient';

export default function AssetManagement({ employees = [] }) {
  const [assets, setAssets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState('All');
  
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [selectedAsset, setSelectedAsset] = useState(null);
  const [formLoading, setFormLoading] = useState(false);

  const initialFormState = {
    name: '',
    category: 'Hardware',
    assignedTo: '',
    notes: ''
  };
  const [formData, setFormData] = useState(initialFormState);
  const [transferData, setTransferData] = useState({ newCustodian: '', transferNote: '' });

  const categories = [
    'Hardware', 'IT Equipment', 'Furniture', 'Pedagogy Tools', 'Lab Equipment',
    'Stationery', 'Software Licenses', 'Vehicles'
  ];

  useEffect(() => {
    const assetsRef = collection(firestore, 'hrms_assets');
    const unsubscribe = onSnapshot(assetsRef, (snapshot) => {
      const assetsData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setAssets(assetsData);
      setLoading(false);
    }, (error) => {
      console.warn("Error fetching assets: ", error);
      toast.error("Failed to load assets data.");
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const filteredAssets = useMemo(() => {
    return assets.filter(asset => {
      const matchesSearch = asset.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                            asset.assetId?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                            asset.notes?.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCategory = filterCategory === 'All' || asset.category === filterCategory;
      return matchesSearch && matchesCategory;
    });
  }, [assets, searchTerm, filterCategory]);

  const kpis = useMemo(() => {
    const totalAssets = assets.length;
    const assigned = assets.filter(a => a.assignedTo).length;
    const unassigned = assets.filter(a => !a.assignedTo).length;
    
    // recently added (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const recentlyAdded = assets.filter(a => (a.createdAt?.toDate ? a.createdAt.toDate() : new Date(a.createdAt || 0)) >= thirtyDaysAgo).length;

    return { totalAssets, assigned, unassigned, recentlyAdded };
  }, [assets]);

  const handleRegisterChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const generateAssetId = () => {
    const min = 1000;
    const max = 9999;
    const rand = Math.floor(Math.random() * (max - min + 1)) + min;
    return `AST-${rand}`;
  };

  // Best-effort: email the custodian that an asset was assigned. Never throws into the assign/transfer flow;
  // a failed email must not undo a saved assignment. Shows the result as a toast.
  const emailAssignment = async (assignedToId, asset) => {
    const emp = employees.find((x) => x.id === assignedToId || x.employeeId === assignedToId);
    const to = recipientEmail(emp);
    if (!to) { toast.success('Saved', 'No personal email on file for this employee (add it in their profile) — no notice was sent.'); return; }
    try {
      await callHrMail(assetMailData({ to, asset: { ...asset, custodianName: emp?.name || '' } }));
      toast.success('Emailed', `${emp?.name || 'The employee'} was emailed the asset assignment.`);
    } catch (err) {
      console.warn('asset assignment email failed:', err?.message);
      toast.success('Saved', 'Assignment saved — the email could not be sent, so notify them manually.');
    }
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    const trimmedName = (formData.name || '').trim();
    if (!trimmedName) {
      toast.error("Item Name is required.");
      return;
    }
    if (!formData.category) {
      toast.error("Category is required.");
      return;
    }

    setFormLoading(true);
    try {
      const newAsset = {
        name: trimmedName,
        category: formData.category,
        assignedTo: formData.assignedTo || '',
        notes: (formData.notes || '').trim(),
        assetId: generateAssetId(),
        createdAt: new Date().toISOString(),
        history: [{
          action: 'Registered',
          date: new Date().toISOString(),
          details: 'Asset added to register'
        }]
      };
      
      if (db.addAsset) {
        await db.addAsset(newAsset);
      } else {
        throw new Error("db.addAsset not implemented");
      }
      toast.success("Asset registered successfully");
      if (newAsset.assignedTo) await emailAssignment(newAsset.assignedTo, newAsset);
      setShowRegisterModal(false);
      setFormData(initialFormState);
    } catch (error) {
      console.warn("Register error", error);
      toast.error("Failed to register asset");
    } finally {
      setFormLoading(false);
    }
  };

  // Permanently remove an asset (e.g. one added by mistake or for testing). Asks first; there is no undo.
  const handleDeleteAsset = async (asset) => {
    if (!window.confirm(`Delete "${asset.name}" (${asset.assetId || asset.id}) permanently? This cannot be undone.`)) return;
    try {
      await deleteDoc(doc(firestore, 'hrms_assets', asset.id));
      toast.success('Deleted', `${asset.name} was removed from the register.`);
    } catch (error) {
      console.warn('Delete asset error', error);
      toast.error('Not Deleted', error?.message || 'Could not delete the asset.');
    }
  };

  const handleTransferSubmit = async (e) => {
    e.preventDefault();
    if (!selectedAsset || !transferData.newCustodian) return;
    setFormLoading(true);
    
    try {
      const updatedHistory = [...(selectedAsset.history || []), {
        action: 'Transferred',
        date: new Date().toISOString(),
        details: `Transferred to ${employees.find(emp => emp.id === transferData.newCustodian)?.name || 'Unknown'}. Note: ${transferData.transferNote}`
      }];
      
      if (db.updateAsset) {
        await db.updateAsset(selectedAsset.id, { 
          assignedTo: transferData.newCustodian, 
          history: updatedHistory 
        });
        toast.success("Asset transferred successfully");
        await emailAssignment(transferData.newCustodian, { ...selectedAsset, assignedTo: transferData.newCustodian });
        setShowTransferModal(false);
        setTransferData({ newCustodian: '', transferNote: '' });
      }
    } catch (error) {
      console.warn("Transfer error", error);
      toast.error("Failed to transfer asset");
    } finally {
      setFormLoading(false);
    }
  };

  const exportCSV = () => {
    const headers = ['Asset ID', 'Name', 'Category', 'Assigned To', 'Notes'];
    const rows = filteredAssets.map(a => [
      a.assetId || '',
      a.name || '',
      a.category || '',
      employees.find(emp => emp.id === a.assignedTo || emp.employeeId === a.assignedTo)?.name || 'Unassigned',
      a.notes || ''
    ]);
    
    const csvContent = "data:text/csv;charset=utf-8," 
      + [headers.join(','), ...rows.map(e => e.map(f => `"${f}"`).join(","))].join("\n");
      
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "assets_register.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getCategoryColor = (cat) => {
    switch(cat) {
      case 'Hardware': return '#083a7d';
      case 'Furniture': return '#d97706';
      case 'Vehicles': return '#16a34a';
      default: return '#6b7280';
    }
  };

  return (
    <div className="hrms-tab-content">
      {/* KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(200px, 100%), 1fr))', gap: '16px', marginBottom: '24px' }}>
        <div style={{ padding: '16px', background: '#fff', borderRadius: '8px', boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}>
          <div style={{ fontSize: '12px', color: '#6b7280' }}>Total Assets</div>
          <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#083a7d' }}>{kpis.totalAssets}</div>
        </div>
        <div style={{ padding: '16px', background: '#fff', borderRadius: '8px', boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}>
          <div style={{ fontSize: '12px', color: '#6b7280' }}>Assigned</div>
          <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#16a34a' }}>{kpis.assigned}</div>
        </div>
        <div style={{ padding: '16px', background: '#fff', borderRadius: '8px', boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}>
          <div style={{ fontSize: '12px', color: '#6b7280' }}>Unassigned</div>
          <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#dc2626' }}>{kpis.unassigned}</div>
        </div>
        <div style={{ padding: '16px', background: '#fff', borderRadius: '8px', boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}>
          <div style={{ fontSize: '12px', color: '#6b7280' }}>Recently Added</div>
          <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#083a7d' }}>{kpis.recentlyAdded}</div>
        </div>
      </div>

      {/* Header Actions */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '12px' }}>
        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', maxWidth: '100%' }}>
          <input 
            type="text" 
            placeholder="Search by name, ID or notes..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{ padding: '8px 12px', border: '1px solid #d1d5db', borderRadius: '6px', fontSize: '14px', width: '250px', maxWidth: '100%' }}
          />
          <select 
            value={filterCategory} 
            onChange={(e) => setFilterCategory(e.target.value)}
            style={{ padding: '8px 12px', border: '1px solid #d1d5db', borderRadius: '6px', fontSize: '14px' }}
          >
            <option value="All">All Categories</option>
            {categories.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button onClick={exportCSV} className="hrms-btn-sm" style={{ display: 'flex', alignItems: 'center', gap: '4px', background: '#fff', border: '1px solid #d1d5db', cursor: 'pointer' }}>
            <HrmsIcon name="download" /> Export
          </button>
          <button onClick={() => setShowRegisterModal(true)} className="hrms-btn-sm" style={{ display: 'flex', alignItems: 'center', gap: '4px', background: '#083a7d', color: 'white', border: 'none', cursor: 'pointer' }}>
            <HrmsIcon name="plus" /> Register Asset
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="hrms-table-container hrms-table-flush">
        {loading ? (
          <div style={{ padding: '24px', textAlign: 'center' }}>Loading assets...</div>
        ) : filteredAssets.length === 0 ? (
          <div className="hrms-kanban-empty">No assets found matching criteria.</div>
        ) : (
          <table className="hrms-table">
            <thead>
              <tr>
                <th>Asset ID</th>
                <th>Item Name</th>
                <th>Category</th>
                <th>Assigned To</th>
                <th>Notes</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredAssets.map(asset => {
                const assignedEmp = employees.find(e => e.id === asset.assignedTo || e.employeeId === asset.assignedTo);
                return (
                  <tr key={asset.id}>
                    <td style={{ fontWeight: '500' }}>{asset.assetId || asset.id}</td>
                    <td style={{ fontWeight: '600' }}>{asset.name}</td>
                    <td>
                      <span style={{ 
                        fontSize: '11px', padding: '2px 8px', borderRadius: '12px', 
                        background: `${getCategoryColor(asset.category)}20`, 
                        color: getCategoryColor(asset.category), fontWeight: '500' 
                      }}>
                        {asset.category}
                      </span>
                    </td>
                    <td>
                      {assignedEmp ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span>{assignedEmp.name}</span>
                        </div>
                      ) : (
                        <span style={{ color: '#9ca3af' }}>Unassigned</span>
                      )}
                    </td>
                    <td style={{ maxWidth: '240px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: '#4b5563', fontSize: '13px' }}>
                      {asset.notes || '—'}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button 
                          onClick={() => { setSelectedAsset(asset); setShowDetailModal(true); }}
                          style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: '#083a7d' }}
                          title="View Details"
                        >
                          <HrmsIcon name="eye" />
                        </button>
                        <button 
                          onClick={() => { setSelectedAsset(asset); setShowTransferModal(true); }}
                          style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: '#d97706' }}
                          title="Transfer Custodian"
                        >
                          <HrmsIcon name="briefcase" />
                        </button>
                        <button
                          onClick={() => handleDeleteAsset(asset)}
                          style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: '#dc2626' }}
                          title="Delete asset" aria-label={`Delete ${asset.name}`} data-testid={`delete-asset-${asset.id}`}
                        >
                          <HrmsIcon name="trash" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Register Modal */}
      {showRegisterModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div style={{ background: 'white', padding: '24px', borderRadius: '8px', width: '480px', maxHeight: '90vh', overflowY: 'auto' }}>
            <ModalHero inset={24} icon="packageBox" title="Register New Asset" subtitle="Add an asset to the institute register." onClose={() => setShowRegisterModal(false)} />
            
            <form onSubmit={handleRegisterSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: '500', marginBottom: '4px', color: '#374151' }}>
                  Item Name <span style={{ color: '#dc2626' }}>*</span>
                </label>
                <input 
                  required 
                  name="name" 
                  placeholder="e.g. Dell Latitude 5420, Office Projector"
                  value={formData.name} 
                  onChange={handleRegisterChange} 
                  style={{ width: '100%', padding: '8px 12px', border: '1px solid #d1d5db', borderRadius: '6px', fontSize: '14px' }} 
                />
              </div>
              
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: '500', marginBottom: '4px', color: '#374151' }}>
                  Category <span style={{ color: '#dc2626' }}>*</span>
                </label>
                <select 
                  required 
                  name="category" 
                  value={formData.category} 
                  onChange={handleRegisterChange} 
                  style={{ width: '100%', padding: '8px 12px', border: '1px solid #d1d5db', borderRadius: '6px', fontSize: '14px' }}
                >
                  <option value="">Select Category...</option>
                  {categories.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: '500', marginBottom: '4px', color: '#374151' }}>
                  Assign to whom (Custodian)
                </label>
                <select 
                  name="assignedTo" 
                  value={formData.assignedTo} 
                  onChange={handleRegisterChange} 
                  style={{ width: '100%', padding: '8px 12px', border: '1px solid #d1d5db', borderRadius: '6px', fontSize: '14px' }}
                >
                  <option value="">-- Unassigned (Inventory) --</option>
                  {employees.map(e => <option key={e.id} value={e.id}>{e.name} {e.employeeId ? `(${e.employeeId})` : ''}</option>)}
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: '500', marginBottom: '4px', color: '#374151' }}>
                  Notes
                </label>
                <textarea 
                  name="notes" 
                  placeholder="Optional notes, specifications, or location details..."
                  value={formData.notes} 
                  onChange={handleRegisterChange} 
                  rows="3" 
                  style={{ width: '100%', padding: '8px 12px', border: '1px solid #d1d5db', borderRadius: '6px', fontSize: '14px' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '8px' }}>
                <button type="button" onClick={() => setShowRegisterModal(false)} className="hrms-btn-sm" style={{ background: '#f3f4f6', border: 'none', cursor: 'pointer' }}>Cancel</button>
                <button type="submit" disabled={formLoading} className="hrms-btn-sm" style={{ background: '#083a7d', color: 'white', border: 'none', cursor: 'pointer' }}>
                  {formLoading ? 'Saving...' : 'Register Asset'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Detail Modal */}
      {showDetailModal && selectedAsset && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div style={{ background: 'white', padding: '24px', borderRadius: '8px', width: '500px', maxHeight: '90vh', overflowY: 'auto' }}>
            <ModalHero inset={24} icon="packageBox" title={`Asset Details: ${selectedAsset.assetId || selectedAsset.id}`} subtitle={selectedAsset.name} onClose={() => setShowDetailModal(false)} />
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', background: '#f9fafb', padding: '12px', borderRadius: '8px' }}>
                <div>
                  <div style={{ fontSize: '11px', color: '#6b7280' }}>Item Name</div>
                  <div style={{ fontWeight: '600' }}>{selectedAsset.name}</div>
                </div>
                <div>
                  <div style={{ fontSize: '11px', color: '#6b7280' }}>Category</div>
                  <div style={{ fontWeight: '500' }}>{selectedAsset.category}</div>
                </div>
                <div>
                  <div style={{ fontSize: '11px', color: '#6b7280' }}>Asset ID</div>
                  <div style={{ fontWeight: '500' }}>{selectedAsset.assetId || selectedAsset.id}</div>
                </div>
                <div>
                  <div style={{ fontSize: '11px', color: '#6b7280' }}>Assigned To</div>
                  <div style={{ fontWeight: '500' }}>
                    {selectedAsset.assignedTo ? (employees.find(e => e.id === selectedAsset.assignedTo || e.employeeId === selectedAsset.assignedTo)?.name || selectedAsset.assignedTo) : 'Unassigned'}
                  </div>
                </div>
              </div>

              {selectedAsset.notes && (
                <div style={{ background: '#f9fafb', padding: '12px', borderRadius: '8px' }}>
                  <div style={{ fontSize: '11px', color: '#6b7280', marginBottom: '4px' }}>Notes</div>
                  <div style={{ fontSize: '13px', color: '#374151', whiteSpace: 'pre-wrap' }}>{selectedAsset.notes}</div>
                </div>
              )}

              <div>
                <h4 style={{ fontSize: '14px', marginBottom: '8px' }}>Asset History</h4>
                <div style={{ border: '1px solid #e5e7eb', borderRadius: '8px', padding: '12px', maxHeight: '180px', overflowY: 'auto' }}>
                  {selectedAsset.history?.length ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {selectedAsset.history.map((h, i) => (
                        <div key={i} style={{ fontSize: '13px', borderBottom: i < selectedAsset.history.length - 1 ? '1px solid #f3f4f6' : 'none', paddingBottom: '4px' }}>
                          <span style={{ color: '#6b7280', fontSize: '11px', display: 'block' }}>{new Date(h.date).toLocaleString('en-IN')}</span>
                          <strong>{h.action}:</strong> {h.details}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div style={{ fontSize: '13px', color: '#6b7280' }}>No history recorded.</div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Transfer Modal */}
      {showTransferModal && selectedAsset && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div style={{ background: 'white', padding: '24px', borderRadius: '8px', width: '400px', overflow: 'hidden' }}>
            <ModalHero inset={24} icon="briefcase" title="Transfer Asset" subtitle="Reassign custodianship of an institute asset." onClose={() => setShowTransferModal(false)} />
            
            <form onSubmit={handleTransferSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ background: '#f9fafb', padding: '12px', borderRadius: '6px', fontSize: '13px' }}>
                <strong>Asset:</strong> {selectedAsset.name} ({selectedAsset.assetId || selectedAsset.id})<br />
                <strong>Current Custodian:</strong> {selectedAsset.assignedTo ? (employees.find(e => e.id === selectedAsset.assignedTo || e.employeeId === selectedAsset.assignedTo)?.name || selectedAsset.assignedTo) : 'Unassigned'}
              </div>
              
              <div>
                <label style={{ display: 'block', fontSize: '13px', marginBottom: '4px' }}>New Custodian *</label>
                <select 
                  required 
                  value={transferData.newCustodian} 
                  onChange={(e) => setTransferData(prev => ({ ...prev, newCustodian: e.target.value }))} 
                  style={{ width: '100%', padding: '8px', border: '1px solid #d1d5db', borderRadius: '4px' }}
                >
                  <option value="">Select Employee...</option>
                  {employees.filter(e => e.id !== selectedAsset.assignedTo && e.employeeId !== selectedAsset.assignedTo).map(e => (
                    <option key={e.id} value={e.id}>{e.name} {e.employeeId ? `(${e.employeeId})` : ''}</option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '13px', marginBottom: '4px' }}>Transfer Note / Reason</label>
                <textarea 
                  value={transferData.transferNote} 
                  onChange={(e) => setTransferData(prev => ({ ...prev, transferNote: e.target.value }))} 
                  rows="2" 
                  style={{ width: '100%', padding: '8px', border: '1px solid #d1d5db', borderRadius: '4px' }}
                ></textarea>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '16px' }}>
                <button type="button" onClick={() => setShowTransferModal(false)} className="hrms-btn-sm" style={{ background: '#f3f4f6', border: 'none', cursor: 'pointer' }}>Cancel</button>
                <button type="submit" disabled={formLoading} className="hrms-btn-sm" style={{ background: '#083a7d', color: 'white', border: 'none', cursor: 'pointer' }}>
                  {formLoading ? 'Transferring...' : 'Transfer Asset'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
