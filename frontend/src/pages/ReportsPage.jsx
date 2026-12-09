// import { useState, useEffect } from 'react';
// import { incidentsAPI } from '../api/client';
// import { exportIncidentPDF, exportIncidentsCSV } from '../utils/exportUtils';
// import { FileText, Download, Filter, Calendar, Shield, Users, FileSpreadsheet } from 'lucide-react';

// export default function ReportsPage() {
//   const [incidents, setIncidents] = useState([]);
//   const [loading, setLoading] = useState(true);
//   const [reportType, setReportType] = useState('incident'); // incident, weekly, monthly, analyst
//   const [selectedAnalyst, setSelectedAnalyst] = useState('ALL');
//   const [selectedSeverity, setSelectedSeverity] = useState('ALL');

//   useEffect(() => {
//     let isMounted = true;
//     const loadData = async () => {
//       try {
//         const res = await incidentsAPI.getAll();
//         if (isMounted) setIncidents(res.data || []);
//       } catch (err) {
//         console.error('Failed to load incidents for reports:', err);
//       } finally {
//         if (isMounted) setLoading(false);
//       }
//     };
//     loadData();
//     return () => { isMounted = false; };
//   }, []);

//   const filteredIncidents = incidents.filter(i => {
//     if (selectedSeverity !== 'ALL' && i.severity !== selectedSeverity) return false;
//     if (selectedAnalyst !== 'ALL' && i.assignedTo !== selectedAnalyst) return false;
//     return true;
//   });

//   const handleExportPDF = () => {
//     if (filteredIncidents.length === 0) return alert('No incidents match the selected report filter.');
//     exportIncidentPDF(filteredIncidents[0]);
//   };

//   const handleExportCSV = () => {
//     if (filteredIncidents.length === 0) return alert('No incidents match the selected report filter.');
//     exportIncidentsCSV(filteredIncidents);
//   };

//   if (loading) {
//     return (
//       <div className="page-container">
//         <div className="loading-spinner">
//           <div className="spinner" />
//         </div>
//       </div>
//     );
//   }

//   return (
//     <div className="page-container">
//       <div className="page-header" style={{ marginBottom: 'var(--space-6)' }}>
//         <h1>Reports & Export Center</h1>
//         <p>Generate, filter, and export executive incident reports, weekly summaries, and analyst performance metrics</p>
//       </div>

//       {/* Report Type Selector Tabs */}
//       <div style={{ display: 'flex', gap: '8px', marginBottom: 'var(--space-6)' }}>
//         {[
//           { id: 'incident', label: 'Incident Summaries', icon: FileText },
//           { id: 'weekly', label: 'Weekly SOC Report', icon: Calendar },
//           { id: 'monthly', label: 'Monthly Executive Overview', icon: Shield },
//           { id: 'analyst', label: 'Analyst Performance Report', icon: Users },
//         ].map(({ id, label, icon: Icon }) => (
//           <button
//             key={id}
//             onClick={() => setReportType(id)}
//             className={`btn ${reportType === id ? 'btn-primary' : 'btn-secondary'}`}
//             style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
//           >
//             <Icon size={16} /> {label}
//           </button>
//         ))}
//       </div>

//       {/* Filters Toolbar */}
//       <div className="card" style={{ marginBottom: 'var(--space-6)', padding: '16px' }}>
//         <div style={{ display: 'flex', gap: '16px', alignItems: 'center', flexWrap: 'wrap' }}>
//           <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
//             <Filter size={16} style={{ color: '#60a5fa' }} />
//             <span style={{ fontSize: '13px', fontWeight: 600, color: '#f8fafc' }}>Report Filters:</span>
//           </div>

//           <select
//             value={selectedSeverity}
//             onChange={(e) => setSelectedSeverity(e.target.value)}
//             className="form-select"
//             style={{ width: 'auto', padding: '6px 32px 6px 12px', fontSize: '13px' }}
//           >
//             <option value="ALL">All Severities</option>
//             <option value="CRITICAL">Critical Only</option>
//             <option value="HIGH">High Only</option>
//             <option value="MEDIUM">Medium Only</option>
//             <option value="LOW">Low Only</option>
//           </select>

//           <select
//             value={selectedAnalyst}
//             onChange={(e) => setSelectedAnalyst(e.target.value)}
//             className="form-select"
//             style={{ width: 'auto', padding: '6px 32px 6px 12px', fontSize: '13px' }}
//           >
//             <option value="ALL">All Assigned Analysts</option>
//             {Array.from(new Set(incidents.map(i => i.assignedTo).filter(Boolean))).map(analyst => (
//               <option key={analyst} value={analyst}>{analyst}</option>
//             ))}
//           </select>

