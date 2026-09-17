import React, { useState, useEffect, useMemo } from 'react';
import { collection, onSnapshot } from 'firebase/firestore';
import { firestore } from '../../../../config/firebase';
import { db } from '../../services/HrmsDataAdapter';
import HrmsIcon from '../common/HrmsIcon';
import { toast } from '../../../../components/Toast';

export default function AssetManagement({ employees = [] }) {
  const [assets, setAssets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState('All');
  const [filterCondition, setFilterCondition] = useState('All');
  
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [selectedAsset, setSelectedAsset] = useState(null);
  const [formLoading, setFormLoading] = useState(false);

  const initialFormState = {
    name: '',
    category: 'Hardware',
    serialNumber: '',
    purchaseDate: '',
    purchaseValue: '',
    condition: 'Good',
    assignedTo: '',
    location: '',
    warrantyExpiry: '',
    notes: ''
  };
  const [formData, setFormData] = useState(initialFormState);
  const [transferData, setTransferData] = useState({ newCustodian: '', transferNote: '' });

  const categories = [
    'Hardware', 'Furniture', 'Pedagogy Tools', 'Lab Equipment',
    'Stationery', 'Software Licenses', 'Vehicles'
  ];
  const conditions = ['Good', 'Under Maintenance', 'Damaged', 'Lost'];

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
                            asset.assetId?.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCategory = filterCategory === 'All' || asset.category === filterCategory;
      const matchesCondition = filterCondition === 'All' || asset.condition === filterCondition;
      
      return matchesSearch && matchesCategory && matchesCondition;
    });
  }, [assets, searchTerm, filterCategory, filterCondition]);

  const kpis = useMemo(() => {
    let totalAssets = assets.length;
    let totalValue = assets.reduce((sum, a) => sum + (Number(a.purchaseValue) || 0), 0);
    let underMaintenance = assets.filter(a => a.condition === 'Under Maintenance').length;
    let unassigned = assets.filter(a => !a.assignedTo).length;
    
    // recently added (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    let recentlyAdded = assets.filter(a => new Date(a.createdAt || a.purchaseDate) >= thirtyDaysAgo).length;

    return { totalAssets, totalValue, underMaintenance, unassigned, recentlyAdded };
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

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setFormLoading(true);
    try {
      const newAsset = {
        ...formData,
        assetId: generateAssetId(),
        purchaseValue: Number(formData.purchaseValue) || 0,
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
      setShowRegisterModal(false);
      setFormData(initialFormState);
    } catch (error) {
      console.warn("Register error", error);
      toast.error("Failed to register asset");
    } finally {
      setFormLoading(false);
    }
  };

  const handleUpdateCondition = async (asset, newCondition) => {
    try {
      const updatedHistory = [...(asset.history || []), {
        action: 'Condition Changed',
        date: new Date().toISOString(),
        details: `Condition updated to ${newCondition}`
      }];
      if (db.updateAsset) {
        await db.updateAsset(asset.id, { condition: newCondition, history: updatedHistory });
        toast.success(`Condition updated to ${newCondition}`);
      }
    } catch (error) {
      console.warn("Update condition error", error);
      toast.error("Failed to update condition");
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
    const headers = ['Asset ID', 'Name', 'Category', 'Serial Number', 'Purchase Date', 'Purchase Value', 'Condition', 'Assigned To', 'Location'];
    const rows = filteredAssets.map(a => [
      a.assetId || '',
      a.name || '',
      a.category || '',
      a.serialNumber || '',
      a.purchaseDate || '',
      a.purchaseValue || '',
      a.condition || '',
      employees.find(emp => emp.id === a.assignedTo)?.name || 'Unassigned',
      a.location || ''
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

  const formatCurrency = (val) => {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(val);
  };

  const getConditionColor = (cond) => {
    switch(cond) {
      case 'Good': return 'success';
      case 'Under Maintenance': return 'warning';
      case 'Damaged': return 'danger';
      case 'Lost': return 'danger';
      default: return 'neutral';
    }
  };

  const getCategoryColor = (cat) => {
    switch(cat) {
      case 'Hardware': return '#1e40af';
      case 'Furniture': return '#d97706';
      case 'Vehicles': return '#16a34a';
      default: return '#64748b';
    }
  };

  return (
    <div className="hrms-tab-content">
      {/* KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginBottom: '24px' }}>
        <div style={{ padding: '16px', background: '#fff', borderRadius: '8px', boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}>
          <div style={{ fontSize: '12px', color: '#64748b' }}>Total Assets</div>
          <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#1e40af' }}>{kpis.totalAssets}</div>
        </div>
        <div style={{ padding: '16px', background: '#fff', borderRadius: '8px', boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}>
          <div style={{ fontSize: '12px', color: '#64748b' }}>Total Value</div>
          <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#1e40af' }}>{formatCurrency(kpis.totalValue)}</div>
        </div>
        <div style={{ padding: '16px', background: '#fff', borderRadius: '8px', boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}>
          <div style={{ fontSize: '12px', color: '#64748b' }}>Under Maintenance</div>
          <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#d97706' }}>{kpis.underMaintenance}</div>
        </div>
        <div style={{ padding: '16px', background: '#fff', borderRadius: '8px', boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}>
          <div style={{ fontSize: '12px', color: '#64748b' }}>Unassigned</div>
          <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#dc2626' }}>{kpis.unassigned}</div>
        </div>
        <div style={{ padding: '16px', background: '#fff', borderRadius: '8px', boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}>
          <div style={{ fontSize: '12px', color: '#64748b' }}>Recently Added</div>
          <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#16a34a' }}>{kpis.recentlyAdded}</div>
        </div>
      </div>

      {/* Header Actions */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
        <div style={{ display: 'flex', gap: '12px' }}>
          <input 
            type="text" 
            placeholder="Search by name or ID..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{ padding: '8px 12px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '14px', width: '250px' }}
          />
          <select 
            value={filterCategory} 
            onChange={(e) => setFilterCategory(e.target.value)}
            style={{ padding: '8px 12px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '14px' }}
          >
            <option value="All">All Categories</option>
            {categories.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          <select 
            value={filterCondition} 
            onChange={(e) => setFilterCondition(e.target.value)}
            style={{ padding: '8px 12px', border: '1px solid #cbd5e1', borderRadius: '6px', fontSize: '14px' }}
          >
            <option value="All">All Conditions</option>
            {conditions.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button onClick={exportCSV} className="hrms-btn-sm" style={{ display: 'flex', alignItems: 'center', gap: '4px', background: '#fff', border: '1px solid #cbd5e1', cursor: 'pointer' }}>
            <HrmsIcon name="download" /> Export
          </button>
          <button onClick={() => setShowRegisterModal(true)} className="hrms-btn-sm" style={{ display: 'flex', alignItems: 'center', gap: '4px', background: '#1e40af', color: 'white', border: 'none', cursor: 'pointer' }}>
            <HrmsIcon name="plus" /> Register Asset
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="hrms-table-container">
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
                <th>Condition</th>
                <th>Assigned To</th>
                <th>Purchase Value</th>
                <th>Location</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredAssets.map(asset => {
                const assignedEmp = employees.find(e => e.id === asset.assignedTo);
                return (
                  <tr key={asset.id}>
                    <td style={{ fontWeight: '500' }}>{asset.assetId}</td>
                    <td>{asset.name}</td>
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
                      <select 
                        value={asset.condition}
                        onChange={(e) => handleUpdateCondition(asset, e.target.value)}
                        className="hrms-stage-select"
                        style={{ fontSize: '12px', padding: '4px', borderColor: 'transparent', color: `var(--${getConditionColor(asset.condition)})` }}
                      >
                        {conditions.map(c => <option key={c} value={c}>{c}</option>)}
                      </select>
                    </td>
                    <td>
                      {assignedEmp ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span>{assignedEmp.name}</span>
                        </div>
                      ) : (
                        <span style={{ color: '#94a3b8' }}>Unassigned</span>
                      )}
                    </td>
                    <td>{formatCurrency(asset.purchaseValue)}</td>
                    <td>{asset.location}</td>
                    <td>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button 
                          onClick={() => { setSelectedAsset(asset); setShowDetailModal(true); }}
                          style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: '#1e40af' }}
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
          <div style={{ background: 'white', padding: '24px', borderRadius: '8px', width: '500px', maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px' }}>
              <h3 style={{ margin: 0, fontSize: '18px' }}>Register New Asset</h3>
              <button onClick={() => setShowRegisterModal(false)} style={{ border: 'none', background: 'transparent', cursor: 'pointer' }}>
                <HrmsIcon name="x" />
              </button>
            </div>
            
            <form onSubmit={handleRegisterSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '13px', marginBottom: '4px' }}>Item Name *</label>
                <input required name="name" value={formData.name} onChange={handleRegisterChange} style={{ width: '100%', padding: '8px', border: '1px solid #cbd5e1', borderRadius: '4px' }} />
              </div>
              
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', marginBottom: '4px' }}>Category *</label>
                  <select required name="category" value={formData.category} onChange={handleRegisterChange} style={{ width: '100%', padding: '8px', border: '1px solid #cbd5e1', borderRadius: '4px' }}>
                    {categories.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', marginBottom: '4px' }}>Serial Number</label>
                  <input name="serialNumber" value={formData.serialNumber} onChange={handleRegisterChange} style={{ width: '100%', padding: '8px', border: '1px solid #cbd5e1', borderRadius: '4px' }} />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', marginBottom: '4px' }}>Purchase Date *</label>
                  <input required type="date" name="purchaseDate" value={formData.purchaseDate} onChange={handleRegisterChange} style={{ width: '100%', padding: '8px', border: '1px solid #cbd5e1', borderRadius: '4px' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', marginBottom: '4px' }}>Purchase Value (₹) *</label>
                  <input required type="number" name="purchaseValue" value={formData.purchaseValue} onChange={handleRegisterChange} style={{ width: '100%', padding: '8px', border: '1px solid #cbd5e1', borderRadius: '4px' }} />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', marginBottom: '4px' }}>Initial Condition</label>
                  <select name="condition" value={formData.condition} onChange={handleRegisterChange} style={{ width: '100%', padding: '8px', border: '1px solid #cbd5e1', borderRadius: '4px' }}>
                    {conditions.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', marginBottom: '4px' }}>Assigned To</label>
                  <select name="assignedTo" value={formData.assignedTo} onChange={handleRegisterChange} style={{ width: '100%', padding: '8px', border: '1px solid #cbd5e1', borderRadius: '4px' }}>
                    <option value="">-- Unassigned --</option>
                    {employees.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', marginBottom: '4px' }}>Location/Branch *</label>
                  <input required name="location" value={formData.location} onChange={handleRegisterChange} style={{ width: '100%', padding: '8px', border: '1px solid #cbd5e1', borderRadius: '4px' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', marginBottom: '4px' }}>Warranty Expiry</label>
                  <input type="date" name="warrantyExpiry" value={formData.warrantyExpiry} onChange={handleRegisterChange} style={{ width: '100%', padding: '8px', border: '1px solid #cbd5e1', borderRadius: '4px' }} />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '13px', marginBottom: '4px' }}>Notes</label>
                <textarea name="notes" value={formData.notes} onChange={handleRegisterChange} rows="2" style={{ width: '100%', padding: '8px', border: '1px solid #cbd5e1', borderRadius: '4px' }}></textarea>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '16px' }}>
                <button type="button" onClick={() => setShowRegisterModal(false)} className="hrms-btn-sm" style={{ background: '#f1f5f9', border: 'none', cursor: 'pointer' }}>Cancel</button>
                <button type="submit" disabled={formLoading} className="hrms-btn-sm" style={{ background: '#1e40af', color: 'white', border: 'none', cursor: 'pointer' }}>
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
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px' }}>
              <h3 style={{ margin: 0, fontSize: '18px' }}>Asset Details: {selectedAsset.assetId}</h3>
              <button onClick={() => setShowDetailModal(false)} style={{ border: 'none', background: 'transparent', cursor: 'pointer' }}>
                <HrmsIcon name="x" />
              </button>
            </div>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', background: '#f8fafc', padding: '12px', borderRadius: '8px' }}>
                <div>
                  <div style={{ fontSize: '11px', color: '#64748b' }}>Item Name</div>
                  <div style={{ fontWeight: '500' }}>{selectedAsset.name}</div>
                </div>
                <div>
                  <div style={{ fontSize: '11px', color: '#64748b' }}>Category</div>
                  <div style={{ fontWeight: '500' }}>{selectedAsset.category}</div>
                </div>
                <div>
                  <div style={{ fontSize: '11px', color: '#64748b' }}>Serial Number</div>
                  <div style={{ fontWeight: '500' }}>{selectedAsset.serialNumber || '-'}</div>
                </div>
                <div>
                  <div style={{ fontSize: '11px', color: '#64748b' }}>Location</div>
                  <div style={{ fontWeight: '500' }}>{selectedAsset.location}</div>
                </div>
                <div>
                  <div style={{ fontSize: '11px', color: '#64748b' }}>Purchase Date & Value</div>
                  <div style={{ fontWeight: '500' }}>
                    {selectedAsset.purchaseDate ? new Date(selectedAsset.purchaseDate).toLocaleDateString('en-IN') : '-'}
                    {selectedAsset.purchaseValue ? ` (${formatCurrency(selectedAsset.purchaseValue)})` : ''}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '11px', color: '#64748b' }}>Warranty Expiry</div>
                  <div style={{ fontWeight: '500' }}>
                    {selectedAsset.warrantyExpiry ? new Date(selectedAsset.warrantyExpiry).toLocaleDateString('en-IN') : '-'}
                  </div>
                </div>
              </div>

              <div>
                <h4 style={{ fontSize: '14px', marginBottom: '8px' }}>Current Status</h4>
                <div style={{ display: 'flex', gap: '16px' }}>
                  <div>
                    <div style={{ fontSize: '11px', color: '#64748b' }}>Condition</div>
                    <span className="hrms-badge" style={{ background: `var(--${getConditionColor(selectedAsset.condition)})`, color: 'white', padding: '2px 8px', borderRadius: '12px', fontSize: '12px' }}>
                      {selectedAsset.condition}
                    </span>
                  </div>
                  <div>
                    <div style={{ fontSize: '11px', color: '#64748b' }}>Assigned To</div>
                    <div style={{ fontWeight: '500' }}>
                      {selectedAsset.assignedTo ? employees.find(e => e.id === selectedAsset.assignedTo)?.name : 'Unassigned'}
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <h4 style={{ fontSize: '14px', marginBottom: '8px' }}>Asset History</h4>
                <div style={{ border: '1px solid #e2e8f0', borderRadius: '8px', padding: '12px', maxHeight: '150px', overflowY: 'auto' }}>
                  {selectedAsset.history?.length ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {selectedAsset.history.map((h, i) => (
                        <div key={i} style={{ fontSize: '13px', borderBottom: i < selectedAsset.history.length - 1 ? '1px solid #f1f5f9' : 'none', paddingBottom: '4px' }}>
                          <span style={{ color: '#64748b', fontSize: '11px', display: 'block' }}>{new Date(h.date).toLocaleString('en-IN')}</span>
                          <strong>{h.action}:</strong> {h.details}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div style={{ fontSize: '13px', color: '#64748b' }}>No history recorded.</div>
                  )}
                </div>
              </div>
              
              <div style={{ textAlign: 'center', marginTop: '8px' }}>
                <div style={{ display: 'inline-block', border: '2px dashed #cbd5e1', padding: '24px', borderRadius: '8px', color: '#94a3b8' }}>
                  <HrmsIcon name="packageBox" />
                  <div style={{ fontSize: '11px', marginTop: '4px' }}>QR Code Placeholder</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Transfer Modal */}
      {showTransferModal && selectedAsset && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div style={{ background: 'white', padding: '24px', borderRadius: '8px', width: '400px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px' }}>
              <h3 style={{ margin: 0, fontSize: '18px' }}>Transfer Asset</h3>
              <button onClick={() => setShowTransferModal(false)} style={{ border: 'none', background: 'transparent', cursor: 'pointer' }}>
                <HrmsIcon name="x" />
              </button>
            </div>
            
            <form onSubmit={handleTransferSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ background: '#f8fafc', padding: '12px', borderRadius: '6px', fontSize: '13px' }}>
                <strong>Asset:</strong> {selectedAsset.name} ({selectedAsset.assetId})<br />
                <strong>Current Custodian:</strong> {selectedAsset.assignedTo ? employees.find(e => e.id === selectedAsset.assignedTo)?.name : 'Unassigned'}
              </div>
              
              <div>
                <label style={{ display: 'block', fontSize: '13px', marginBottom: '4px' }}>New Custodian *</label>
                <select 
                  required 
                  value={transferData.newCustodian} 
                  onChange={(e) => setTransferData(prev => ({ ...prev, newCustodian: e.target.value }))} 
                  style={{ width: '100%', padding: '8px', border: '1px solid #cbd5e1', borderRadius: '4px' }}
                >
                  <option value="">Select Employee...</option>
                  {employees.filter(e => e.id !== selectedAsset.assignedTo).map(e => (
                    <option key={e.id} value={e.id}>{e.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '13px', marginBottom: '4px' }}>Transfer Note / Reason</label>
                <textarea 
                  value={transferData.transferNote} 
                  onChange={(e) => setTransferData(prev => ({ ...prev, transferNote: e.target.value }))} 
                  rows="2" 
                  style={{ width: '100%', padding: '8px', border: '1px solid #cbd5e1', borderRadius: '4px' }}
                ></textarea>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '16px' }}>
                <button type="button" onClick={() => setShowTransferModal(false)} className="hrms-btn-sm" style={{ background: '#f1f5f9', border: 'none', cursor: 'pointer' }}>Cancel</button>
                <button type="submit" disabled={formLoading} className="hrms-btn-sm" style={{ background: '#1e40af', color: 'white', border: 'none', cursor: 'pointer' }}>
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
