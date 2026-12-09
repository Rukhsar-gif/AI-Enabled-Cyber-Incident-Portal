
import { useEffect, useState } from 'react';
import { incidentsAPI } from '../api/client';

import {
  BarChart2,
  PieChart,
  TrendingUp,
  MapPin,
  CheckCircle,
  Clock,
  Shield,
} from 'lucide-react';

export default function AnalyticsPage() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    const loadAnalytics = async () => {
      try {
        const analyticsRes = await incidentsAPI.getAnalytics();

        if (isMounted) {
          setStats(analyticsRes.data || {});
        }
      } catch (err) {
        console.error('Failed to load analytics data:', err);
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    loadAnalytics();

    return () => {
      isMounted = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="page-container">
        <div className="loading-spinner">
          <div className="spinner" />
        </div>
      </div>
    );
  }

  const totalIncidents = Number(stats?.total || 0);

  const categoryCounts = stats?.categoryCounts || {};
  const locationCounts = stats?.locationCounts || {};

  const slaComplianceRate = Number(stats?.slaComplianceRate || 0);
  const overdueCount = Number(stats?.overdueCount || 0);
  const averageResolutionHours = Number(
    stats?.averageResolutionHours || 0
  );
  const averageRiskScore = Number(stats?.averageRiskScore || 0);
  const topThreatVectorPercent = Number(
    stats?.topThreatVectorPercent || 0
  );

  const outsideSla = Math.max(0, 100 - slaComplianceRate);

  const severityData = [
    {
      label: 'Critical (P1)',
      value: Number(stats?.critical || 0),
      color: '#ef4444',
    },
    {
      label: 'High (P2)',
      value: Number(stats?.high || 0),
      color: '#f97316',
    },
    {
      label: 'Medium (P3)',
      value: Number(stats?.medium || 0),
      color: '#eab308',
    },
    {
      label: 'Low (P4)',
      value: Number(stats?.low || 0),
      color: '#10b981',
    },
  ];

  return (
    <div className="page-container">
      {/* Page Header */}
      <div
        className="page-header"
        style={{ marginBottom: 'var(--space-6)' }}
      >
        <h1>Interactive Threat Analytics</h1>
        <p>
          Real-time telemetry, location heatmaps, SLA compliance
          metrics, and analyst performance benchmarks
        </p>
      </div>

      {/* Performance Metrics */}
      <div
        className="stats-grid"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: 'var(--space-6)',
          marginBottom: 'var(--space-6)',
        }}
      >
        {/* SLA Compliance */}
        <div className="stat-card accent">
          <div className="stat-card-header">
            <div className="stat-card-title">
              SLA Compliance Rate
            </div>

            <div
              className="stat-card-icon"
              style={{ color: '#10b981' }}
            >
              <CheckCircle size={20} />
            </div>
          </div>

          <div className="stat-card-value">
            {slaComplianceRate.toFixed(1)}%
          </div>

          <div
            style={{
              fontSize: '12px',
              color: '#10b981',
              marginTop: '6px',
            }}
          >
            {totalIncidents > 0
              ? `${outsideSla.toFixed(1)}% outside SLA (${overdueCount} overdue incidents)`
              : 'No incidents available'}
          </div>
        </div>

        {/* Average Resolution Time */}
        <div className="stat-card danger">
          <div className="stat-card-header">
            <div className="stat-card-title">
              Avg Resolution Time
            </div>

            <div
              className="stat-card-icon"
              style={{ color: '#3b82f6' }}
            >
              <Clock size={20} />
            </div>
          </div>

          <div className="stat-card-value">
            {averageResolutionHours.toFixed(1)} hrs
          </div>

          <div
            style={{
              fontSize: '12px',
              color: '#94a3b8',
              marginTop: '6px',
            }}
          >
            Calculated from persisted incident timestamps
          </div>
        </div>

        {/* Top Threat Vector */}
        <div className="stat-card warning">
          <div className="stat-card-header">
            <div className="stat-card-title">
              Top Threat Vector
            </div>

            <div
              className="stat-card-icon"
              style={{ color: '#f97316' }}
            >
              <TrendingUp size={20} />
            </div>
          </div>

          <div
            className="stat-card-value"
            style={{ fontSize: '1.15rem', overflowWrap: 'anywhere' }}
          >
            {stats?.topThreatVector || 'NONE'}
          </div>

          <div
            style={{
              fontSize: '12px',
              color: '#f97316',
              marginTop: '6px',
            }}
          >
            {topThreatVectorPercent.toFixed(1)}% of scoped incidents
          </div>
        </div>

        {/* Average Risk Score */}
        <div className="stat-card accent">
          <div className="stat-card-header">
            <div className="stat-card-title">
              Average Risk Score
            </div>

            <div
              className="stat-card-icon"
              style={{ color: '#a855f7' }}
            >
              <Shield size={20} />
            </div>
          </div>

          <div className="stat-card-value">
            {averageRiskScore.toFixed(1)}
            <span
              style={{
                fontSize: '16px',
                color: '#94a3b8',
                marginLeft: '5px',
              }}
            >
              / 100
            </span>
          </div>

          <div
            style={{
              fontSize: '12px',
              color: '#a855f7',
              marginTop: '6px',
            }}
          >
            Average risk across scoped incidents
          </div>
        </div>
      </div>

      {/* Distribution Charts */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
          gap: 'var(--space-6)',
          marginBottom: 'var(--space-6)',
        }}
      >
        {/* Severity Distribution */}
        <div className="card">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '16px',
            }}
          >
            <h3
              style={{
                fontSize: '16px',
                fontWeight: 700,
                margin: 0,
              }}
            >
              Severity Distribution
            </h3>

            <PieChart
              size={18}
              style={{ color: '#ef4444' }}
            />
          </div>

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
            }}
          >
            {severityData.map(({ label, value, color }) => {
              const percentage =
                totalIncidents > 0
                  ? Math.round((value / totalIncidents) * 100)
                  : 0;

              return (
                <div key={label}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: '13px',
                      marginBottom: '4px',
                    }}
                  >
                    <span style={{ color: '#94a3b8' }}>
                      {label}
                    </span>

                    <span
                      style={{
                        fontWeight: 600,
                        color,
                      }}
                    >
                      {value} ({percentage}%)
                    </span>
                  </div>

                  <div
                    style={{
                      height: '8px',
                      background: 'rgba(255,255,255,0.05)',
                      borderRadius: '9999px',
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      style={{
                        height: '100%',
                        width: `${percentage}%`,
                        background: color,
                        borderRadius: '9999px',
                        transition: 'width 0.4s ease',
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Threat Category Breakdown */}
        <div className="card">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '16px',
            }}
          >
            <h3
              style={{
                fontSize: '16px',
                fontWeight: 700,
                margin: 0,
              }}
            >
              Threat Category Breakdown
            </h3>

            <BarChart2
              size={18}
              style={{ color: '#3b82f6' }}
            />
          </div>

          {Object.keys(categoryCounts).length === 0 ? (
            <p style={{ color: '#94a3b8', fontSize: '13px' }}>
              No threat category data available.
            </p>
          ) : (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
              }}
            >
              {Object.entries(categoryCounts).map(
                ([category, count]) => {
                  const percentage =
                    totalIncidents > 0
                      ? Math.round(
                          (Number(count) / totalIncidents) * 100
                        )
                      : 0;

                  return (
                    <div key={category}>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          fontSize: '13px',
                          marginBottom: '4px',
                          gap: '10px',
                        }}
                      >
                        <span
                          style={{
                            color: '#cbd5e1',
                            overflowWrap: 'anywhere',
                          }}
                        >
                          {category}
                        </span>

                        <span
                          style={{
                            fontWeight: 600,
                            color: '#60a5fa',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {count} ({percentage}%)
                        </span>
                      </div>

                      <div
                        style={{
                          height: '8px',
                          background: 'rgba(255,255,255,0.05)',
                          borderRadius: '9999px',
                          overflow: 'hidden',
                        }}
                      >
                        <div
                          style={{
                            height: '100%',
                            width: `${percentage}%`,
                            background: '#3b82f6',
                            borderRadius: '9999px',
                            transition: 'width 0.4s ease',
                          }}
                        />
                      </div>
                    </div>
                  );
                }
              )}
            </div>
          )}
        </div>
      </div>

      {/* High-Risk Incident Locations */}
      <div className="card">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            marginBottom: '16px',
          }}
        >
          <MapPin
            size={18}
            style={{ color: '#f97316' }}
          />

          <h3
            style={{
              fontSize: '16px',
              fontWeight: 700,
              margin: 0,
            }}
          >
            High-Risk Incident Locations
          </h3>
        </div>

        {Object.keys(locationCounts).length === 0 ? (
          <p style={{ color: '#94a3b8', fontSize: '13px' }}>
            No incident location data available.
          </p>
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: '16px',
            }}
          >
            {Object.entries(locationCounts).map(
              ([location, count]) => (
                <div
                  key={location}
                  style={{
                    background: 'rgba(255,255,255,0.02)',
                    border: '1px solid var(--color-border)',
                    borderRadius: '10px',
                    padding: '16px',
                  }}
                >
                  <div
                    style={{
                      fontSize: '13px',
                      color: '#94a3b8',
                      marginBottom: '6px',
                    }}
                  >
                    {location}
                  </div>

                  <div
                    style={{
                      fontSize: '1.5rem',
                      fontWeight: 800,
                      color:
                        Number(count) > 3
                          ? '#ef4444'
                          : '#f8fafc',
                    }}
                  >
                    {count} Incidents
                  </div>
                </div>
              )
            )}
          </div>
        )}
      </div>
    </div>
  );
}