//           <div style={{ marginLeft: 'auto', display: 'flex', gap: '10px' }}>
//             <button className="btn btn-secondary btn-sm" onClick={handleExportCSV}>
//               <FileSpreadsheet size={14} /> Export CSV / Excel
//             </button>
//             <button className="btn btn-primary btn-sm" onClick={handleExportPDF}>
//               <Download size={14} /> Download PDF Report
//             </button>
//           </div>
//         </div>
//       </div>

//       {/* Report Records Table */}
//       <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
//         <div style={{ padding: '16px', borderBottom: '1px solid var(--color-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
//           <span style={{ fontWeight: 700, fontSize: '14px', color: '#f8fafc' }}>
//             Matching Report Records ({filteredIncidents.length})
//           </span>
//           <span style={{ fontSize: '12px', color: '#64748b' }}>
//             Report Format: {reportType.toUpperCase()}
//           </span>
//         </div>

//         <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
//           <thead>
//             <tr style={{ borderBottom: '1px solid var(--color-border)', backgroundColor: 'rgba(15, 23, 42, 0.6)' }}>
//               <th style={{ padding: '14px 16px', fontSize: '12px', color: '#94a3b8' }}>INCIDENT</th>
//               <th style={{ padding: '14px 16px', fontSize: '12px', color: '#94a3b8' }}>SEVERITY</th>
//               <th style={{ padding: '14px 16px', fontSize: '12px', color: '#94a3b8' }}>STATUS</th>
//               <th style={{ padding: '14px 16px', fontSize: '12px', color: '#94a3b8' }}>ASSIGNED TO</th>
//               <th style={{ padding: '14px 16px', fontSize: '12px', color: '#94a3b8' }}>RISK SCORE</th>
//               <th style={{ padding: '14px 16px', fontSize: '12px', color: '#94a3b8', textAlign: 'right' }}>EXPORT</th>
//             </tr>
//           </thead>
//           <tbody>
//             {filteredIncidents.length === 0 ? (
//               <tr>
//                 <td colSpan={6} style={{ padding: '32px', textAlign: 'center', color: '#64748b' }}>
//                   No incidents match the active report criteria.
//                 </td>
//               </tr>
//             ) : (
//               filteredIncidents.map((i) => (
//                 <tr key={i.id} style={{ borderBottom: '1px solid var(--color-border)' }}>
//                   <td style={{ padding: '14px 16px', fontWeight: 600, color: '#f8fafc', fontSize: '13px' }}>{i.title}</td>
//                   <td style={{ padding: '14px 16px', fontSize: '12px' }}>
//                     <span style={{
//                       padding: '2px 8px',
//                       borderRadius: '4px',
//                       fontWeight: 700,
//                       backgroundColor: i.severity === 'CRITICAL' ? 'rgba(239, 68, 68, 0.2)' : 'rgba(249, 115, 22, 0.2)',
//                       color: i.severity === 'CRITICAL' ? '#ef4444' : '#f97316'
//                     }}>
//                       {i.severity}
//                     </span>
//                   </td>
//                   <td style={{ padding: '14px 16px', fontSize: '12px', color: '#60a5fa' }}>{i.status}</td>
//                   <td style={{ padding: '14px 16px', fontSize: '13px', color: '#cbd5e1' }}>{i.assignedTo || 'Unassigned'}</td>
//                   <td style={{ padding: '14px 16px', fontWeight: 700, color: i.riskScore >= 70 ? '#ef4444' : '#3b82f6' }}>{i.riskScore}</td>
//                   <td style={{ padding: '14px 16px', textAlign: 'right' }}>
//                     <button className="btn btn-secondary btn-sm" onClick={() => exportIncidentPDF(i)} style={{ padding: '4px 8px', fontSize: '11px' }}>
//                       <Download size={12} /> PDF
//                     </button>
//                   </td>
//                 </tr>
//               ))
//             )}
//           </tbody>
//         </table>
//       </div>
//     </div>
//   );
// }








import { useState, useEffect, useMemo } from 'react';
import { incidentsAPI } from '../api/client';

import {
  exportIncidentPDF,
  exportIncidentsCSV,
  exportReportPDF,
} from '../utils/exportUtils';

import {
  FileText,
  Download,
  Filter,
  Calendar,
  Shield,
  Users,
  FileSpreadsheet,
  AlertTriangle,
  CheckCircle,
  Clock,
  Activity,
  UserX,
} from 'lucide-react';

// --------------------------------------------------
// CONSTANTS
// --------------------------------------------------

const SEVERITIES = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'];

const STATUSES = [
  'OPEN',
  'INVESTIGATING',
  'WAITING_EVIDENCE',
  'RESOLVED',
  'CLOSED',
];

const SEVERITY_COLORS = {
  CRITICAL: '#ef4444',
  HIGH: '#f97316',
  MEDIUM: '#eab308',
  LOW: '#22c55e',
};

