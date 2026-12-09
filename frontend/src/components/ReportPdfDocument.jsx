
import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
} from '@react-pdf/renderer';

const styles = StyleSheet.create({
  page: {
    padding: 32,
    fontFamily: 'Helvetica',
    fontSize: 9,
    color: '#1e293b',
  },
  header: {
    marginBottom: 20,
    paddingBottom: 12,
    borderBottom: '2px solid #1d4ed8',
  },
  brand: {
    fontSize: 10,
    color: '#64748b',
    marginBottom: 5,
  },
  title: {
    fontSize: 21,
    fontWeight: 'bold',
    color: '#0f172a',
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 9,
    color: '#64748b',
  },
  section: {
    marginBottom: 18,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#1e40af',
    marginBottom: 9,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  stat: {
    width: '31%',
    padding: 10,
    backgroundColor: '#f1f5f9',
    borderRadius: 4,
  },
  statLabel: {
    fontSize: 8,
    color: '#64748b',
    marginBottom: 5,
  },
  statValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#0f172a',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 5,
    borderBottom: '1px solid #e2e8f0',
  },
  label: {
    color: '#475569',
  },
  value: {
    fontWeight: 'bold',
    color: '#0f172a',
  },
  table: {
    marginTop: 5,
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: '#1e3a8a',
    color: '#ffffff',
    padding: 7,
  },
  tableRow: {
    flexDirection: 'row',
    padding: 7,
    borderBottom: '1px solid #e2e8f0',
  },
  cell: {
    fontSize: 7,
    paddingRight: 4,
  },
  incidentTitle: {
    width: '27%',
  },
  severity: {
    width: '12%',
  },
  status: {
    width: '15%',
  },
  analyst: {
    width: '18%',
  },
  risk: {
    width: '10%',
  },
  date: {
    width: '18%',
  },
  note: {
    fontSize: 8,
    color: '#64748b',
    marginTop: 7,
  },
  footer: {
    position: 'absolute',
    bottom: 18,
    left: 32,
    right: 32,
    paddingTop: 7,
    borderTop: '1px solid #cbd5e1',
    flexDirection: 'row',
    justifyContent: 'space-between',
    fontSize: 7,
    color: '#64748b',
  },
});

const formatLabel = (value) => {
  if (!value) return 'Uncategorized';

  return String(value)
    .replaceAll('_', ' ')
    .toLowerCase()
    .replace(/\b\w/g, (char) => char.toUpperCase());
};

const formatDate = (value) => {
  if (!value) return 'N/A';

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? 'N/A'
    : date.toLocaleDateString();
};

function Stat({ label, value }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statValue}>{value ?? 0}</Text>
    </View>
  );
}

function Breakdown({ title, items = [] }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>

      {items.length === 0 ? (
        <Text style={styles.note}>No data available.</Text>
      ) : (
        items.map((item) => (
          <View style={styles.row} key={item.label}>
            <Text style={styles.label}>{item.label}</Text>
            <Text style={styles.value}>{item.count}</Text>
          </View>
        ))
      )}
    </View>
  );
}

function IncidentTable({ incidents = [] }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>
        Incident Records ({incidents.length})
      </Text>

      <View style={styles.table}>
        <View style={styles.tableHeader}>
          <Text style={[styles.cell, styles.incidentTitle]}>INCIDENT</Text>
          <Text style={[styles.cell, styles.severity]}>SEVERITY</Text>
          <Text style={[styles.cell, styles.status]}>STATUS</Text>
          <Text style={[styles.cell, styles.analyst]}>ASSIGNED TO</Text>
          <Text style={[styles.cell, styles.risk]}>RISK</Text>
          <Text style={[styles.cell, styles.date]}>CREATED</Text>
        </View>

        {incidents.length === 0 ? (
          <Text style={styles.note}>No incidents found.</Text>
        ) : (
          incidents.map((incident) => (
            <View style={styles.tableRow} key={incident.id}>
              <Text style={[styles.cell, styles.incidentTitle]}>
                {incident.title || 'Untitled'}
              </Text>
              <Text style={[styles.cell, styles.severity]}>
                {incident.severity || 'N/A'}
              </Text>
              <Text style={[styles.cell, styles.status]}>
                {formatLabel(incident.status)}
              </Text>
              <Text style={[styles.cell, styles.analyst]}>
                {incident.assignedToName ||
                  incident.assignedTo ||
                  'Unassigned'}
              </Text>
              <Text style={[styles.cell, styles.risk]}>
                {Number(incident.riskScore) || 0}
              </Text>
              <Text style={[styles.cell, styles.date]}>
                {formatDate(incident.createdAt)}
              </Text>
            </View>
          ))
        )}
      </View>
    </View>
  );
}

