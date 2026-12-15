import React, { useState, useEffect, useMemo } from 'react';
import { useHrmsConfig } from '../../config/HrmsConfig';
import { formatINR } from '../../config/hrmsDefaults';
import { toast } from '../../../../components/Toast';
import HrmsIcon from '../common/HrmsIcon';
import ReportingHierarchyEditor from '../organization/ReportingHierarchyEditor';
import PayslipTemplateCard from './PayslipTemplateCard';

const Field = ({ label, hint, value, onChange, type = 'number', min, max, step, placeholder }) => (
  <div style={{ marginBottom: '16px' }}>
    <label style={{ display: 'block', fontSize: '14px', fontWeight: 600, color: '#1f2937', marginBottom: '6px' }}>
      {label}
    </label>
    {type === 'select' ? (
      <select
        value={value}
        onChange={e => onChange(e.target.value)}
        className="hrms-stage-select"
        style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #d1d5db', fontSize: '14px', background: '#fff' }}
      >
        {placeholder && placeholder.map(opt => (
          <option key={opt.value || opt} value={opt.value || opt}>{opt.label || opt}</option>
        ))}
      </select>
    ) : (
      <input
        type={type}
        min={min}
        max={max}
        step={step}
        placeholder={placeholder && typeof placeholder === 'string' ? placeholder : ''}
        value={value}
        onChange={e => {
          let val = e.target.value;
          if (type === 'number') {
            val = parseFloat(val);
            if (isNaN(val)) val = '';
          }
          onChange(val);
        }}
        style={{
          width: '100%', padding: '8px 12px', border: '1px solid #d1d5db',
          borderRadius: '6px', fontSize: '14px', outline: 'none',
          background: '#fff',
        }}
      />
    )}
    {hint && <div style={{ color: '#6b7280', fontSize: '12.5px', marginTop: '4px', lineHeight: 1.4 }}>{hint}</div>}
  </div>
);

const Toggle = ({ label, hint, value, onChange }) => (
  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', padding: '12px', background: '#f9fafb', borderRadius: '8px', border: '1px solid #e5e7eb' }}>
    <div>
      <div style={{ fontSize: '14px', fontWeight: 600, color: '#1f2937' }}>{label}</div>
      {hint && <div style={{ fontSize: '12.5px', color: '#6b7280', marginTop: '4px', lineHeight: 1.4 }}>{hint}</div>}
    </div>
    <button
      onClick={() => onChange(!value)}
      style={{
        width: '44px', height: '24px', borderRadius: '12px', border: 'none',
        background: value ? '#16a34a' : '#d1d5db', cursor: 'pointer',
        position: 'relative', transition: 'background 0.2s', flexShrink: 0
      }}
    >
      <div style={{
        width: '18px', height: '18px', borderRadius: '50%', background: '#fff',
        position: 'absolute', top: '3px',
        left: value ? '23px' : '3px', transition: 'left 0.2s',
        boxShadow: '0 1px 2px rgba(0,0,0,0.1)'
      }} />
    </button>
  </div>
);

const SectionCard = ({ title, description, icon, isExpanded, onToggle, onSave, hasChanges, children }) => (
  <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: '8px', marginBottom: '16px', overflow: 'hidden', boxShadow: '0 2px 8px rgba(0,0,0,0.02)' }}>
    <div 
      onClick={onToggle}
      style={{ 
        padding: '18px 20px', 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'space-between', 
        cursor: 'pointer',
        background: isExpanded ? '#f9fafb' : '#fff',
        borderBottom: isExpanded ? '1px solid #e5e7eb' : 'none'
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        <div style={{ padding: '8px', background: '#eaf1fa', color: '#083a7d', borderRadius: '8px' }}>
          <HrmsIcon name={icon} size={20} />
        </div>
        <div>
          <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 600, color: '#1f2937' }}>{title}</h3>
          <p style={{ margin: '4px 0 0 0', fontSize: '12px', color: '#6b7280' }}>{description}</p>
        </div>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        {hasChanges && (
          <span style={{ fontSize: '12px', color: '#d97706', fontWeight: 500, display: 'flex', alignItems: 'center', gap: '4px' }}>
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#f59e0b', display: 'inline-block' }}></span>
            Unsaved changes
          </span>
        )}
        {hasChanges && onSave && (
          <button
            onClick={(e) => { e.stopPropagation(); onSave(); }}
            className="hrms-btn-sm"
            style={{ background: '#083a7d', color: '#fff', border: 'none', padding: '6px 12px', borderRadius: '4px' }}
          >
            Save Section
          </button>
        )}
        <HrmsIcon name={isExpanded ? 'chevronDown' : 'chevronRight'} size={18} color="#9ca3af" />
      </div>
    </div>
    {isExpanded && (
      <div style={{ padding: '20px' }}>
        {children}
      </div>
    )}
  </div>
);