const STATUS_LABELS = {
  OPEN: 'Open',
  INVESTIGATING: 'Investigating',
  WAITING_EVIDENCE: 'Waiting Evidence',
  RESOLVED: 'Resolved',
  CLOSED: 'Closed',
};

const formatLabel = (value) => {
  if (!value) return 'Uncategorized';

  return String(value)
    .replaceAll('_', ' ')
    .toLowerCase()
    .replace(/\b\w/g, (char) => char.toUpperCase());
};

const formatDate = (date) => {
  if (!date) return 'N/A';

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return 'N/A';

  return parsedDate.toLocaleDateString();
};

const isResolved = (incident) =>
  ['RESOLVED', 'CLOSED'].includes(
    (incident.status || '').toUpperCase()
  );

const getAverageRisk = (incidents) => {
  if (!incidents.length) return 0;

  const total = incidents.reduce(
    (sum, incident) => sum + (Number(incident.riskScore) || 0),
    0
  );

  return Math.round(total / incidents.length);
};

const getCountByValue = (incidents, field, value) =>
  incidents.filter(
    (incident) =>
      (incident[field] || '').toUpperCase() === value
  ).length;

// --------------------------------------------------
// REUSABLE COMPONENTS
// --------------------------------------------------

function StatCard({ title, value, icon: Icon, color, subtitle }) {
  return (
    <div
      className="card"
      style={{
        padding: '18px',
        minWidth: 0,
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '12px',
        }}
      >
        <span
          style={{
            color: '#94a3b8',
            fontSize: '13px',
            fontWeight: 600,
          }}
        >
          {title}
        </span>

        <Icon size={20} color={color} />
      </div>

      <div
        style={{
          fontSize: '26px',
          fontWeight: 800,
          color: '#f8fafc',
        }}
      >
        {value}
      </div>

      {subtitle && (
        <div
          style={{
            marginTop: '5px',
            fontSize: '11px',
            color: '#64748b',
          }}
        >
          {subtitle}
        </div>
      )}
    </div>
  );
}