export default function ReportPdfDocument({ report }) {
  const {
    title,
    description,
    period,
    reportType,
    incidents = [],
    stats = {},
    severityBreakdown = [],
    statusBreakdown = [],
    categoryBreakdown = [],
    analystPerformance = [],
    unassignedCount = 0,
  } = report || {};

  return (
    <Document>
      <Page size="A4" style={styles.page} wrap>
        <View style={styles.header}>
          <Text style={styles.brand}>
            THREATGUARD SECURITY OPERATIONS CENTER
          </Text>

          <Text style={styles.title}>
            {title || 'Security Report'}
          </Text>

          <Text style={styles.subtitle}>
            {description || ''}
          </Text>

          {period ? (
            <Text style={styles.subtitle}>
              Reporting Period: {period}
            </Text>
          ) : null}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            Report Overview
          </Text>

          <View style={styles.statsGrid}>
            <Stat
              label="Total Incidents"
              value={stats.total}
            />

            <Stat
              label="Critical Incidents"
              value={stats.critical}
            />

            <Stat
              label="High Incidents"
              value={stats.high}
            />

            <Stat
              label="Resolved / Closed"
              value={stats.resolved}
            />

            <Stat
              label="Pending"
              value={stats.pending}
            />

            <Stat
              label="Average Risk Score"
              value={`${stats.averageRisk ?? 0}/100`}
            />
          </View>
        </View>

        {reportType === 'weekly' && (
          <>
            <Breakdown
              title="Weekly Severity Distribution"
              items={severityBreakdown}
            />

            <Breakdown
              title="Weekly Incident Status"
              items={statusBreakdown}
            />
          </>
        )}

        {reportType === 'monthly' && (
          <>
            <Breakdown
              title="Monthly Severity Distribution"
              items={severityBreakdown}
            />

            <Breakdown
              title="Monthly Threat Categories"
              items={categoryBreakdown}
            />
          </>
        )}

        {reportType === 'analyst' && (
          <>
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>
                Analyst Performance
              </Text>

              {analystPerformance.length === 0 ? (
                <Text style={styles.note}>
                  No assigned analyst records available.
                </Text>
              ) : (
                analystPerformance.map((analyst) => {
                  const rate = analyst.total
                    ? Math.round(
                        (analyst.resolved / analyst.total) * 100
                      )
                    : 0;

                  return (
                    <View
                      style={styles.row}
                      key={analyst.username}
                    >
                      <View>
                        <Text style={styles.value}>
                          {analyst.name}
                        </Text>
                        <Text style={styles.note}>
                          @{analyst.username}
                        </Text>
                      </View>

                      <Text style={styles.label}>
                        Assigned: {analyst.total} | Resolved: {analyst.resolved} | Pending: {analyst.pending} | Resolution: {rate}%
                      </Text>
                    </View>
                  );
                })
              )}
            </View>

            <View style={styles.section}>
              <Text style={styles.label}>
                Unassigned Incidents: {unassignedCount}
              </Text>
              <Text style={styles.note}>
                Unassigned incidents are excluded from individual analyst performance totals.
              </Text>
            </View>
          </>
        )}

        <IncidentTable incidents={incidents} />

        <View style={styles.footer} fixed>
          <Text>Confidential - Internal SOC Report</Text>
          <Text>
            Generated: {new Date().toLocaleString()}
          </Text>
        </View>
      </Page>
    </Document>
  );
}