export default function HrmsSettings({ employees = [] }) {
  const { config, save } = useHrmsConfig();
  const [expandedSection, setExpandedSection] = useState('attendance');
  const [saving, setSaving] = useState(false);
  
  const [form, setForm] = useState({
    // Attendance
    workingDaysPerMonth: config?.calendarPolicy?.workingDaysPerMonth ?? 26,
    gracePeriodMinutes: config?.calendarPolicy?.gracePeriodMinutes ?? 15,
    halfDayThresholdHours: config?.calendarPolicy?.halfDayThresholdHours ?? 4,
    lateMarkThresholdMinutes: config?.calendarPolicy?.lateMarkThresholdMinutes ?? 30,
    autoCheckoutTime: config?.calendarPolicy?.autoCheckoutTime ?? '22:00',
    allowManualWebPunch: config?.allowManualWebPunch ?? config?.calendarPolicy?.allowManualWebPunch ?? false,
    geofenceRadiusMeters: config?.calendarPolicy?.geofenceRadiusMeters ?? 50,
    
    // Leave
    clQuota: config?.leavePolicy?.clQuota ?? 12,
    slQuota: config?.leavePolicy?.slQuota ?? 6,
    elQuota: config?.leavePolicy?.elQuota ?? 15,
    carryForwardRules: config?.leavePolicy?.carryForwardRules ?? 'EL only',
    encashmentPolicy: config?.leavePolicy?.encashmentPolicy ?? 'On Exit',
    lopDivisor: config?.leavePolicy?.lopDivisor ?? 26,
    // OFF until HR turns it on: it changes what staff are paid. (The old "zeroLeaveBonusActive" switch looked the same but payroll never read it.)
    unusedLeavePayActive: config?.leavePolicy?.unusedLeavePayActive ?? false,
    sandwichRuleActive: config?.leavePolicy?.sandwichRuleActive ?? true,
    maxConsecutiveLeaves: config?.leavePolicy?.maxConsecutiveLeaves ?? 5,
    leaveApprovalChain: config?.leavePolicy?.leaveApprovalChain ?? 'Manager -> HR',

    // Payroll
    salaryCycleDay: config?.salaryPolicy?.salaryCycleDay ?? 1,
    minimumSalaryINR: config?.salaryPolicy?.minimumSalary ?? 32000,
    pfContributionPercent: config?.salaryPolicy?.pfContributionPercent ?? 12,
    esiThresholdINR: config?.salaryPolicy?.esiThresholdINR ?? 21000,
    professionalTaxSlab: config?.salaryPolicy?.professionalTaxSlab ?? 'Standard',
    tdsRules: config?.salaryPolicy?.tdsRules ?? 'Old Regime',
    bonusPolicy: config?.salaryPolicy?.bonusPolicy ?? 'Performance Based',
    overtimeMultiplier: config?.salaryPolicy?.overtimeMultiplier ?? 1.5,

    // Lifecycle
    probationDays: config?.lifecycleRules?.probationDays ?? 90,
    appraisalIntervalMonths: config?.lifecycleRules?.appraisalIntervalMonths ?? 12,
    noticePeriodDays: config?.exitPolicy?.noticePeriodDays ?? 60,
    bgvRequired: config?.lifecycleRules?.bgvRequired ?? true,
    docChecklist: config?.lifecycleRules?.docChecklist ?? 'ID, Address, Pan, Bank',
    confirmationAutoTrigger: config?.lifecycleRules?.confirmationAutoTrigger ?? true,

    // Asset & Compliance
    assetPenaltyCapPercent: config?.salaryPolicy?.assetPenaltyCapPercent ?? 50,
    assetDepreciationRate: config?.assetPolicy?.assetDepreciationRate ?? 10,
    annualAuditReminder: config?.assetPolicy?.annualAuditReminder ?? true,
    insuranceCoverage: config?.assetPolicy?.insuranceCoverage ?? true,

    // Notifications
    notifyLateArrivals: config?.notifications?.notifyLateArrivals ?? true,
    notifyAbsent: config?.notifications?.notifyAbsent ?? true,
    notifyLeaveApprovals: config?.notifications?.notifyLeaveApprovals ?? true,
    notifyPayroll: config?.notifications?.notifyPayroll ?? true,
    notifyDocExpiry: config?.notifications?.notifyDocExpiry ?? true,
  });

  const [initialForm, setInitialForm] = useState(form);
  const [showResetModal, setShowResetModal] = useState(false);

  // Sync form when config loads
  useEffect(() => {
    if (config) {
      const loadedForm = {
        workingDaysPerMonth: config?.calendarPolicy?.workingDaysPerMonth ?? form.workingDaysPerMonth,
        gracePeriodMinutes: config?.calendarPolicy?.gracePeriodMinutes ?? form.gracePeriodMinutes,
        halfDayThresholdHours: config?.calendarPolicy?.halfDayThresholdHours ?? form.halfDayThresholdHours,
        lateMarkThresholdMinutes: config?.calendarPolicy?.lateMarkThresholdMinutes ?? form.lateMarkThresholdMinutes,
        autoCheckoutTime: config?.calendarPolicy?.autoCheckoutTime ?? form.autoCheckoutTime,
        allowManualWebPunch: config?.allowManualWebPunch ?? config?.calendarPolicy?.allowManualWebPunch ?? form.allowManualWebPunch,
        geofenceRadiusMeters: config?.calendarPolicy?.geofenceRadiusMeters ?? form.geofenceRadiusMeters,
        
        clQuota: config?.leavePolicy?.clQuota ?? form.clQuota,
        slQuota: config?.leavePolicy?.slQuota ?? form.slQuota,
        elQuota: config?.leavePolicy?.elQuota ?? form.elQuota,
        carryForwardRules: config?.leavePolicy?.carryForwardRules ?? form.carryForwardRules,
        encashmentPolicy: config?.leavePolicy?.encashmentPolicy ?? form.encashmentPolicy,
        lopDivisor: config?.leavePolicy?.lopDivisor ?? form.lopDivisor,
        unusedLeavePayActive: config?.leavePolicy?.unusedLeavePayActive ?? form.unusedLeavePayActive,
        sandwichRuleActive: config?.leavePolicy?.sandwichRuleActive ?? form.sandwichRuleActive,
        maxConsecutiveLeaves: config?.leavePolicy?.maxConsecutiveLeaves ?? form.maxConsecutiveLeaves,
        leaveApprovalChain: config?.leavePolicy?.leaveApprovalChain ?? form.leaveApprovalChain,

        salaryCycleDay: config?.salaryPolicy?.salaryCycleDay ?? form.salaryCycleDay,
        minimumSalaryINR: config?.salaryPolicy?.minimumSalary ?? form.minimumSalaryINR,
        pfContributionPercent: config?.salaryPolicy?.pfContributionPercent ?? form.pfContributionPercent,
        esiThresholdINR: config?.salaryPolicy?.esiThresholdINR ?? form.esiThresholdINR,
        professionalTaxSlab: config?.salaryPolicy?.professionalTaxSlab ?? form.professionalTaxSlab,
        tdsRules: config?.salaryPolicy?.tdsRules ?? form.tdsRules,
        bonusPolicy: config?.salaryPolicy?.bonusPolicy ?? form.bonusPolicy,
        overtimeMultiplier: config?.salaryPolicy?.overtimeMultiplier ?? form.overtimeMultiplier,

        probationDays: config?.lifecycleRules?.probationDays ?? form.probationDays,
        noticePeriodDays: config?.exitPolicy?.noticePeriodDays ?? form.noticePeriodDays,
        bgvRequired: config?.lifecycleRules?.bgvRequired ?? form.bgvRequired,
        docChecklist: config?.lifecycleRules?.docChecklist ?? form.docChecklist,
        confirmationAutoTrigger: config?.lifecycleRules?.confirmationAutoTrigger ?? form.confirmationAutoTrigger,

        assetPenaltyCapPercent: config?.salaryPolicy?.assetPenaltyCapPercent ?? form.assetPenaltyCapPercent,
        assetDepreciationRate: config?.assetPolicy?.assetDepreciationRate ?? form.assetDepreciationRate,
        annualAuditReminder: config?.assetPolicy?.annualAuditReminder ?? form.annualAuditReminder,
        insuranceCoverage: config?.assetPolicy?.insuranceCoverage ?? form.insuranceCoverage,

        notifyLateArrivals: config?.notifications?.notifyLateArrivals ?? form.notifyLateArrivals,
        notifyAbsent: config?.notifications?.notifyAbsent ?? form.notifyAbsent,
        notifyLeaveApprovals: config?.notifications?.notifyLeaveApprovals ?? form.notifyLeaveApprovals,
        notifyPayroll: config?.notifications?.notifyPayroll ?? form.notifyPayroll,
        notifyDocExpiry: config?.notifications?.notifyDocExpiry ?? form.notifyDocExpiry,
      };
      setForm(loadedForm);
      setInitialForm(loadedForm);
    }
  }, [config]);

  const hasUnsavedChanges = (sectionKeys) => {
    return sectionKeys.some(key => form[key] !== initialForm[key]);
  };

  const isGlobalDirty = useMemo(() => {
    return Object.keys(form).some(k => form[k] !== initialForm[k]);
  }, [form, initialForm]);

  const handleGlobalSave = async () => {
    try {
      setSaving(true);
      await save({
        // Emergency Web Mode is read from the top-level flag (the dashboard card writes it). Write it here only when this
        // toggle was changed, so saving some other setting cannot put back a stale value over HR's dashboard switch.
        ...(form.allowManualWebPunch !== initialForm.allowManualWebPunch ? { allowManualWebPunch: form.allowManualWebPunch } : {}),
        calendarPolicy: {
          workingDaysPerMonth: form.workingDaysPerMonth,
          gracePeriodMinutes: form.gracePeriodMinutes,
          halfDayThresholdHours: form.halfDayThresholdHours,
          lateMarkThresholdMinutes: form.lateMarkThresholdMinutes,
          autoCheckoutTime: form.autoCheckoutTime,
          allowManualWebPunch: form.allowManualWebPunch,
          geofenceRadiusMeters: form.geofenceRadiusMeters,
        },
        leavePolicy: { 
          clQuota: form.clQuota,
          slQuota: form.slQuota,
          elQuota: form.elQuota,
          carryForwardRules: form.carryForwardRules,
          encashmentPolicy: form.encashmentPolicy,
          lopDivisor: form.lopDivisor, 
          unusedLeavePayActive: form.unusedLeavePayActive,
          sandwichRuleActive: form.sandwichRuleActive,
          maxConsecutiveLeaves: form.maxConsecutiveLeaves,
          leaveApprovalChain: form.leaveApprovalChain
        },
        exitPolicy: { noticePeriodDays: form.noticePeriodDays },
        lifecycleRules: {
          probationDays: form.probationDays,
          appraisalIntervalMonths: Number(form.appraisalIntervalMonths) || 12,
          bgvRequired: form.bgvRequired,
          docChecklist: form.docChecklist,
          confirmationAutoTrigger: form.confirmationAutoTrigger
        },
        salaryPolicy: { 
          salaryCycleDay: form.salaryCycleDay,
          minimumSalary: form.minimumSalaryINR,
          pfContributionPercent: form.pfContributionPercent,
          esiThresholdINR: form.esiThresholdINR,
          professionalTaxSlab: form.professionalTaxSlab,
          tdsRules: form.tdsRules,
          bonusPolicy: form.bonusPolicy,
          overtimeMultiplier: form.overtimeMultiplier,
          assetPenaltyCapPercent: form.assetPenaltyCapPercent, 
        },
        assetPolicy: {
          assetDepreciationRate: form.assetDepreciationRate,
          annualAuditReminder: form.annualAuditReminder,
          insuranceCoverage: form.insuranceCoverage
        },
        notifications: {
          notifyLateArrivals: form.notifyLateArrivals,
          notifyAbsent: form.notifyAbsent,
          notifyLeaveApprovals: form.notifyLeaveApprovals,
          notifyPayroll: form.notifyPayroll,
          notifyDocExpiry: form.notifyDocExpiry
        }
      });
      setInitialForm(form);
      toast.success('Settings saved successfully');
    } catch (error) {
      console.error(error);
      toast.error('Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  // Real client-side export of the current saved config — same "download a
  // blob" pattern already used for CSV export elsewhere, just JSON here since
  // settings are a nested object, not a table.
  const handleExportSettings = () => {
    const blob = new Blob([JSON.stringify(config, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hrms-settings-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Settings exported');
  };

  const handleReset = () => {
    const defaults = {
      workingDaysPerMonth: 26, gracePeriodMinutes: 15, halfDayThresholdHours: 4,
      lateMarkThresholdMinutes: 30, autoCheckoutTime: '22:00', allowManualWebPunch: false,
      geofenceRadiusMeters: 50, clQuota: 12, slQuota: 6, elQuota: 15,
      carryForwardRules: 'EL only', encashmentPolicy: 'On Exit', lopDivisor: 26,
      unusedLeavePayActive: false, sandwichRuleActive: true, maxConsecutiveLeaves: 5,
      leaveApprovalChain: 'Manager -> HR', salaryCycleDay: 1, minimumSalaryINR: 32000,
      pfContributionPercent: 12, esiThresholdINR: 21000, professionalTaxSlab: 'Standard',
      tdsRules: 'Old Regime', bonusPolicy: 'Performance Based', overtimeMultiplier: 1.5,
      probationDays: 90, noticePeriodDays: 60, appraisalIntervalMonths: 12, bgvRequired: true,
      docChecklist: 'ID, Address, Pan, Bank', confirmationAutoTrigger: true,
      assetPenaltyCapPercent: 50, assetDepreciationRate: 10, annualAuditReminder: true,
      insuranceCoverage: true, notifyLateArrivals: true, notifyAbsent: true,
      notifyLeaveApprovals: true, notifyPayroll: true, notifyDocExpiry: true,
    };
    setForm(defaults);
    setShowResetModal(false);
    toast.success('Settings reset to defaults. Remember to save changes.');
  };

  const set = (key, val) => setForm(prev => ({ ...prev, [key]: val }));

  return (
    <div className="hrms-settings-container" style={{ paddingBottom: '80px', maxWidth: '900px', margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: 700, margin: '0 0 8px 0', color: '#1f2937' }}>Policy Rules & Settings</h1>
          <p style={{ color: '#6b7280', margin: 0, fontSize: '14px', lineHeight: 1.5 }}>
            The company rules for attendance, leave, payroll and emails. Open a section, change what you need, then press <strong>Save All Policies</strong> at the bottom.
          </p>
        </div>
        {isGlobalDirty && (
          <div style={{ background: '#fffbeb', border: '1px solid #f59e0b', padding: '8px 16px', borderRadius: '6px', color: '#b45309', fontSize: '13px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.05)' }}>
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#f59e0b', display: 'inline-block' }}></span>
            You have unsaved changes
          </div>
        )}
      </div>

      <SectionCard 
        title="Attendance & Time Policy" 
        description="Working hours, grace periods, geofencing and web punch"
        icon="clock"
        isExpanded={expandedSection === 'attendance'}
        onToggle={() => setExpandedSection(expandedSection === 'attendance' ? '' : 'attendance')}
        hasChanges={hasUnsavedChanges(['workingDaysPerMonth', 'gracePeriodMinutes', 'halfDayThresholdHours', 'lateMarkThresholdMinutes', 'autoCheckoutTime', 'allowManualWebPunch', 'geofenceRadiusMeters'])}
        onSave={handleGlobalSave}
      >
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '4px 24px' }}>
          <Field label="Working Days / Month" hint="Standard: 26 days" min={20} max={31} value={form.workingDaysPerMonth} onChange={v => set('workingDaysPerMonth', v)} />
          <Field label="Grace time (minutes)" hint="Arriving this late is still counted on time" min={0} max={60} value={form.gracePeriodMinutes} onChange={v => set('gracePeriodMinutes', v)} />
          <Field label="Half day if worked less than (hours)" hint="Below this many hours the day counts as a half day" min={1} max={12} value={form.halfDayThresholdHours} onChange={v => set('halfDayThresholdHours', v)} />
          <Field label="Mark late after (minutes)" hint="Minutes after shift start before someone is marked late" min={1} max={120} value={form.lateMarkThresholdMinutes} onChange={v => set('lateMarkThresholdMinutes', v)} />
          <Field label="Auto-checkout Time" type="time" hint="Automatic clock out" value={form.autoCheckoutTime} onChange={v => set('autoCheckoutTime', v)} />
          <Field label="Allowed distance from office (meters)" hint="How far from the office a web punch is accepted" min={10} max={5000} value={form.geofenceRadiusMeters} onChange={v => set('geofenceRadiusMeters', v)} />
        </div>
        <div style={{ marginTop: '16px' }}>
          <Toggle label="Enable Web Punch" hint="Allow clock-in via web portal (Emergency Fallback)" value={form.allowManualWebPunch} onChange={v => set('allowManualWebPunch', v)} />
        </div>
      </SectionCard>

      <SectionCard 
        title="Leave Policy" 
        description="Quotas, carry forward rules, LOP and approvals"
        icon="calendar"
        isExpanded={expandedSection === 'leave'}
        onToggle={() => setExpandedSection(expandedSection === 'leave' ? '' : 'leave')}
        hasChanges={hasUnsavedChanges(['clQuota', 'slQuota', 'elQuota', 'carryForwardRules', 'encashmentPolicy', 'lopDivisor', 'unusedLeavePayActive', 'sandwichRuleActive', 'maxConsecutiveLeaves', 'leaveApprovalChain'])}
        onSave={handleGlobalSave}
      >
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '4px 24px' }}>
          <Field label="Annual CL Quota" hint="Casual Leaves" value={form.clQuota} min={0} onChange={v => set('clQuota', v)} />
          <Field label="Annual SL Quota" hint="Sick Leaves" value={form.slQuota} min={0} onChange={v => set('slQuota', v)} />
          <Field label="Annual EL Quota" hint="Earned Leaves" value={form.elQuota} min={0} onChange={v => set('elQuota', v)} />
          <Field label="Max Consecutive Leaves" hint="Alert if exceeded" value={form.maxConsecutiveLeaves} min={1} onChange={v => set('maxConsecutiveLeaves', v)} />
          <Field label="Carry Forward Rules" type="select" placeholder={['None', 'EL only', 'CL & EL', 'All']} value={form.carryForwardRules} onChange={v => set('carryForwardRules', v)} />
          <Field label="Encashment Policy" type="select" placeholder={['None', 'Year End', 'On Exit']} value={form.encashmentPolicy} onChange={v => set('encashmentPolicy', v)} />
          <Field label="Leave Approval Chain" type="select" placeholder={['Manager Only', 'HR Only', 'Manager -> HR']} value={form.leaveApprovalChain} onChange={v => set('leaveApprovalChain', v)} />
          <Field label="LOP Divisor" hint="Monthly days for LOP calculation" value={form.lopDivisor} min={20} max={31} onChange={v => set('lopDivisor', v)} />
        </div>
        <div style={{ marginTop: '16px' }}>
          <Toggle label="Unused Leave Pay (27th day)" hint="Staff with no leave and no absent day in their salary cycle get 1 extra day of salary (the per-day wage set in Payroll; default base + hike ÷ LOP divisor). Added to Bonus after the cycle ends; HR can still change it before approving." value={form.unusedLeavePayActive} onChange={v => set('unusedLeavePayActive', v)} />
          <Toggle label="Sandwich Rule" hint="Weekends/holidays between leaves count as leave days" value={form.sandwichRuleActive} onChange={v => set('sandwichRuleActive', v)} />
        </div>
      </SectionCard>

      <SectionCard 
        title="Payroll & Compensation" 
        description="Salary cycles, deductions, minimum wage and taxes"
        icon="banknote"
        isExpanded={expandedSection === 'payroll'}
        onToggle={() => setExpandedSection(expandedSection === 'payroll' ? '' : 'payroll')}
        hasChanges={hasUnsavedChanges(['salaryCycleDay', 'minimumSalaryINR', 'pfContributionPercent', 'esiThresholdINR', 'professionalTaxSlab', 'tdsRules', 'bonusPolicy', 'overtimeMultiplier'])}
        onSave={handleGlobalSave}
      >
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '4px 24px' }}>
          <Field label="Salary Cycle Day" hint="Day of month salary processes" value={form.salaryCycleDay} min={1} max={28} onChange={v => set('salaryCycleDay', v)} />
          <Field label="Minimum Salary Floor (₹)" hint="Post-deduction take home floor" value={form.minimumSalaryINR} min={1000} onChange={v => set('minimumSalaryINR', v)} />
          <Field label="PF Contribution %" hint="Employee share" value={form.pfContributionPercent} min={0} max={100} step="0.5" onChange={v => set('pfContributionPercent', v)} />
          <Field label="ESI Threshold (₹)" hint="Max gross for ESI eligibility" value={form.esiThresholdINR} min={0} onChange={v => set('esiThresholdINR', v)} />
          <Field label="Professional Tax Slab" type="select" placeholder={['None', 'Standard', 'State Specific']} value={form.professionalTaxSlab} onChange={v => set('professionalTaxSlab', v)} />
          <Field label="TDS Rules" type="select" placeholder={['Old Regime', 'New Regime']} value={form.tdsRules} onChange={v => set('tdsRules', v)} />
          <Field label="Bonus Policy" type="select" placeholder={['None', 'Performance Based', 'Fixed Annual']} value={form.bonusPolicy} onChange={v => set('bonusPolicy', v)} />
          <Field label="Overtime Multiplier" hint="Multiplier of hourly rate" value={form.overtimeMultiplier} min={1} step="0.1" onChange={v => set('overtimeMultiplier', v)} />
        </div>
      </SectionCard>

      <SectionCard 
        title="Employee Lifecycle" 
        description="Onboarding, probation, confirmation and exit processes"
        icon="lifecycle"
        isExpanded={expandedSection === 'lifecycle'}
        onToggle={() => setExpandedSection(expandedSection === 'lifecycle' ? '' : 'lifecycle')}
        hasChanges={hasUnsavedChanges(['probationDays', 'appraisalIntervalMonths', 'noticePeriodDays', 'bgvRequired', 'docChecklist', 'confirmationAutoTrigger'])}
        onSave={handleGlobalSave}
      >
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '4px 24px' }}>
          <Field label="Probation Period (Days)" value={form.probationDays} min={0} max={365} onChange={v => set('probationDays', v)} />
          <Field label="Notice Period (Days)" value={form.noticePeriodDays} min={0} max={180} onChange={v => set('noticePeriodDays', v)} />
          <Field label="Appraisal Interval (Months)" value={form.appraisalIntervalMonths} min={1} max={24} onChange={v => set('appraisalIntervalMonths', v)} />
          <Field label="Document Checklist" type="text" hint="Comma separated requirements" value={form.docChecklist} onChange={v => set('docChecklist', v)} />
        </div>
        <div style={{ marginTop: '16px' }}>
          <Toggle label="Require Background Verification" hint="Candidates must pass BGV before the offer letter" value={form.bgvRequired} onChange={v => set('bgvRequired', v)} />
          <Toggle label="Auto-trigger Confirmation" hint="Alert HR when probation ends" value={form.confirmationAutoTrigger} onChange={v => set('confirmationAutoTrigger', v)} />
        </div>
      </SectionCard>

      <SectionCard 
        title="Asset & Compliance" 
        description="Asset management, depreciation and insurance policies"
        icon="shieldCheck"
        isExpanded={expandedSection === 'asset'}
        onToggle={() => setExpandedSection(expandedSection === 'asset' ? '' : 'asset')}
        hasChanges={hasUnsavedChanges(['assetPenaltyCapPercent', 'assetDepreciationRate', 'annualAuditReminder', 'insuranceCoverage'])}
        onSave={handleGlobalSave}
      >
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '4px 24px' }}>
          <Field label="Asset Penalty Cap (%)" hint="Max % of net salary deductible" value={form.assetPenaltyCapPercent} min={0} max={100} onChange={v => set('assetPenaltyCapPercent', v)} />
          <Field label="Asset Depreciation Rate (%)" hint="Annual depreciation percentage" value={form.assetDepreciationRate} min={0} max={100} onChange={v => set('assetDepreciationRate', v)} />
        </div>
        <div style={{ marginTop: '16px' }}>
          <Toggle label="Annual Audit Reminders" hint="Notify for yearly asset auditing" value={form.annualAuditReminder} onChange={v => set('annualAuditReminder', v)} />
          <Toggle label="Corporate Insurance Coverage" hint="Active policy enrollment for staff" value={form.insuranceCoverage} onChange={v => set('insuranceCoverage', v)} />
        </div>
      </SectionCard>

      <SectionCard 
        title="Notification Preferences" 
        description="System alerts and email notifications"
        icon="messageCircle"
        isExpanded={expandedSection === 'notifications'}
        onToggle={() => setExpandedSection(expandedSection === 'notifications' ? '' : 'notifications')}
        hasChanges={hasUnsavedChanges(['notifyLateArrivals', 'notifyAbsent', 'notifyLeaveApprovals', 'notifyPayroll', 'notifyDocExpiry'])}
        onSave={handleGlobalSave}
      >
        <Toggle label="Late Arrivals Alert" value={form.notifyLateArrivals} onChange={v => set('notifyLateArrivals', v)} />
        <Toggle label="Absent Employees Report" value={form.notifyAbsent} onChange={v => set('notifyAbsent', v)} />
        <Toggle label="Leave Approval Notifications" value={form.notifyLeaveApprovals} onChange={v => set('notifyLeaveApprovals', v)} />
        <Toggle label="Payroll Processing Alerts" value={form.notifyPayroll} onChange={v => set('notifyPayroll', v)} />
        <Toggle label="Document Expiry Warning" value={form.notifyDocExpiry} onChange={v => set('notifyDocExpiry', v)} />
      </SectionCard>

      <SectionCard
        title="Payslip email and PDF"
        description="The email (and attached payslip PDF) employees get when you send a payslip"
        icon="mail"
        isExpanded={expandedSection === 'payslipMail'}
        onToggle={() => setExpandedSection(expandedSection === 'payslipMail' ? '' : 'payslipMail')}
      >
        <PayslipTemplateCard embedded />
      </SectionCard>

      <SectionCard
        title="Reporting hierarchy"
        description="Who reports to whom. Each change saves straight away and shows on the organization chart."
        icon="sitemap"
        isExpanded={expandedSection === 'hierarchy'}
        onToggle={() => setExpandedSection(expandedSection === 'hierarchy' ? '' : 'hierarchy')}
      >
        <ReportingHierarchyEditor />
      </SectionCard>

      {/* Danger Zone */}
      <div style={{ border: '1px solid #fecaca', background: '#fef2f2', borderRadius: '8px', padding: '20px', marginTop: '32px' }}>
        <h3 style={{ margin: '0 0 8px 0', fontSize: '16px', fontWeight: 600, color: '#dc2626', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <HrmsIcon name="warning" size={20} />
          Danger Zone
        </h3>
        <p style={{ margin: '0 0 16px 0', fontSize: '13px', color: '#991b1b' }}>
          Irreversible actions related to core HRMS policies and data.
        </p>
        <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
          <button 
            onClick={() => setShowResetModal(true)}
            style={{ background: '#fff', border: '1px solid #dc2626', color: '#dc2626', padding: '8px 16px', borderRadius: '6px', fontSize: '13px', fontWeight: 600, cursor: 'pointer', transition: 'all 0.2s' }}
            onMouseOver={e => e.target.style.background = '#fee2e2'}
            onMouseOut={e => e.target.style.background = '#fff'}
          >
            Reset to Defaults
          </button>
          <button
            onClick={handleExportSettings}
            style={{ background: '#fff', border: '1px solid #d1d5db', color: '#4b5563', padding: '8px 16px', borderRadius: '6px', fontSize: '13px', fontWeight: 600, cursor: 'pointer' }}
          >
            Export Settings Data
          </button>
        </div>
      </div>

      {/* Floating Save Bar */}
      {isGlobalDirty && (
        <div style={{ position: 'fixed', bottom: 0, left: 0, right: 0, background: '#fff', borderTop: '1px solid #e5e7eb', padding: '16px 24px', display: 'flex', justifyContent: 'center', gap: '16px', boxShadow: '0 -4px 12px rgba(0,0,0,0.05)', zIndex: 100 }}>
          <button
            onClick={() => { setForm(initialForm); toast.success('Changes discarded'); }}
            style={{ background: '#f3f4f6', color: '#4b5563', border: 'none', padding: '10px 24px', borderRadius: '6px', fontWeight: 600, fontSize: '14px', cursor: 'pointer' }}
          >
            Discard Changes
          </button>
          <button
            onClick={handleGlobalSave}
            disabled={saving}
            style={{
              background: saving ? '#9ca3af' : '#083a7d', color: '#fff',
              border: 'none', padding: '10px 32px', borderRadius: '6px',
              fontWeight: 700, fontSize: '14px', cursor: saving ? 'wait' : 'pointer',
              display: 'flex', alignItems: 'center', gap: '8px', boxShadow: '0 2px 4px rgba(30,64,175,0.3)'
            }}
          >
            {saving ? 'Saving Policies...' : 'Save All Policies'}
          </button>
        </div>
      )}

      {/* Reset Confirmation Modal */}
      {showResetModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 200 }}>
          <div style={{ background: '#fff', padding: '24px', borderRadius: '12px', width: '100%', maxWidth: '400px', boxShadow: '0 10px 25px rgba(0,0,0,0.1)' }}>
            <h3 style={{ margin: '0 0 12px 0', fontSize: '18px', color: '#1f2937' }}>Reset to Defaults?</h3>
            <p style={{ margin: '0 0 24px 0', fontSize: '14px', color: '#6b7280', lineHeight: '1.5' }}>
              This will overwrite all your configured policies with standard factory defaults. You must click "Save" afterwards to apply these changes. Are you sure?
            </p>
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
              <button 
                onClick={() => setShowResetModal(false)}
                style={{ background: '#f3f4f6', border: 'none', color: '#4b5563', padding: '8px 16px', borderRadius: '6px', fontWeight: 600, cursor: 'pointer' }}
              >
                Cancel
              </button>
              <button 
                onClick={handleReset}
                style={{ background: '#dc2626', border: 'none', color: '#fff', padding: '8px 16px', borderRadius: '6px', fontWeight: 600, cursor: 'pointer' }}
              >
                Yes, Reset All
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