function BreakdownCard({ title, items, emptyMessage }) {
  const total = items.reduce((sum, item) => sum + item.count, 0);

  return (
    <div className="card" style={{ padding: '18px' }}>
      <h3
        style={{
          fontSize: '14px',
          color: '#f8fafc',
          marginBottom: '16px',
        }}
      >
        {title}
      </h3>

      {items.length === 0 ? (
        <p style={{ color: '#64748b', fontSize: '13px' }}>
          {emptyMessage || 'No data available.'}
        </p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {items.map((item) => {
            const percentage = total
              ? Math.round((item.count / total) * 100)
              : 0;

            return (
              <div key={item.label}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    gap: '12px',
                    marginBottom: '6px',
                    fontSize: '12px',
                  }}
                >
                  <span style={{ color: '#cbd5e1' }}>
                    {item.label}
                  </span>

                  <span style={{ color: '#f8fafc', fontWeight: 700 }}>
                    {item.count} ({percentage}%)
                  </span>
                </div>

                <div
                  style={{
                    height: '7px',
                    borderRadius: '10px',
                    background: '#1e293b',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      height: '100%',
                      width: `${percentage}%`,
                      background: item.color || '#3b82f6',
                      borderRadius: '10px',
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// --------------------------------------------------
// MAIN REPORTS PAGE
// --------------------------------------------------

export default function ReportsPage() {
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(true);

  const [reportType, setReportType] = useState('incident');
  const [selectedAnalyst, setSelectedAnalyst] = useState('ALL');
  const [selectedSeverity, setSelectedSeverity] = useState('ALL');

  // --------------------------------------------------
  // LOAD INCIDENTS
  // --------------------------------------------------

  useEffect(() => {
    let isMounted = true;

    const loadData = async () => {
      try {
        const res = await incidentsAPI.getAll();

        if (isMounted) {
          setIncidents(Array.isArray(res.data) ? res.data : []);
        }
      } catch (err) {
        console.error('Failed to load incidents for reports:', err);
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    loadData();

    return () => {
      isMounted = false;
    };
  }, []);

  // --------------------------------------------------
  // DATE RANGES
  // --------------------------------------------------

  const now = new Date();

  const sevenDaysAgo = new Date(
    now.getTime() - 7 * 24 * 60 * 60 * 1000
  );

  const monthStart = new Date(
    now.getFullYear(),
    now.getMonth(),
    1
  );

  // --------------------------------------------------
  // REPORT-SPECIFIC INCIDENT DATA
  // --------------------------------------------------

  const reportIncidents = useMemo(() => {
    // Compute the date window inside the memo so it only recalculates
    // when the incident list or the report type changes.
    const windowEnd = new Date();
    const windowWeekStart = new Date(
      windowEnd.getTime() - 7 * 24 * 60 * 60 * 1000
    );
    const windowMonthStart = new Date(
      windowEnd.getFullYear(),
      windowEnd.getMonth(),
      1
    );
    const windowNextMonthStart = new Date(
      windowEnd.getFullYear(),
      windowEnd.getMonth() + 1,
      1
    );

    return incidents.filter((incident) => {
      if (reportType === 'weekly') {
        if (!incident.createdAt) return false;

        const created = new Date(incident.createdAt);

        return (
          !Number.isNaN(created.getTime()) &&
          created >= windowWeekStart &&
          created <= windowEnd
        );
      }

      if (reportType === 'monthly') {
        if (!incident.createdAt) return false;

        const created = new Date(incident.createdAt);

        return (
          !Number.isNaN(created.getTime()) &&
          created >= windowMonthStart &&
          created < windowNextMonthStart
        );
      }

      return true;
    });
  }, [incidents, reportType]);

  // --------------------------------------------------
  // APPLY FILTERS
  // --------------------------------------------------

  const severityFilteredIncidents = useMemo(() => {
    return reportIncidents.filter((incident) => {
      if (
        selectedSeverity !== 'ALL' &&
        (incident.severity || '').toUpperCase() !== selectedSeverity
      ) {
        return false;
      }

      return true;
    });
  }, [reportIncidents, selectedSeverity]);

  const filteredIncidents = useMemo(() => {
    return severityFilteredIncidents.filter((incident) => {
      if (
        selectedAnalyst !== 'ALL' &&
        incident.assignedTo !== selectedAnalyst
      ) {
        return false;
      }

      return true;
    });
  }, [severityFilteredIncidents, selectedAnalyst]);

  // --------------------------------------------------
  // ANALYST LIST
  // --------------------------------------------------

  const analysts = useMemo(() => {
    const analystMap = new Map();

    incidents.forEach((incident) => {
      if (incident.assignedTo) {
        analystMap.set(
          incident.assignedTo,
          incident.assignedToName || incident.assignedTo
        );
      }
    });

    return Array.from(analystMap.entries()).map(
      ([username, name]) => ({ username, name })
    );
  }, [incidents]);

  // --------------------------------------------------
  // GENERAL STATISTICS
  // --------------------------------------------------

  const totalIncidents = filteredIncidents.length;

  const resolvedIncidents = filteredIncidents.filter(isResolved);

  const pendingIncidents = filteredIncidents.filter(
    (incident) => !isResolved(incident)
  );

  const averageRisk = getAverageRisk(filteredIncidents);

  const criticalCount = getCountByValue(
    filteredIncidents,
    'severity',
    'CRITICAL'
  );

  const highCount = getCountByValue(
    filteredIncidents,
    'severity',
    'HIGH'
  );

  // --------------------------------------------------
  // SEVERITY BREAKDOWN
  // --------------------------------------------------

  const severityBreakdown = SEVERITIES.map((severity) => ({
    label: formatLabel(severity),
    count: getCountByValue(filteredIncidents, 'severity', severity),
    color: SEVERITY_COLORS[severity],
  }));

  // --------------------------------------------------
  // STATUS BREAKDOWN
  // --------------------------------------------------

  const statusBreakdown = STATUSES.map((status) => ({
    label: STATUS_LABELS[status],
    count: getCountByValue(filteredIncidents, 'status', status),
    color:
      status === 'RESOLVED' || status === 'CLOSED'
        ? '#22c55e'
        : status === 'OPEN'
          ? '#3b82f6'
          : '#eab308',
  }));

  // --------------------------------------------------
  // MONTHLY CATEGORY BREAKDOWN
  // --------------------------------------------------

  const categoryBreakdown = useMemo(() => {
    const counts = {};

    filteredIncidents.forEach((incident) => {
      const category = incident.category || 'UNCATEGORIZED';

      counts[category] = (counts[category] || 0) + 1;
    });

    return Object.entries(counts)
      .map(([category, count]) => ({
        label: formatLabel(category),
        count,
        color: '#3b82f6',
      }))
      .sort((a, b) => b.count - a.count);
  }, [filteredIncidents]);

  // --------------------------------------------------
  // ANALYST PERFORMANCE
  // --------------------------------------------------

  const analystPerformance = useMemo(() => {
    const groups = {};

    filteredIncidents.forEach((incident) => {
      if (!incident.assignedTo) return;

      const username = incident.assignedTo;

      if (!groups[username]) {
        groups[username] = {
          username,
          name: incident.assignedToName || username,
          total: 0,
          resolved: 0,
          pending: 0,
          averageRisk: 0,
          totalRisk: 0,
        };
      }

      const analyst = groups[username];

      analyst.total += 1;
      analyst.totalRisk += Number(incident.riskScore) || 0;

      if (isResolved(incident)) {
        analyst.resolved += 1;
      } else {
        analyst.pending += 1;
      }
    });

    return Object.values(groups)
      .map((analyst) => ({
        ...analyst,
        averageRisk: analyst.total
          ? Math.round(analyst.totalRisk / analyst.total)
          : 0,
      }))
      .sort((a, b) => b.total - a.total);
  }, [filteredIncidents]);

  const unassignedCount = severityFilteredIncidents.filter(
    (incident) => !incident.assignedTo
  ).length;

  const totalAssigned = analystPerformance.reduce(
    (sum, analyst) => sum + analyst.total,
    0
  );

  const totalAnalystResolved = analystPerformance.reduce(
    (sum, analyst) => sum + analyst.resolved,
    0
  );

  const totalAnalystPending = analystPerformance.reduce(
    (sum, analyst) => sum + analyst.pending,
    0
  );

  // --------------------------------------------------
  // EXPORT FUNCTIONS
  // --------------------------------------------------

  const handleExportCSV = () => {
    if (filteredIncidents.length === 0) {
      alert('No incidents match the selected report filters.');
      return;
    }

    exportIncidentsCSV(filteredIncidents);
  };

  const handleExportPDF = () => {
    if (filteredIncidents.length === 0) {
      alert('No incidents match the selected report filters.');
      return;
    }

    const titles = {
      incident: 'Incident Summary Report',
      weekly: 'Weekly SOC Report',
      monthly: 'Monthly Executive Overview',
      analyst: 'Analyst Performance Report',
    };

    let period = 'All available incidents';

    if (reportType === 'weekly') {
      period = `${sevenDaysAgo.toLocaleString()} - ${now.toLocaleString()}`;
    } else if (reportType === 'monthly') {
      period = `${monthStart.toLocaleDateString()} - ${
        new Date(
          now.getFullYear(),
          now.getMonth() + 1,
          0
        ).toLocaleDateString()
      }`;
    }

    const report = {
      reportType,
      title: titles[reportType],
      description: reportDescriptions[reportType],
      period,
      incidents: filteredIncidents,

      stats: {
        total: reportType === 'analyst' ? totalAssigned : totalIncidents,
        critical: criticalCount,
        high: highCount,
        resolved:
          reportType === 'analyst'
            ? totalAnalystResolved
            : resolvedIncidents.length,
        pending:
          reportType === 'analyst'
            ? totalAnalystPending
            : pendingIncidents.length,
        averageRisk,
      },

      severityBreakdown,
      statusBreakdown,
      categoryBreakdown,
      analystPerformance,
      unassignedCount,
    };

    exportReportPDF(report);
  };

  // --------------------------------------------------
  // LOADING STATE
  // --------------------------------------------------

  if (loading) {
    return (
      <div className="page-container">
        <div className="loading-spinner">
          <div className="spinner" />
        </div>
      </div>
    );
  }

  // --------------------------------------------------
  // REPORT TABS
  // --------------------------------------------------

  const reportTabs = [
    {
      id: 'incident',
      label: 'Incident Summaries',
      icon: FileText,
    },
    {
      id: 'weekly',
      label: 'Weekly SOC Report',
      icon: Calendar,
    },
    {
      id: 'monthly',
      label: 'Monthly Executive Overview',
      icon: Shield,
    },
    {
      id: 'analyst',
      label: 'Analyst Performance Report',
      icon: Users,
    },
  ];

  const reportTitles = {
    incident: 'Incident Summaries',
    weekly: 'Weekly SOC Report',
    monthly: 'Monthly Executive Overview',
    analyst: 'Analyst Performance Report',
  };

  const reportDescriptions = {
    incident: 'View and export incident records.',
    weekly: 'Incident activity during the last 7 days.',
    monthly: 'Executive overview for the current calendar month.',
    analyst: 'Workload and resolution statistics for assigned analysts.',
  };

  // --------------------------------------------------
  // REPORT PAGE
  // --------------------------------------------------

  return (
    <div className="page-container">

      {/* PAGE HEADER */}

      <div
        className="page-header"
        style={{ marginBottom: 'var(--space-6)' }}
      >
        <h1>Reports & Export Center</h1>

        <p>
          Generate, filter, and export executive incident reports,
          weekly summaries, and analyst performance metrics.
        </p>
      </div>

      {/* REPORT TABS */}

      <div
        style={{
          display: 'flex',
          gap: '8px',
          marginBottom: 'var(--space-6)',
          flexWrap: 'wrap',
        }}
      >
        {reportTabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => {
              setReportType(id);
              setSelectedAnalyst('ALL');
            }}
            className={`btn ${
              reportType === id ? 'btn-primary' : 'btn-secondary'
            }`}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            <Icon size={16} />
            {label}
          </button>
        ))}
      </div>

      {/* FILTER TOOLBAR */}

      <div
        className="card"
        style={{
          marginBottom: 'var(--space-6)',
          padding: '16px',
        }}
      >
        <div
          style={{
            display: 'flex',
            gap: '16px',
            alignItems: 'center',
            flexWrap: 'wrap',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            <Filter size={16} style={{ color: '#60a5fa' }} />

            <span
              style={{
                fontSize: '13px',
                fontWeight: 600,
                color: '#f8fafc',
              }}
            >
              Report Filters:
            </span>
          </div>

          <select
            value={selectedSeverity}
            onChange={(e) => setSelectedSeverity(e.target.value)}
            className="form-select"
            style={{
              width: 'auto',
              padding: '6px 32px 6px 12px',
              fontSize: '13px',
            }}
          >
            <option value="ALL">All Severities</option>
            <option value="CRITICAL">Critical Only</option>
            <option value="HIGH">High Only</option>
            <option value="MEDIUM">Medium Only</option>
            <option value="LOW">Low Only</option>
          </select>

          <select
            value={selectedAnalyst}
            onChange={(e) => setSelectedAnalyst(e.target.value)}
            className="form-select"
            style={{
              width: 'auto',
              padding: '6px 32px 6px 12px',
              fontSize: '13px',
            }}
          >
            <option value="ALL">All Assigned Analysts</option>

            {analysts.map((analyst) => (
              <option
                key={analyst.username}
                value={analyst.username}
              >
                {analyst.name}
              </option>
            ))}
          </select>

          <div
            style={{
              marginLeft: 'auto',
              display: 'flex',
              gap: '10px',
              flexWrap: 'wrap',
            }}
          >
            <button
              className="btn btn-secondary btn-sm"
              onClick={handleExportCSV}
            >
              <FileSpreadsheet size={14} />
              Export CSV
            </button>

            <button
              className="btn btn-primary btn-sm"
              onClick={handleExportPDF}
            >
              <Download size={14} />
              Download Report PDF
            </button>
          </div>
        </div>
      </div>

      {/* REPORT DESCRIPTION */}

      <div
        style={{
          marginBottom: '16px',
          color: '#94a3b8',
          fontSize: '13px',
        }}
      >
        <strong style={{ color: '#f8fafc' }}>
          {reportTitles[reportType]}
        </strong>

        <span> — {reportDescriptions[reportType]}</span>

        {reportType === 'weekly' && (
          <div style={{ marginTop: '5px', fontSize: '12px' }}>
            Period: {sevenDaysAgo.toLocaleString()} – {now.toLocaleString()}
          </div>
        )}

        {reportType === 'monthly' && (
          <div style={{ marginTop: '5px', fontSize: '12px' }}>
            Period: {monthStart.toLocaleDateString()} –{' '}
            {new Date(
              now.getFullYear(),
              now.getMonth() + 1,
              0
            ).toLocaleDateString()}
          </div>
        )}
      </div>

      {/* INCIDENT SUMMARY REPORT */}

      {reportType === 'incident' && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
            gap: '16px',
            marginBottom: '20px',
          }}
        >
          <StatCard
            title="Total Incidents"
            value={totalIncidents}
            icon={FileText}
            color="#3b82f6"
          />

          <StatCard
            title="Critical Incidents"
            value={criticalCount}
            icon={AlertTriangle}
            color="#ef4444"
          />

          <StatCard
            title="Resolved / Closed"
            value={resolvedIncidents.length}
            icon={CheckCircle}
            color="#22c55e"
          />

          <StatCard
            title="Average Risk Score"
            value={averageRisk}
            icon={Activity}
            color="#eab308"
            subtitle="Out of 100"
          />
        </div>
      )}

      {/* WEEKLY SOC REPORT */}

      {reportType === 'weekly' && (
        <>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
              gap: '16px',
              marginBottom: '20px',
            }}
          >
            <StatCard
              title="Incidents This Week"
              value={totalIncidents}
              icon={FileText}
              color="#3b82f6"
              subtitle="Last 7 days"
            />

            <StatCard
              title="Critical / High"
              value={criticalCount + highCount}
              icon={AlertTriangle}
              color="#ef4444"
            />

            <StatCard
              title="Resolved"
              value={resolvedIncidents.length}
              icon={CheckCircle}
              color="#22c55e"
            />

            <StatCard
              title="Pending"
              value={pendingIncidents.length}
              icon={Clock}
              color="#eab308"
            />

            <StatCard
              title="Average Risk"
              value={averageRisk}
              icon={Activity}
              color="#60a5fa"
              subtitle="Out of 100"
            />
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
              gap: '16px',
              marginBottom: '20px',
            }}
          >
            <BreakdownCard
              title="Weekly Severity Distribution"
              items={severityBreakdown}
            />

            <BreakdownCard
              title="Weekly Incident Status"
              items={statusBreakdown}
            />
          </div>
        </>
      )}

      {/* MONTHLY EXECUTIVE REPORT */}

      {reportType === 'monthly' && (
        <>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
              gap: '16px',
              marginBottom: '20px',
            }}
          >
            <StatCard
              title="Monthly Incidents"
              value={totalIncidents}
              icon={FileText}
              color="#3b82f6"
            />

            <StatCard
              title="Critical Incidents"
              value={criticalCount}
              icon={AlertTriangle}
              color="#ef4444"
            />

            <StatCard
              title="Resolved / Closed"
              value={resolvedIncidents.length}
              icon={CheckCircle}
              color="#22c55e"
            />

            <StatCard
              title="Pending Incidents"
              value={pendingIncidents.length}
              icon={Clock}
              color="#eab308"
            />

            <StatCard
              title="Average Risk Score"
              value={averageRisk}
              icon={Activity}
              color="#60a5fa"
              subtitle="Out of 100"
            />
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
              gap: '16px',
              marginBottom: '20px',
            }}
          >
            <BreakdownCard
              title="Monthly Severity Distribution"
              items={severityBreakdown}
            />

            <BreakdownCard
              title="Monthly Threat Categories"
              items={categoryBreakdown}
              emptyMessage="No threat categories available."
            />
          </div>
        </>
      )}

      {/* ANALYST PERFORMANCE REPORT */}

      {reportType === 'analyst' && (
        <>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
              gap: '16px',
              marginBottom: '20px',
            }}
          >
            <StatCard
              title="Assigned Incidents"
              value={totalAssigned}
              icon={Users}
              color="#3b82f6"
            />

            <StatCard
              title="Resolved / Closed"
              value={totalAnalystResolved}
              icon={CheckCircle}
              color="#22c55e"
            />

            <StatCard
              title="Pending Workload"
              value={totalAnalystPending}
              icon={Clock}
              color="#eab308"
            />

            <StatCard
              title="Unassigned Incidents"
              value={unassignedCount}
              icon={UserX}
              color="#ef4444"
              subtitle="Not included in analyst totals"
            />
          </div>

          <div
            className="card"
            style={{
              padding: '18px',
              marginBottom: '20px',
              overflowX: 'auto',
            }}
          >
            <h3
              style={{
                color: '#f8fafc',
                fontSize: '14px',
                marginBottom: '16px',
              }}
            >
              Analyst Workload & Performance
            </h3>

            <table
              style={{
                width: '100%',
                borderCollapse: 'collapse',
                textAlign: 'left',
                minWidth: '600px',
              }}
            >
              <thead>
                <tr style={{ borderBottom: '1px solid var(--color-border)' }}>
                  {[
                    'ANALYST',
                    'ASSIGNED',
                    'RESOLVED',
                    'PENDING',
                    'AVG. RISK',
                    'RESOLUTION RATE',
                  ].map((heading) => (
                    <th
                      key={heading}
                      style={{
                        padding: '12px',
                        fontSize: '11px',
                        color: '#94a3b8',
                      }}
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {analystPerformance.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      style={{
                        padding: '25px',
                        textAlign: 'center',
                        color: '#64748b',
                      }}
                    >
                      No assigned analyst records are available for this report.
                    </td>
                  </tr>
                ) : (
                  analystPerformance.map((analyst) => {
                    const resolutionRate = analyst.total
                      ? Math.round(
                          (analyst.resolved / analyst.total) * 100
                        )
                      : 0;

                    return (
                      <tr
                        key={analyst.username}
                        style={{
                          borderBottom: '1px solid var(--color-border)',
                        }}
                      >
                        <td
                          style={{
                            padding: '14px 12px',
                            color: '#f8fafc',
                            fontWeight: 600,
                          }}
                        >
                          {analyst.name}

                          <div
                            style={{
                              fontSize: '11px',
                              color: '#64748b',
                              marginTop: '3px',
                            }}
                          >
                            @{analyst.username}
                          </div>
                        </td>

                        <td style={{ padding: '14px 12px', color: '#cbd5e1' }}>
                          {analyst.total}
                        </td>

                        <td style={{ padding: '14px 12px', color: '#22c55e' }}>
                          {analyst.resolved}
                        </td>

                        <td style={{ padding: '14px 12px', color: '#eab308' }}>
                          {analyst.pending}
                        </td>

                        <td style={{ padding: '14px 12px', color: '#60a5fa' }}>
                          {analyst.averageRisk}
                        </td>

                        <td style={{ padding: '14px 12px', color: '#f8fafc' }}>
                          {resolutionRate}%
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <div
            className="card"
            style={{
              padding: '18px',
              marginBottom: '20px',
            }}
          >
            <h3
              style={{
                color: '#f8fafc',
                fontSize: '14px',
                marginBottom: '12px',
              }}
            >
              Analyst Resolution Distribution
            </h3>

            <BreakdownCard
              title="Resolved Incidents by Analyst"
              items={analystPerformance.map((analyst) => ({
                label: analyst.name,
                count: analyst.resolved,
                color: '#22c55e',
              }))}
              emptyMessage="No analyst resolution data available."
            />
          </div>

          <div
            style={{
              fontSize: '12px',
              color: '#94a3b8',
              marginBottom: '20px',
            }}
          >
            Unassigned incidents are reported separately and are not counted
            as work completed by any individual analyst.
          </div>
        </>
      )}

      {/* INCIDENT RECORDS TABLE */}

      <div
        className="card"
        style={{
          padding: 0,
          overflow: 'hidden',
          marginBottom: '20px',
        }}
      >
        <div
          style={{
            padding: '16px',
            borderBottom: '1px solid var(--color-border)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '8px',
          }}
        >
          <span
            style={{
              fontWeight: 700,
              fontSize: '14px',
              color: '#f8fafc',
            }}
          >
            {reportType === 'analyst'
              ? 'Related Incident Records'
              : 'Matching Report Records'} ({filteredIncidents.length})
          </span>

          <span
            style={{
              fontSize: '12px',
              color: '#64748b',
            }}
          >
            {reportType === 'weekly'
              ? 'Last 7 Days'
              : reportType === 'monthly'
                ? 'Current Calendar Month'
                : reportTitles[reportType]}
          </span>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table
            style={{
              width: '100%',
              borderCollapse: 'collapse',
              textAlign: 'left',
              minWidth: '700px',
            }}
          >
            <thead>
              <tr
                style={{
                  borderBottom: '1px solid var(--color-border)',
                  backgroundColor: 'rgba(15, 23, 42, 0.6)',
                }}
              >
                {[
                  'INCIDENT',
                  'SEVERITY',
                  'STATUS',
                  'ASSIGNED TO',
                  'RISK SCORE',
                  'CREATED DATE',
                  'EXPORT',
                ].map((heading) => (
                  <th
                    key={heading}
                    style={{
                      padding: '14px 16px',
                      fontSize: '11px',
                      color: '#94a3b8',
                    }}
                  >
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {filteredIncidents.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    style={{
                      padding: '32px',
                      textAlign: 'center',
                      color: '#64748b',
                    }}
                  >
                    No incidents match the active report criteria.
                  </td>
                </tr>
              ) : (
                filteredIncidents.map((incident) => {
                  const severity = (
                    incident.severity || 'LOW'
                  ).toUpperCase();

                  return (
                    <tr
                      key={incident.id}
                      style={{
                        borderBottom: '1px solid var(--color-border)',
                      }}
                    >
                      <td
                        style={{
                          padding: '14px 16px',
                          fontWeight: 600,
                          color: '#f8fafc',
                          fontSize: '13px',
                        }}
                      >
                        {incident.title || 'Untitled Incident'}
                      </td>

                      <td style={{ padding: '14px 16px', fontSize: '12px' }}>
                        <span
                          style={{
                            padding: '3px 8px',
                            borderRadius: '4px',
                            fontWeight: 700,
                            backgroundColor: `${SEVERITY_COLORS[severity] || '#64748b'}22`,
                            color: SEVERITY_COLORS[severity] || '#94a3b8',
                          }}
                        >
                          {severity}
                        </span>
                      </td>

                      <td
                        style={{
                          padding: '14px 16px',
                          fontSize: '12px',
                          color: '#60a5fa',
                        }}
                      >
                        {formatLabel(incident.status)}
                      </td>

                      <td
                        style={{
                          padding: '14px 16px',
                          fontSize: '13px',
                          color: '#cbd5e1',
                        }}
                      >
                        {incident.assignedToName ||
                          incident.assignedTo ||
                          'Unassigned'}
                      </td>

                      <td
                        style={{
                          padding: '14px 16px',
                          fontWeight: 700,
                          color:
                            Number(incident.riskScore) >= 70
                              ? '#ef4444'
                              : '#3b82f6',
                        }}
                      >
                        {Number(incident.riskScore) || 0}
                      </td>

                      <td
                        style={{
                          padding: '14px 16px',
                          fontSize: '12px',
                          color: '#94a3b8',
                        }}
                      >
                        {formatDate(incident.createdAt)}
                      </td>

                      <td style={{ padding: '14px 16px' }}>
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => exportIncidentPDF(incident)}
                          style={{
                            padding: '4px 8px',
                            fontSize: '11px',
                          }}
                        >
                          <Download size={12} />
                          PDF
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* REPORT FOOTER */}

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '10px',
          color: '#64748b',
          fontSize: '11px',
          padding: '5px 0',
        }}
      >
        <span>
          ThreatGuard Security Operations Center
        </span>

        <span>
          Generated: {new Date().toLocaleString()}
        </span>
      </div>
    </div>
  );
}
