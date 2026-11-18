import React, { useState, useEffect, useMemo } from 'react';
import { collection, onSnapshot, deleteDoc, doc, getDoc, setDoc } from 'firebase/firestore';
import { firestore } from '../../../../config/firebase';
import { db } from '../../services/HrmsDataAdapter';
import HrmsIcon from '../common/HrmsIcon';
import ModalHero from '../common/ModalHero';
import { toast } from '../../../../components/Toast';
import { assetMailData, recipientEmail, callHrMail } from '../../services/hrMailClient';
import { isInactiveEmployee } from '../../services/hrmsAccountUtils';

export default function AssetManagement({ employees = [] }) {
  const [assets, setAssets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState('All');
  
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [showTemplateModal, setShowTemplateModal] = useState(false);
  const [templateTab, setTemplateTab] = useState('edit'); // 'edit' | 'preview'
  const [templateSaving, setTemplateSaving] = useState(false);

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

  const defaultTemplate = {
    subject: 'Official Notice: Asset Allocation & Custody Handover — {{asset_name}}',
    heading: 'AMBRITS TRAINING HUB',
    subheading: 'Official Notice • Asset Allocation & Custody Handover',
    intro: 'This is an official communication confirming that the following company asset has been formally provisioned and allocated to your custody for official business purposes:',
    terms: `CUSTODIAN RESPONSIBILITIES & OFFICIAL USE POLICY:
1. Official Purpose: This equipment is the exclusive property of Ambrits Training Hub and is provided solely for legitimate, authorized official work.
2. Safeguarding & Care: You are required to handle this equipment with care, maintaining it in good condition and protecting it against loss, theft, damage, or unauthorized use.
3. Defect & Incident Reporting: Please inspect the asset promptly upon receipt. Any defect, malfunction, or security incident must be reported to IT / HR operations within 48 hours.
4. Surrender & Return: In the event of role transfer, asset replacement, or end of employment, this asset and all issued accessories must be promptly returned in proper working order.`,
    footer: `For any questions or technical support, contact HR at hr@ambrits.com.

Sincerely,
Asset Management & HR Operations
Ambrits Training Hub`
  };
  const [templateData, setTemplateData] = useState(defaultTemplate);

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

  // Load custom email template from Firestore
  useEffect(() => {
    let isMounted = true;
    async function fetchTemplate() {
      try {
        const snap = await getDoc(doc(firestore, 'hrms_settings', 'asset_email_template'));
        if (isMounted && snap.exists()) {
          setTemplateData(prev => ({ ...prev, ...snap.data() }));
        }
      } catch (err) {
        console.warn("Could not load asset email template:", err);
      }
    }
    fetchTemplate();
    return () => { isMounted = false; };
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
      await callHrMail(assetMailData({ 
        to, 
        asset: { ...asset, custodianName: emp?.name || '' },
        template: templateData 
      }));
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

  const handleSaveTemplate = async (e) => {
    if (e) e.preventDefault();
    setTemplateSaving(true);
    try {
      await setDoc(doc(firestore, 'hrms_settings', 'asset_email_template'), {
        ...templateData,
        updatedAt: new Date().toISOString()
      }, { merge: true });
      toast.success("Template Saved", "All future asset handover emails will use this template.");
      setShowTemplateModal(false);
    } catch (err) {
      console.warn("Error saving template:", err);
      toast.error("Failed to save template", err?.message);
    } finally {
      setTemplateSaving(false);
    }
  };

  const handleResetTemplate = () => {
    if (window.confirm("Reset template back to official Ambrits defaults?")) {
      setTemplateData(defaultTemplate);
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

  // Preview helper
  const interpolatePreview = (str) => {
    if (!str) return '';
    return str
      .replace(/\{\{?custodian_name\}?\}/g, 'Mohammed Habiba')
      .replace(/\{\{?asset_name\}?\}/g, 'Dell Latitude 5420')
      .replace(/\{\{?asset_id\}?\}/g, 'AST-1042')
      .replace(/\{\{?category\}?\}/g, 'Hardware')
      .replace(/\{\{?assigned_date\}?\}/g, new Date().toISOString().slice(0, 10))
      .replace(/\{\{?notes\}?\}/g, 'Office workstation setup with charger');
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
          <button 
            onClick={() => { setTemplateTab('edit'); setShowTemplateModal(true); }} 
            className="hrms-btn-sm" 
            style={{ display: 'flex', alignItems: 'center', gap: '4px', background: '#fff', border: '1px solid #d1d5db', cursor: 'pointer' }}
            title="Configure dynamic email template sent on asset assignments"
          >
            <HrmsIcon name="mail" /> Email Template
          </button>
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

      {/* Email Template Modal */}
      {showTemplateModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '16px' }}>
          <div style={{ background: 'white', padding: '24px', borderRadius: '8px', width: '680px', maxWidth: '96vw', maxHeight: '90vh', display: 'flex', flexDirection: 'column', boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.2)' }}>
            <ModalHero 
              inset={24} 
              icon="mail" 
              title="Asset Handover Email Template" 
              subtitle="Customize the automated email sent to employees when an asset is assigned or transferred." 
              onClose={() => setShowTemplateModal(false)} 
            />

            {/* Tab switch */}
            <div style={{ display: 'flex', gap: '8px', borderBottom: '1px solid #e5e7eb', marginBottom: '16px', flexShrink: 0 }}>
              <button
                type="button"
                onClick={() => setTemplateTab('edit')}
                style={{
                  padding: '8px 16px', border: 'none', background: 'transparent',
                  borderBottom: templateTab === 'edit' ? '2px solid #083a7d' : '2px solid transparent',
                  color: templateTab === 'edit' ? '#083a7d' : '#6b7280',
                  fontWeight: templateTab === 'edit' ? 600 : 400, cursor: 'pointer'
                }}
              >
                Edit Template
              </button>
              <button
                type="button"
                onClick={() => setTemplateTab('preview')}
                style={{
                  padding: '8px 16px', border: 'none', background: 'transparent',
                  borderBottom: templateTab === 'preview' ? '2px solid #083a7d' : '2px solid transparent',
                  color: templateTab === 'preview' ? '#083a7d' : '#6b7280',
                  fontWeight: templateTab === 'preview' ? 600 : 400, cursor: 'pointer'
                }}
              >
                Live Preview
              </button>
            </div>

            {/* Scrollable Content Body */}
            <div style={{ flex: 1, overflowY: 'auto', paddingRight: '8px', minHeight: 0 }}>
              {templateTab === 'edit' ? (
                <form id="templateForm" onSubmit={handleSaveTemplate} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  {/* Placeholder pills helper */}
                  <div style={{ background: '#f8fafc', padding: '12px', borderRadius: '6px', border: '1px solid #e2e8f0', fontSize: '12px' }}>
                    <div style={{ fontWeight: 600, color: '#334155', marginBottom: '6px' }}>Available Dynamic Placeholders (auto-replaced on send):</div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                      {['{{custodian_name}}', '{{asset_name}}', '{{asset_id}}', '{{category}}', '{{assigned_date}}', '{{notes}}'].map(tag => (
                        <span key={tag} style={{ background: '#e0f2fe', color: '#0369a1', padding: '2px 8px', borderRadius: '4px', fontFamily: 'monospace', fontSize: '11px' }}>
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#374151', marginBottom: '4px' }}>
                      Email Subject Line *
                    </label>
                    <input
                      required
                      value={templateData.subject}
                      onChange={(e) => setTemplateData(prev => ({ ...prev, subject: e.target.value }))}
                      style={{ width: '100%', padding: '8px 12px', border: '1px solid #d1d5db', borderRadius: '6px', fontSize: '13px' }}
                    />
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#374151', marginBottom: '4px' }}>
                        Banner Heading
                      </label>
                      <input
                        value={templateData.heading}
                        onChange={(e) => setTemplateData(prev => ({ ...prev, heading: e.target.value }))}
                        style={{ width: '100%', padding: '8px 12px', border: '1px solid #d1d5db', borderRadius: '6px', fontSize: '13px' }}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#374151', marginBottom: '4px' }}>
                        Subheading / Tagline
                      </label>
                      <input
                        value={templateData.subheading}
                        onChange={(e) => setTemplateData(prev => ({ ...prev, subheading: e.target.value }))}
                        style={{ width: '100%', padding: '8px 12px', border: '1px solid #d1d5db', borderRadius: '6px', fontSize: '13px' }}
                      />
                    </div>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#374151', marginBottom: '4px' }}>
                      Introductory Message (appears above asset details table)
                    </label>
                    <textarea
                      rows="3"
                      value={templateData.intro}
                      onChange={(e) => setTemplateData(prev => ({ ...prev, intro: e.target.value }))}
                      style={{ width: '100%', padding: '8px 12px', border: '1px solid #d1d5db', borderRadius: '6px', fontSize: '13px' }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#374151', marginBottom: '4px' }}>
                      Custodian Responsibilities & Official Policy Box
                    </label>
                    <textarea
                      rows="5"
                      value={templateData.terms}
                      onChange={(e) => setTemplateData(prev => ({ ...prev, terms: e.target.value }))}
                      style={{ width: '100%', padding: '8px 12px', border: '1px solid #d1d5db', borderRadius: '6px', fontSize: '13px', fontFamily: 'monospace' }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#374151', marginBottom: '4px' }}>
                      Sign-off / Footer Contact
                    </label>
                    <textarea
                      rows="3"
                      value={templateData.footer}
                      onChange={(e) => setTemplateData(prev => ({ ...prev, footer: e.target.value }))}
                      style={{ width: '100%', padding: '8px 12px', border: '1px solid #d1d5db', borderRadius: '6px', fontSize: '13px' }}
                    />
                  </div>
                </form>
              ) : (
                /* Live Preview */
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  <div style={{ background: '#f8fafc', padding: '12px', borderRadius: '6px', border: '1px solid #e2e8f0' }}>
                    <div style={{ fontSize: '12px', color: '#6b7280' }}><strong>Subject:</strong> {interpolatePreview(templateData.subject)}</div>
                    <div style={{ fontSize: '12px', color: '#6b7280', marginTop: '4px' }}><strong>Sender:</strong> Ambrits Training Hub &lt;hr@ambrits.com&gt;</div>
                  </div>

                  {/* Rendered Email Card */}
                  <div style={{ border: '1px solid #e2e8f0', borderRadius: '8px', overflow: 'hidden', boxShadow: '0 2px 6px rgba(0,0,0,0.04)' }}>
                    <div style={{ background: '#0a4ca3', padding: '18px 24px', color: 'white' }}>
                      <h2 style={{ margin: 0, fontSize: '16px', fontWeight: 700 }}>{templateData.heading}</h2>
                      <p style={{ margin: '4px 0 0', fontSize: '12px', color: '#dbeafe' }}>{templateData.subheading}</p>
                    </div>

                    <div style={{ padding: '24px', background: '#fff' }}>
                      <p style={{ margin: '0 0 12px', fontSize: '14px', fontWeight: 600, color: '#1a202c' }}>
                        Dear <strong>Mohammed Habiba</strong>,
                      </p>
                      <p style={{ margin: '0 0 16px', fontSize: '13px', color: '#4a5568', whiteSpace: 'pre-wrap', lineHeight: 1.6 }}>
                        {interpolatePreview(templateData.intro)}
                      </p>

                      <table style={{ width: '100%', borderCollapse: 'collapse', border: '1px solid #edf2f7', borderRadius: '6px', overflow: 'hidden', fontSize: '12px', marginBottom: '18px' }}>
                        <tbody>
                          <tr>
                            <td style={{ padding: '8px 12px', background: '#f8fafc', fontWeight: 600, color: '#4a5568', width: '35%', borderBottom: '1px solid #edf2f7' }}>Asset</td>
                            <td style={{ padding: '8px 12px', color: '#1a202c', borderBottom: '1px solid #edf2f7' }}>Dell Latitude 5420</td>
                          </tr>
                          <tr>
                            <td style={{ padding: '8px 12px', background: '#f8fafc', fontWeight: 600, color: '#4a5568', borderBottom: '1px solid #edf2f7' }}>Category</td>
                            <td style={{ padding: '8px 12px', color: '#1a202c', borderBottom: '1px solid #edf2f7' }}>Hardware</td>
                          </tr>
                          <tr>
                            <td style={{ padding: '8px 12px', background: '#f8fafc', fontWeight: 600, color: '#4a5568', borderBottom: '1px solid #edf2f7' }}>Asset tag</td>
                            <td style={{ padding: '8px 12px', color: '#1a202c', borderBottom: '1px solid #edf2f7' }}>AST-1042</td>
                          </tr>
                          <tr>
                            <td style={{ padding: '8px 12px', background: '#f8fafc', fontWeight: 600, color: '#4a5568' }}>Assigned on</td>
                            <td style={{ padding: '8px 12px', color: '#1a202c' }}>{new Date().toISOString().slice(0, 10)}</td>
                          </tr>
                        </tbody>
                      </table>

                      <div style={{ background: '#f0f7ff', borderLeft: '4px solid #0a4ca3', padding: '14px', borderRadius: '4px', marginBottom: '18px', fontSize: '12px', color: '#2d3748', whiteSpace: 'pre-wrap', lineHeight: 1.6 }}>
                        {interpolatePreview(templateData.terms)}
                      </div>

                      <div style={{ fontSize: '12px', color: '#4a5568', whiteSpace: 'pre-wrap', lineHeight: 1.6 }}>
                        {interpolatePreview(templateData.footer)}
                      </div>
                    </div>

                    <div style={{ background: '#f8fafc', padding: '12px', borderTop: '1px solid #e2e8f0', textAlign: 'center', fontSize: '11px', color: '#94a3b8' }}>
                      This is an automated official notification sent by Ambrits HRMS.
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Fixed Footer Action Bar */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '16px', borderTop: '1px solid #e5e7eb', marginTop: '14px', flexShrink: 0 }}>
              <button
                type="button"
                onClick={handleResetTemplate}
                style={{ background: 'transparent', border: 'none', color: '#dc2626', fontSize: '12px', cursor: 'pointer', textDecoration: 'underline' }}
              >
                Reset to Default
              </button>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button type="button" onClick={() => setShowTemplateModal(false)} className="hrms-btn-sm" style={{ background: '#f3f4f6', border: 'none', cursor: 'pointer' }}>Cancel</button>
                <button 
                  type="button"
                  onClick={handleSaveTemplate} 
                  disabled={templateSaving} 
                  className="hrms-btn-sm" 
                  style={{ background: '#083a7d', color: 'white', border: 'none', cursor: 'pointer' }}
                >
                  {templateSaving ? 'Saving...' : 'Save Template'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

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
                  {employees.filter(e => !isInactiveEmployee(e)).map(e => <option key={e.id} value={e.id}>{e.name} {e.employeeId ? `(${e.employeeId})` : ''}</option>)}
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
                  {employees.filter(e => !isInactiveEmployee(e) && e.id !== selectedAsset.assignedTo && e.employeeId !== selectedAsset.assignedTo).map(e => (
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
