
import { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  incidentsAPI,
  commentsAPI,
  attachmentsAPI,
  auditLogsAPI,
  analysisAPI,
  API_BASE_URL
} from '../api/client';
import { useAuth } from '../context/AuthContext';
import SeverityBadge from '../components/SeverityBadge';
import StatusBadge from '../components/StatusBadge';
import PriorityBadge from '../components/PriorityBadge';
import RiskGauge from '../components/RiskGauge';
import { exportIncidentPDF } from '../utils/exportUtils';
import {
  ArrowLeft,
  MapPin,
  Clock,
  User,
  Trash2,
  CheckCircle,
  Search,
  AlertTriangle,
  MessageSquare,
  Paperclip,
  History,
  Send,
  UploadCloud,
  FileText,
  Bot,
  UserPlus,
  CheckSquare,
  Square,
  Download,
  Share2,
  ShieldAlert,
  CheckCircle2
} from 'lucide-react';
import CopyButton from '../components/CopyButton';
import { copyTextToClipboard } from '../utils/clipboard';
import { subscribeToIncidentUpdates } from '../utils/incidentCollaboration';

export default function IncidentDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAdmin, isUser, token } = useAuth();

  const [incident, setIncident] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');

  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);

  const [attachments, setAttachments] = useState([]);
  const [uploadingFile, setUploadingFile] = useState(false);

  const [auditLogs, setAuditLogs] = useState([]);
  const [relatedIncidents, setRelatedIncidents] = useState([]);

  const [assignedAnalyst, setAssignedAnalyst] = useState('');
  const [updatingAnalyst, setUpdatingAnalyst] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // AI assessment state
  const [generatingAi, setGeneratingAi] = useState(false);
  const [aiSummaryText, setAiSummaryText] = useState('');
  const [aiAnalysis, setAiAnalysis] = useState(null);
  const [aiReviewed, setAiReviewed] = useState(false);
  const [reviewingAi, setReviewingAi] = useState(false);
  const [aiError, setAiError] = useState('');

  // Fetch comments
  const fetchComments = useCallback(async () => {
    try {
      const res = await commentsAPI.getByIncident(id);
      setComments(res.data || []);
    } catch (err) {
      console.error('Failed to fetch comments:', err);
    }
  }, [id]);

  // Fetch evidence attachments
  const fetchAttachments = useCallback(async () => {
    try {
      const res = await attachmentsAPI.getByIncident(id);
      setAttachments(res.data || []);
    } catch (err) {
      console.error('Failed to fetch attachments:', err);
    }
  }, [id]);

  // Fetch audit logs
  const fetchAuditLogs = useCallback(async () => {
    try {
      const res = await auditLogsAPI.getByIncident(id);
      setAuditLogs(res.data || []);
    } catch (err) {
      console.error('Failed to fetch audit logs:', err);
    }
  }, [id]);

  // Convert saved backend AI assessment fields into frontend format.
  const getSavedAiAssessment = (data) => {
    if (!data?.aiPredictedCategory) {
      return null;
    }

    return {
      predictedCategory: data.aiPredictedCategory,
      confidenceScore: data.aiConfidenceScore,
      predictedSeverity: data.aiPredictedSeverity,
      suggestedRiskScore: data.aiSuggestedRiskScore,
      suggestedPriority: data.aiSuggestedPriority,
      matchedIndicators: data.aiMatchedIndicators || [],
      recommendations: data.aiRecommendations || [],
      categoryProbabilities: data.aiCategoryProbabilities || {},
      explanation: data.aiSummary || ''
    };
  };

  // Load incident and related information.
  useEffect(() => {
    let isMounted = true;

    const loadAllData = async () => {
      try {
        const [
          incRes,
          comRes,
          attRes,
          logRes,
          relRes
        ] = await Promise.allSettled([
          incidentsAPI.getById(id),
          commentsAPI.getByIncident(id),
          attachmentsAPI.getByIncident(id),
          auditLogsAPI.getByIncident(id),
          incidentsAPI.getRelated(id)
        ]);

        if (incRes.status === 'fulfilled') {
          const incData = incRes.value.data;

          if (isMounted) {
            setIncident(incData);
            setAssignedAnalyst(incData.assignedTo || '');
            setAiReviewed(Boolean(incData.aiReviewed));

            const savedAssessment = getSavedAiAssessment(incData);

            if (savedAssessment) {
              setAiAnalysis(savedAssessment);
              setAiSummaryText(
                incData.aiSummary ||
                savedAssessment.explanation ||
                ''
              );
            } else {
              setAiAnalysis(null);
              setAiSummaryText('');
            }
          }

          // Generate temporary analysis only if no saved assessment exists.
          if (!incData.aiPredictedCategory && isMounted) {
            try {
              const analysisRes = await analysisAPI.analyze({
                title: incData.title,
                text: incData.description,
                currentCategory: incData.category,
                currentSeverity: incData.severity,
                affectedAsset: incData.affectedAsset
              });

              if (isMounted && analysisRes.data) {
                setAiAnalysis(analysisRes.data);
                setAiSummaryText(
                  analysisRes.data.explanation || ''
                );
              }
            } catch (err) {
              console.warn(
                'Initial AI analysis unavailable:',
                err
              );
            }
          }
        } else {
          navigate('/incidents');
          return;
        }

        if (isMounted && comRes.status === 'fulfilled') {
          setComments(comRes.value.data || []);
        }

        if (isMounted && attRes.status === 'fulfilled') {
          setAttachments(attRes.value.data || []);
        }

        if (isMounted && logRes.status === 'fulfilled') {
          setAuditLogs(logRes.value.data || []);
        }

        if (isMounted && relRes.status === 'fulfilled') {
          setRelatedIncidents(relRes.value.data || []);
        }
      } catch (err) {
        console.error(
          'Failed to load incident detail data:',
          err
        );
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    loadAllData();

    return () => {
      isMounted = false;
    };
  }, [id, navigate]);

  // Live collaboration updates for this incident.
  useEffect(() => {
    if (!token || !id) {
      return undefined;
    }

    const unsubscribe = subscribeToIncidentUpdates(
      token,
      [id],
      (event) => {
        if (String(event.incidentId) !== String(id)) {
          return;
        }

        if (event.eventType === 'STATUS_CHANGED') {
          setIncident((current) =>
            current
              ? {
                  ...current,
                  status: event.status,
                  updatedAt: event.occurredAt || current.updatedAt
                }
              : current
          );
        }

        if (event.eventType === 'COMMENT_ADDED') {
          fetchComments();
          fetchAuditLogs();
        }
      }
    );

    return () => {
      if (typeof unsubscribe === 'function') {
        unsubscribe();
      }
    };
  }, [id, token, fetchComments, fetchAuditLogs]);

  // Update incident status.
  const handleStatusUpdate = async (newStatus) => {
    if (isUser()) return; // read-only for regular users
    if (!newStatus || updatingStatus) {
      return;
    }

    setUpdatingStatus(true);

    try {
      const res = await incidentsAPI.updateStatus(id, newStatus);
      setIncident(res.data);
      await fetchAuditLogs();
    } catch (err) {
      console.error('Failed to update status:', err);
    } finally {
      setUpdatingStatus(false);
    }
  };

  // Assign analyst.
  const handleAssignAnalyst = async () => {
    if (isUser()) return; // read-only for regular users
    if (!assignedAnalyst.trim() || updatingAnalyst) {
      return;
    }

    setUpdatingAnalyst(true);

    try {
      const res = await incidentsAPI.assignAnalyst(
        id,
        assignedAnalyst.trim(),
        assignedAnalyst.trim()
      );

      setIncident(res.data);
      await fetchAuditLogs();
    } catch (err) {
      console.error('Failed to assign analyst:', err);
    } finally {
      setUpdatingAnalyst(false);
    }
  };

  // Toggle investigation checklist item.
  const handleToggleChecklist = async (itemId) => {
    if (isUser()) return; // read-only for regular users
    try {
      const res = await incidentsAPI.toggleChecklist(id, itemId);
      setIncident(res.data);
      await fetchAuditLogs();
    } catch (err) {
      console.error('Failed to toggle checklist:', err);
    }
  };

  // Add investigation comment.
  const handleAddComment = async (e) => {
    if (isUser()) return; // read-only for regular users
    e.preventDefault();

    if (!newComment.trim() || submittingComment) {
      return;
    }

    setSubmittingComment(true);

    try {
      await commentsAPI.add(id, newComment.trim());
      setNewComment('');

      await Promise.all([
        fetchComments(),
        fetchAuditLogs()
      ]);
    } catch (err) {
      console.error('Failed to add comment:', err);
    } finally {
      setSubmittingComment(false);
    }
  };

  // Upload evidence file.
  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];

    if (!file) {
      return;
    }

    setUploadingFile(true);

    const formData = new FormData();
    formData.append('file', file);

    try {
      await attachmentsAPI.upload(id, formData);

      await Promise.all([
        fetchAttachments(),
        fetchAuditLogs()
      ]);
    } catch (err) {
      console.error('Failed to upload file:', err);
    } finally {
      setUploadingFile(false);
      e.target.value = '';
    }
  };

  // Generate and persist the complete AI assessment.
  const handleGenerateAiSummary = async () => {
    if (!incident || generatingAi) {
      return;
    }

    // The AI panel is inside the Overview tab.
    // Switch tabs so the generated result is visible.
    setActiveTab('overview');

    setGeneratingAi(true);
    setAiError('');

    try {
      // Step 1: Generate AI analysis.
      const analysisRes = await analysisAPI.analyze({
        title: incident.title,
        text: incident.description,
        currentCategory: incident.category,
        currentSeverity: incident.severity,
        affectedAsset: incident.affectedAsset
      });

      const data = analysisRes.data;

      if (!data) {
        throw new Error(
          'AI analysis returned an empty response.'
        );
      }

      // Step 2: Display the generated result.
      setAiAnalysis(data);
      setAiSummaryText(data.explanation || '');
      setAiReviewed(false);

      // Step 3: Save the complete assessment in the backend.
      const saveRes = await incidentsAPI.saveAiAssessment(
        incident.id,
        data
      );

      if (!saveRes.data) {
        throw new Error(
          'The assessment was generated, but the server returned no saved incident data.'
        );
      }

      // Step 4: Update incident using the saved backend response.
      const savedIncident = saveRes.data;

      setIncident(savedIncident);

      // Step 5: Prefer the assessment returned by the backend.
      const savedAssessment = getSavedAiAssessment(
        savedIncident
      );

      if (savedAssessment) {
        setAiAnalysis(savedAssessment);
      }

      setAiSummaryText(
        savedIncident.aiSummary ||
        data.explanation ||
        'AI assessment generated successfully.'
      );

      setAiReviewed(Boolean(savedIncident.aiReviewed));

      // Step 6: Refresh audit history.
      await fetchAuditLogs();
    } catch (err) {
      console.error(
        'Failed to generate or save AI assessment:',
        err
      );

      const message =
        err.response?.data?.message ||
        err.response?.data?.error ||
        err.message ||
        'Unable to generate or save the AI assessment.';

      setAiError(message);
    } finally {
      setGeneratingAi(false);
    }
  };

  // Persist analyst review of the AI assessment.
  const handleReviewAiAssessment = async () => {
    if (!incident || reviewingAi || aiReviewed) {
      return;
    }

    if (!incident.aiPredictedCategory) {
      setAiError(
        'Please generate and save the AI assessment before reviewing it.'
      );
      return;
    }

    setReviewingAi(true);
    setAiError('');

    try {
      const res = await incidentsAPI.reviewAiAssessment(
        incident.id
      );

      if (!res.data) {
        throw new Error(
          'The server did not return the reviewed incident.'
        );
      }

      // Use the saved backend response as the source of truth.
      setIncident(res.data);
      setAiReviewed(Boolean(res.data.aiReviewed));

      await fetchAuditLogs();
    } catch (err) {
      console.error(
        'Failed to verify AI assessment:',
        err
      );

      const message =
        err.response?.data?.message ||
        err.response?.data?.error ||
        err.message ||
        'Unable to verify the AI assessment.';

      setAiError(message);
    } finally {
      setReviewingAi(false);
    }
  };

  // Delete incident.
  const handleDelete = async () => {
    const confirmed = window.confirm(
      'Are you sure you want to delete this incident? This action cannot be undone.'
    );

    if (!confirmed || deleting) {
      return;
    }

    setDeleting(true);

    try {
      await incidentsAPI.delete(id);
      navigate('/incidents');
    } catch (err) {
      console.error('Failed to delete incident:', err);
    } finally {
      setDeleting(false);
    }
  };

  // Format date.
  const formatDate = (dateStr) => {
    if (!dateStr) {
      return 'N/A';
    }

    const date = new Date(dateStr);

    if (Number.isNaN(date.getTime())) {
      return 'N/A';
    }

    return date.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const statusSteps = [
    'OPEN',
    'INVESTIGATING',
    'WAITING_EVIDENCE',
    'RESOLVED',
    'CLOSED'
  ];

  const currentStatusIndex = statusSteps.indexOf(
    incident?.status || 'OPEN'
  );

  if (loading) {
    return (
      <div className="page-container">
        <div className="loading-spinner">
          <div className="spinner" />
        </div>
      </div>
    );
  }

  if (!incident) {
    return null;
  }

  // Show the AI panel while generating, after an error,
  // or when an assessment/explanation is available.
  const showAiPanel = Boolean(
    generatingAi ||
    aiError ||
    aiSummaryText ||
    aiAnalysis
  );

  return (
    <div className="page-container">
      {/* Back button and action bar */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 'var(--space-4)'
        }}
      >
        <button
          className="btn btn-ghost"
          onClick={() => navigate('/incidents')}
        >
          <ArrowLeft size={16} />
          Back to Incidents
        </button>

        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => exportIncidentPDF(incident)}
          >
            <Download size={14} />
            PDF Report
          </button>

          <button
            className="btn btn-secondary btn-sm"
            onClick={async () => {
              await copyTextToClipboard(window.location.href);
              alert('Incident link copied to clipboard!');
            }}
          >
            <Share2 size={14} />
            Share Link
          </button>
        </div>
      </div>

      {/* Incident header */}
      <div
        className="card"
        style={{
          marginBottom: 'var(--space-6)',
          padding: 'var(--space-6)'
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            flexWrap: 'wrap',
            gap: '16px'
          }}
        >
          <div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                marginBottom: '8px',
                flexWrap: 'wrap'
              }}
            >
              <PriorityBadge priority={incident.priority || 'P3'} />
              <SeverityBadge severity={incident.severity} />
              <StatusBadge status={incident.status} />

              <CopyButton
                text={incident.id || id}
                ariaLabel="Copy Incident ID"
                iconSize={13}
                style={{
                  padding: '2px 8px',
                  fontSize: '12px',
                  borderRadius: '6px'
                }}
              >
                {({ copied }) => (
                  <>
                    <span>{incident.id || id}</span>
                    <span
                      style={{
                        fontSize: '10px',
                        color: copied ? '#10b981' : '#64748b'
                      }}
                    >
                      {copied ? 'Copied!' : 'Copy'}
                    </span>
                  </>
                )}
              </CopyButton>
            </div>

            <h1
              style={{
                fontSize: '1.75rem',
                fontWeight: 700,
                color: 'var(--color-text-primary)',
                margin: '4px 0'
              }}
            >
              {incident.title}
            </h1>

            <div
              style={{
                display: 'flex',
                gap: '16px',
                marginTop: '8px',
                color: '#94a3b8',
                fontSize: '0.875rem',
                flexWrap: 'wrap'
              }}
            >
              <span>
                Location:{' '}
                <strong>
                  {incident.location || 'Not specified'}
                </strong>
              </span>

              <span>
                Reported by:{' '}
                <strong>
                  {incident.reportedBy || 'Unknown'}
                </strong>
              </span>

              <span>
                Department:{' '}
                <strong>
                  {incident.department || 'SOC Team'}
                </strong>
              </span>

              <span>
                Assigned Analyst:{' '}
                <strong>
                  {incident.assignedToName ||
                    incident.assignedTo ||
                    'Unassigned'}
                </strong>
              </span>
            </div>
          </div>

          <button
            className="btn btn-secondary btn-sm"
            onClick={handleGenerateAiSummary}
            disabled={generatingAi}
          >
            <Bot size={16} />
            {generatingAi
              ? 'Generating AI Summary...'
              : 'AI Summary'}
          </button>
        </div>

        {/* Investigation lifecycle */}
        <div
          style={{
            marginTop: '24px',
            paddingTop: '20px',
            borderTop: '1px solid var(--color-border)'
          }}
        >
          <div
            style={{
              fontSize: '12px',
              fontWeight: 600,
              color: '#94a3b8',
              textTransform: 'uppercase',
              marginBottom: '12px'
            }}
          >
            Investigation Lifecycle Progress
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              position: 'relative'
            }}
          >
            {statusSteps.map((st, idx) => {
              const isPassed = idx <= currentStatusIndex;
              const isCurrent = idx === currentStatusIndex;

              return (
                <div
                  key={st}
                  onClick={() => handleStatusUpdate(st)}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    zIndex: 2,
                    cursor: 'pointer'
                  }}
                >
                  <div
                    style={{
                      width: '28px',
                      height: '28px',
                      borderRadius: '50%',
                      backgroundColor: isPassed
                        ? '#3b82f6'
                        : '#1e293b',
                      color: isPassed
                        ? '#ffffff'
                        : '#64748b',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '12px',
                      fontWeight: 700,
                      border: isCurrent
                        ? '3px solid #60a5fa'
                        : '2px solid #334155',
                      boxShadow: isCurrent
                        ? '0 0 12px rgba(59, 130, 246, 0.5)'
                        : 'none'
                    }}
                  >
                    {idx + 1}
                  </div>

                  <span
                    style={{
                      fontSize: '11px',
                      marginTop: '6px',
                      fontWeight: isCurrent ? 700 : 500,
                      color: isPassed ? '#f8fafc' : '#64748b'
                    }}
                  >
                    {st.replace(/_/g, ' ')}
                  </span>
                </div>
              );
            })}

            <div
              style={{
                position: 'absolute',
                top: '14px',
                left: '20px',
                right: '20px',
                height: '2px',
                backgroundColor: '#334155',
                zIndex: 1
              }}
            />
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div
        style={{
          display: 'flex',
          gap: '8px',
          borderBottom: '1px solid var(--color-border)',
          marginBottom: 'var(--space-6)',
          paddingBottom: '2px',
          flexWrap: 'wrap'
        }}
      >
        {[
          {
            id: 'overview',
            label: 'Overview',
            icon: FileText
          },
          {
            id: 'timeline',
            label: `Timeline (${auditLogs.length})`,
            icon: History
          },
          {
            id: 'comments',
            label: `Comments (${comments.length})`,
            icon: MessageSquare
          },
          {
            id: 'evidence',
            label: `Evidence Files (${attachments.length})`,
            icon: Paperclip
          }
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;

          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '10px 16px',
                border: 'none',
                background: 'none',
                borderBottom: isActive
                  ? '2px solid var(--color-primary, #6366f1)'
                  : '2px solid transparent',
                color: isActive
                  ? 'var(--color-primary, #6366f1)'
                  : 'var(--color-text-muted)',
                fontWeight: isActive ? 600 : 500,
                cursor: 'pointer',
                fontSize: '0.9rem'
              }}
            >
              <Icon size={16} />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Main content and sidebar */}
      <div className="detail-grid">
        <div className="detail-main">
          {/* OVERVIEW TAB */}
          {activeTab === 'overview' && (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '24px'
              }}
            >
              <div className="card">
                {/* AI error */}
                {aiError && (
                  <div
                    role="alert"
                    style={{
                      padding: '12px',
                      marginBottom: '16px',
                      borderRadius: '8px',
                      backgroundColor: 'rgba(239, 68, 68, 0.1)',
                      border: '1px solid rgba(239, 68, 68, 0.3)',
                      color: '#fca5a5',
                      fontSize: '0.85rem'
                    }}
                  >
                    {aiError}
                  </div>
                )}

                {/* AI assessment panel */}
                {showAiPanel && (
                  <div
                    style={{
                      backgroundColor: 'rgba(99, 102, 241, 0.08)',
                      border: '1px solid rgba(99, 102, 241, 0.28)',
                      borderRadius: '12px',
                      padding: '20px',
                      marginBottom: '24px'
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        marginBottom: '12px',
                        flexWrap: 'wrap',
                        gap: '8px'
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px',
                          fontWeight: 700,
                          color: '#818cf8',
                          fontSize: '1rem'
                        }}
                      >
                        <Bot size={20} />
                        AI Threat Intelligence & Safety Assessment
                      </div>

                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px',
                          flexWrap: 'wrap'
                        }}
                      >
                        {aiAnalysis?.confidenceScore != null && (
                          <span
                            style={{
                              backgroundColor: 'rgba(16, 185, 129, 0.15)',
                              color: '#34d399',
                              border: '1px solid rgba(16, 185, 129, 0.3)',
                              padding: '2px 10px',
                              borderRadius: '20px',
                              fontSize: '0.75rem',
                              fontWeight: 700
                            }}
                          >
                            {Math.round(
                              aiAnalysis.confidenceScore * 100
                            )}
                            % Confidence
                          </span>
                        )}

                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={handleReviewAiAssessment}
                          disabled={
                            reviewingAi ||
                            aiReviewed ||
                            !incident.aiPredictedCategory
                          }
                          style={{
                            fontSize: '0.75rem',
                            padding: '3px 10px',
                            color: aiReviewed
                              ? '#34d399'
                              : '#94a3b8',
                            borderColor: aiReviewed
                              ? 'rgba(16, 185, 129, 0.4)'
                              : 'var(--color-border)'
                          }}
                        >
                          <CheckCircle2 size={13} />

                          {reviewingAi
                            ? 'Saving Review...'
                            : aiReviewed
                              ? 'AI Classification Verified'
                              : 'Review AI Classification'}
                        </button>
                      </div>
                    </div>

                    {/* Loading message */}
                    {generatingAi && (
                      <p
                        style={{
                          color: '#93c5fd',
                          fontSize: '0.85rem',
                          margin: '0 0 12px'
                        }}
                      >
                        <Bot
                          size={15}
                          style={{ verticalAlign: 'middle' }}
                        />
                        {' '}
                        Analyzing incident details and generating
                        safety recommendations...
                      </p>
                    )}

                    {/* AI reviewer details */}
                    {aiReviewed && (
                      <div
                        style={{
                          padding: '10px 12px',
                          marginBottom: '14px',
                          borderRadius: '8px',
                          backgroundColor: 'rgba(16, 185, 129, 0.08)',
                          border: '1px solid rgba(16, 185, 129, 0.2)',
                          color: '#6ee7b7',
                          fontSize: '0.8rem'
                        }}
                      >
                        <strong>Reviewed by:</strong>{' '}
                        {incident.aiReviewedBy || 'Authorized analyst'}

                        {incident.aiReviewedAt && (
                          <>
                            <br />
                            <strong>Reviewed at:</strong>{' '}
                            {formatDate(incident.aiReviewedAt)}
                          </>
                        )}
                      </div>
                    )}

                    <p
                      style={{
                        margin: '0 0 14px',
                        fontSize: '0.9rem',
                        color: '#e2e8f0',
                        lineHeight: 1.6
                      }}
                    >
                      {aiSummaryText ||
                        (generatingAi
                          ? 'Generating AI assessment...'
                          : 'AI assessment generated. No explanation was returned.')}
                    </p>

                    {/* AI classification metrics */}
                    {aiAnalysis && (
                      <div
                        style={{
                          display: 'grid',
                          gridTemplateColumns:
                            'repeat(auto-fit, minmax(130px, 1fr))',
                          gap: '12px',
                          marginBottom: '16px'
                        }}
                      >
                        <div className="card">
                          <div className="detail-field-label">
                            Predicted Category
                          </div>
                          <strong>
                            {(aiAnalysis.predictedCategory || 'N/A')
                              .replace(/_/g, ' ')}
                          </strong>
                        </div>

                        <div className="card">
                          <div className="detail-field-label">
                            AI Severity
                          </div>
                          <strong>
                            {aiAnalysis.predictedSeverity || 'N/A'}
                          </strong>
                        </div>

                        <div className="card">
                          <div className="detail-field-label">
                            Suggested Risk
                          </div>
                          <strong>
                            {aiAnalysis.suggestedRiskScore ?? 'N/A'}
                            {aiAnalysis.suggestedRiskScore != null
                              ? '/100'
                              : ''}
                          </strong>
                        </div>

                        <div className="card">
                          <div className="detail-field-label">
                            Suggested Priority
                          </div>
                          <strong>
                            {aiAnalysis.suggestedPriority || 'N/A'}
                          </strong>
                        </div>
                      </div>
                    )}

                    {/* Matched threat indicators */}
                    {aiAnalysis?.matchedIndicators?.length > 0 && (
                      <div
                        style={{
                          display: 'flex',
                          flexWrap: 'wrap',
                          gap: '6px',
                          alignItems: 'center',
                          marginBottom: '14px'
                        }}
                      >
                        <span
                          style={{
                            fontSize: '0.75rem',
                            fontWeight: 600,
                            color: '#94a3b8'
                          }}
                        >
                          Matched Threat Indicators:
                        </span>

                        {aiAnalysis.matchedIndicators.map(
                          (ind, idx) => (
                            <span
                              key={`${ind}-${idx}`}
                              style={{
                                backgroundColor:
                                  'rgba(59, 130, 246, 0.15)',
                                color: '#93c5fd',
                                padding: '2px 8px',
                                borderRadius: '4px',
                                fontSize: '0.75rem',
                                fontFamily: 'monospace',
                                border:
                                  '1px solid rgba(59, 130, 246, 0.25)'
                              }}
                            >
                              {ind}
                            </span>
                          )
                        )}
                      </div>
                    )}

                    {/* Safety recommendations */}
                    {aiAnalysis?.recommendations?.length > 0 && (
                      <div
                        style={{
                          borderTop:
                            '1px solid rgba(99, 102, 241, 0.2)',
                          paddingTop: '12px',
                          marginTop: '12px'
                        }}
                      >
                        <div
                          style={{
                            fontSize: '0.85rem',
                            fontWeight: 600,
                            color: '#38bdf8',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px',
                            marginBottom: '8px'
                          }}
                        >
                          <ShieldAlert size={16} />
                          Defence Safety Recommendations & Containment
                          Directives:
                        </div>

                        <ul
                          style={{
                            margin: 0,
                            paddingLeft: '22px',
                            fontSize: '0.825rem',
                            color: '#cbd5e1',
                            lineHeight: 1.6
                          }}
                        >
                          {aiAnalysis.recommendations.map(
                            (rec, idx) => (
                              <li
                                key={idx}
                                style={{ marginBottom: '4px' }}
                              >
                                {rec}
                              </li>
                            )
                          )}
                        </ul>
                      </div>
                    )}

                    <p
                      style={{
                        marginTop: '14px',
                        marginBottom: 0,
                        fontSize: '0.72rem',
                        color: '#94a3b8'
                      }}
                    >
                      This is a preliminary rule-based AI assessment.
                      An authorized analyst should verify the findings
                      before taking action.
                    </p>
                  </div>
                )}

                {/* Incident description */}
                <div className="detail-field">
                  <div className="detail-field-label">
                    Description
                  </div>

                  <div
                    className="detail-field-value"
                    style={{
                      whiteSpace: 'pre-wrap',
                      lineHeight: 1.6
                    }}
                  >
                    {incident.description}
                  </div>
                </div>

                {/* Incident information */}
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: 'var(--space-6)',
                    marginTop: '24px'
                  }}
                >
                  <div className="detail-field">
                    <div className="detail-field-label">
                      Category
                    </div>

                    <div className="detail-field-value">
                      {(incident.category || 'N/A').replace(/_/g, ' ')}
                    </div>
                  </div>

                  <div className="detail-field">
                    <div className="detail-field-label">
                      Location
                    </div>

                    <div
                      className="detail-field-value"
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 'var(--space-2)'
                      }}
                    >
                      <MapPin
                        size={14}
                        style={{
                          color: 'var(--color-text-muted)'
                        }}
                      />
                      {incident.location || 'Not specified'}
                    </div>
                  </div>

                  <div className="detail-field">
                    <div className="detail-field-label">
                      Reported By
                    </div>

                    <div
                      className="detail-field-value"
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 'var(--space-2)'
                      }}
                    >
                      <User
                        size={14}
                        style={{
                          color: 'var(--color-text-muted)'
                        }}
                      />
                      {incident.reportedBy || 'Unknown'}
                    </div>
                  </div>

                  <div className="detail-field">
                    <div className="detail-field-label">
                      Created At
                    </div>

                    <div
                      className="detail-field-value"
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 'var(--space-2)'
                      }}
                    >
                      <Clock
                        size={14}
                        style={{
                          color: 'var(--color-text-muted)'
                        }}
                      />
                      {formatDate(incident.createdAt)}
                    </div>
                  </div>
                </div>
              </div>

              {/* Investigation checklist */}
              <div className="card">
                <h3
                  style={{
                    fontSize: '1rem',
                    fontWeight: 600,
                    marginBottom: '16px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px'
                  }}
                >
                  <CheckSquare
                    size={18}
                    style={{ color: '#3b82f6' }}
                  />
                  SOC Investigation Checklist
                </h3>

                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '10px'
                  }}
                >
                  {(incident.checklist || []).map((item) => (
                    <div
                      key={item.id}
                      onClick={() => handleToggleChecklist(item.id)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '12px 16px',
                        borderRadius: '8px',
                        backgroundColor: item.completed
                          ? 'rgba(16, 185, 129, 0.08)'
                          : 'rgba(255,255,255,0.02)',
                        border: item.completed
                          ? '1px solid rgba(16, 185, 129, 0.2)'
                          : '1px solid var(--color-border)',
                        cursor: 'pointer'
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '12px'
                        }}
                      >
                        {item.completed ? (
                          <CheckSquare
                            size={18}
                            style={{ color: '#10b981' }}
                          />
                        ) : (
                          <Square
                            size={18}
                            style={{ color: '#64748b' }}
                          />
                        )}

                        <span
                          style={{
                            fontSize: '14px',
                            textDecoration: item.completed
                              ? 'line-through'
                              : 'none',
                            color: item.completed
                              ? '#94a3b8'
                              : '#f8fafc'
                          }}
                        >
                          {item.title}
                        </span>
                      </div>

                      {item.completed && (
                        <span
                          style={{
                            fontSize: '11px',
                            color: '#10b981',
                            fontWeight: 600
                          }}
                        >
                          Completed by {item.completedBy || 'Analyst'}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Related incidents */}
              {relatedIncidents.length > 0 && (
                <div className="card">
                  <h3
                    style={{
                      fontSize: '1rem',
                      fontWeight: 600,
                      marginBottom: '16px'
                    }}
                  >
                    Related Historical Incidents
                  </h3>

                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns:
                        'repeat(auto-fill, minmax(220px, 1fr))',
                      gap: '12px'
                    }}
                  >
                    {relatedIncidents.map((rel) => (
                      <Link
                        key={rel.id}
                        to={`/incidents/${rel.id}`}
                        style={{
                          display: 'block',
                          padding: '12px',
                          borderRadius: '8px',
                          border:
                            '1px solid var(--color-border)',
                          backgroundColor:
                            'rgba(255,255,255,0.02)',
                          textDecoration: 'none',
                          color: 'inherit'
                        }}
                      >
                        <div
                          style={{
                            display: 'flex',
                            gap: '6px',
                            marginBottom: '6px'
                          }}
                        >
                          <SeverityBadge severity={rel.severity} />
                          <StatusBadge status={rel.status} />
                        </div>

                        <div
                          style={{
                            fontSize: '13px',
                            fontWeight: 600,
                            color: '#f8fafc',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap'
                          }}
                        >
                          {rel.title}
                        </div>

                        <div
                          style={{
                            fontSize: '11px',
                            color: '#94a3b8',
                            marginTop: '4px'
                          }}
                        >
                          {rel.category
                            ? rel.category.replace(/_/g, ' ')
                            : 'Incident'}
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TIMELINE TAB */}
          {activeTab === 'timeline' && (
            <div className="card">
              <h3
                style={{
                  fontSize: '1rem',
                  fontWeight: 600,
                  marginBottom: '20px'
                }}
              >
                Investigation History
              </h3>

              <div
                style={{
                  position: 'relative',
                  paddingLeft: '24px',
                  borderLeft: '2px solid var(--color-border)'
                }}
              >
                {auditLogs.length === 0 ? (
                  <p style={{ color: '#94a3b8' }}>
                    No timeline events recorded yet.
                  </p>
                ) : (
                  auditLogs.map((log) => (
                    <div
                      key={log.id}
                      style={{
                        marginBottom: '24px',
                        position: 'relative'
                      }}
                    >
                      <span
                        style={{
                          position: 'absolute',
                          left: '-31px',
                          top: '2px',
                          width: '12px',
                          height: '12px',
                          borderRadius: '50%',
                          backgroundColor:
                            'var(--color-primary, #6366f1)',
                          border:
                            '3px solid var(--color-bg-surface, #1e293b)'
                        }}
                      />

                      <div
                        style={{
                          fontSize: '0.85rem',
                          fontWeight: 600,
                          color: '#f8fafc'
                        }}
                      >
                        {log.description}
                      </div>

                      <div
                        style={{
                          fontSize: '0.75rem',
                          color: '#94a3b8',
                          marginTop: '4px'
                        }}
                      >
                        By{' '}
                        <strong>
                          {log.actorName || log.actorUsername}
                        </strong>
                        {' • '}
                        {formatDate(log.timestamp)}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* COMMENTS TAB */}
          {activeTab === 'comments' && (
            <div className="card">
              <h3
                style={{
                  fontSize: '1rem',
                  fontWeight: 600,
                  marginBottom: '20px'
                }}
              >
                Investigation Discussion
              </h3>

              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '16px',
                  marginBottom: '24px'
                }}
              >
                {comments.length === 0 ? (
                  <p style={{ color: '#94a3b8' }}>
                    No comments added yet. Start the investigation
                    discussion below.
                  </p>
                ) : (
                  comments.map((c) => (
                    <div
                      key={c.id}
                      style={{
                        backgroundColor:
                          'rgba(255,255,255,0.03)',
                        padding: '16px',
                        borderRadius: '8px',
                        border:
                          '1px solid var(--color-border)'
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          marginBottom: '8px'
                        }}
                      >
                        <strong
                          style={{
                            fontSize: '0.85rem',
                            color: '#6366f1'
                          }}
                        >
                          {c.authorFullName || c.authorUsername}
                        </strong>

                        <span
                          style={{
                            fontSize: '0.75rem',
                            color: '#64748b'
                          }}
                        >
                          {formatDate(c.createdAt)}
                        </span>
                      </div>

                      <p
                        style={{
                          margin: 0,
                          fontSize: '0.9rem',
                          color: '#cbd5e1',
                          lineHeight: 1.5
                        }}
                      >
                        {c.content}
                      </p>
                    </div>
                  ))
                )}
              </div>

              {!isUser() && (
<form
                onSubmit={handleAddComment}
                style={{
                  display: 'flex',
                  gap: '12px'
                }}
              >
                <input
                  type="text"
                  className="form-control"
                  placeholder="Type a comment or status note..."
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  style={{ flex: 1 }}
                />

                <button
                  className="btn btn-primary"
                  type="submit"
                  disabled={
                    submittingComment || !newComment.trim()
                  }
                >
                  <Send size={16} />
                  Post
                </button>
              </form>
)}
            </div>
          )}

          {/* EVIDENCE TAB */}
          {activeTab === 'evidence' && (
            <div className="card">
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: '20px'
                }}
              >
                <h3
                  style={{
                    fontSize: '1rem',
                    fontWeight: 600,
                    margin: 0
                  }}
                >
                  Evidence Attachments
                </h3>

                <label
                  className="btn btn-primary btn-sm"
                  style={{ cursor: 'pointer' }}
                >
                  <UploadCloud size={16} />
                  {uploadingFile
                    ? 'Uploading...'
                    : 'Upload Evidence'}

                  <input
                    type="file"
                    onChange={handleFileUpload}
                    style={{ display: 'none' }}
                    disabled={uploadingFile}
                  />
                </label>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns:
                    'repeat(auto-fill, minmax(200px, 1fr))',
                  gap: '16px'
                }}
              >
                {attachments.length === 0 ? (
                  <p
                    style={{
                      color: '#94a3b8',
                      gridColumn: '1/-1'
                    }}
                  >
                    No evidence uploaded yet. Attach logs,
                    screenshots, or reports above.
                  </p>
                ) : (
                  attachments.map((att) => (
                    <div
                      key={att.id}
                      style={{
                        border:
                          '1px solid var(--color-border)',
                        borderRadius: '8px',
                        padding: '12px',
                        backgroundColor:
                          'rgba(255,255,255,0.02)'
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px',
                          marginBottom: '8px'
                        }}
                      >
                        <FileText
                          size={20}
                          style={{ color: '#6366f1' }}
                        />

                        <div
                          style={{
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                            fontSize: '0.85rem',
                            fontWeight: 600
                          }}
                        >
                          {att.originalName}
                        </div>
                      </div>

                      <div
                        style={{
                          fontSize: '0.75rem',
                          color: '#64748b',
                          marginBottom: '12px'
                        }}
                      >
                        {(att.fileSize / 1024).toFixed(1)} KB
                        {' • '}
                        {att.uploadedBy}
                      </div>

                      <a
                        href={`${API_BASE_URL}/attachments/${att.id}/download`}
                        target="_blank"
                        rel="noreferrer"
                        className="btn btn-secondary btn-sm"
                        style={{
                          width: '100%',
                          justifyContent: 'center'
                        }}
                      >
                        View File
                      </a>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* SIDEBAR */}
        <div className="detail-sidebar">
          {/* Risk score */}
          <div
            className="card"
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              padding: 'var(--space-6)'
            }}
          >
            <h3
              style={{
                fontSize: 'var(--font-size-xs)',
                fontWeight: 600,
                color: 'var(--color-text-muted)',
                textTransform: 'uppercase',
                marginBottom: '16px'
              }}
            >
              Risk Assessment Score
            </h3>

            <RiskGauge
              score={incident.riskScore}
              size={130}
            />
          </div>

          {/* Analyst assignment */}
          {!isUser() && (
<div className="card">
            <h3
              style={{
                fontSize: 'var(--font-size-xs)',
                fontWeight: 600,
                color: 'var(--color-text-muted)',
                textTransform: 'uppercase',
                marginBottom: '12px'
              }}
            >
              Assign Analyst
            </h3>

            <div
              style={{
                display: 'flex',
                gap: '8px'
              }}
            >
              <input
                type="text"
                className="form-control"
                placeholder="Analyst username..."
                value={assignedAnalyst}
                onChange={(e) =>
                  setAssignedAnalyst(e.target.value)
                }
                style={{
                  flex: 1,
                  fontSize: '0.85rem'
                }}
              />

              <button
                className="btn btn-secondary btn-sm"
                onClick={handleAssignAnalyst}
                disabled={updatingAnalyst}
              >
                <UserPlus size={14} />
                Assign
              </button>
            </div>
          </div>
)}

          {/* Status pipeline and admin actions */}
          {!isUser() && (
<div className="card">
            <h3
              style={{
                fontSize: 'var(--font-size-xs)',
                fontWeight: 600,
                color: 'var(--color-text-muted)',
                textTransform: 'uppercase',
                marginBottom: '12px'
              }}
            >
              Update Status Pipeline
            </h3>

            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 'var(--space-2)'
              }}
            >
              {statusSteps.map((st) => (
                <button
                  key={st}
                  className={`btn btn-sm ${
                    incident.status === st
                      ? 'btn-primary'
                      : 'btn-secondary'
                  }`}
                  onClick={() => handleStatusUpdate(st)}
                  disabled={
                    updatingStatus || incident.status === st
                  }
                  style={{
                    justifyContent: 'flex-start'
                  }}
                >
                  {st === 'RESOLVED' && (
                    <CheckCircle size={14} />
                  )}

                  {st === 'INVESTIGATING' && (
                    <Search size={14} />
                  )}

                  {st === 'OPEN' && (
                    <AlertTriangle size={14} />
                  )}

                  {st.replace(/_/g, ' ')}
                </button>
              ))}

              {isAdmin() && (
                <>
                  <hr
                    style={{
                      border: 'none',
                      borderTop:
                        '1px solid var(--color-border)',
                      margin: '12px 0'
                    }}
                  />

                  <button
                    className="btn btn-danger btn-sm"
                    onClick={handleDelete}
                    disabled={deleting}
                  >
                    <Trash2 size={14} />
                    {deleting
                      ? 'Deleting...'
                      : 'Delete Incident'}
                  </button>
                </>
              )}
            </div>
          </div>
)}
        </div>
      </div>
    </div>
  );
}
