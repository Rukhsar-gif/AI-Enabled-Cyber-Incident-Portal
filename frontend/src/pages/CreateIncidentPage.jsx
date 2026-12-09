import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { incidentsAPI, analysisAPI, categoriesAPI } from '../api/client';
import RiskGauge from '../components/RiskGauge';
import PriorityBadge from '../components/PriorityBadge';
import { Send, CheckCircle, Bot, Sparkles, AlertCircle, ShieldAlert } from 'lucide-react';

const SEVERITIES = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];

// Fallback list, used if the category service cannot be reached.
const DEFAULT_CATEGORIES = [
  'MALWARE',
  'PHISHING',
  'RANSOMWARE',
  'UNAUTHORIZED_ACCESS',
  'DATA_BREACH',
  'NETWORK_INTRUSION',
  'INSIDER_THREAT',
  'DENIAL_OF_SERVICE',
  'SUSPICIOUS_ACTIVITY',
  'OTHER'
];

const ASSET_CRITICALITIES = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];

const PRIORITIES = ['P1', 'P2', 'P3', 'P4'];

export default function CreateIncidentPage() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    location: '',
    severity: '',
    priority: '',
    category: '',
    affectedAsset: '',
    assetCriticality: '',
  });

  const [errors, setErrors] = useState({});
  const [categories, setCategories] = useState(DEFAULT_CATEGORIES);
  const [loading, setLoading] = useState(false);
  const [isWakingUp, setIsWakingUp] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [success, setSuccess] = useState(false);
  const [aiSuggesting, setAiSuggesting] = useState(false);
  const [aiReasoning, setAiReasoning] = useState('');
  const [aiAnalysis, setAiAnalysis] = useState(null);

  const coldStartTimerRef = useRef(null);

  // Load admin-managed categories (falls back to the built-in list).
  useEffect(() => {
    let ignore = false;

    categoriesAPI.getAll()
      .then((res) => {
        const names = (res.data || []).map((c) => c.name);
        if (!ignore && names.length > 0) {
          setCategories(names);
        }
      })
      .catch(() => {});

    return () => {
      ignore = true;
    };
  }, []);

  useEffect(() => {
    return () => {
      if (coldStartTimerRef.current) {
        clearTimeout(coldStartTimerRef.current);
      }
    };
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData(prev => ({
      ...prev,
      [name]: value
    }));

    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }

    if (submitError) {
      setSubmitError('');
    }
  };

  // Matches backend IncidentService.calculateRiskScore()
  const calculatePreviewRisk = () => {
    let score = 0;

    // Severity contribution
    if (formData.severity === 'CRITICAL') score += 50;
    else if (formData.severity === 'HIGH') score += 35;
    else if (formData.severity === 'MEDIUM') score += 20;
    else if (formData.severity === 'LOW') score += 10;

    // Category contribution
    if (
      formData.category === 'RANSOMWARE' ||
      formData.category === 'DATA_BREACH'
    ) {
      score += 30;
    } else if (
      formData.category === 'NETWORK_INTRUSION' ||
      formData.category === 'UNAUTHORIZED_ACCESS'
    ) {
      score += 25;
    } else if (
      formData.category === 'MALWARE' ||
      formData.category === 'DENIAL_OF_SERVICE' ||
      formData.category === 'INSIDER_THREAT'
    ) {
      score += 20;
    } else if (
      formData.category === 'PHISHING' ||
      formData.category === 'SUSPICIOUS_ACTIVITY'
    ) {
      score += 15;
    } else if (formData.category === 'OTHER') {
      score += 10;
    }

    // Defence asset criticality contribution
    if (formData.assetCriticality === 'CRITICAL') score += 20;
    else if (formData.assetCriticality === 'HIGH') score += 15;
    else if (formData.assetCriticality === 'MEDIUM') score += 10;
    else if (formData.assetCriticality === 'LOW') score += 5;

    return Math.min(score, 100);
  };

  const calculatePriorityPreview = () => {
    if (formData.priority) return formData.priority;

    const score = calculatePreviewRisk();

    if (formData.severity === 'CRITICAL' || score >= 70) return 'P1';
    if (formData.severity === 'HIGH' || score >= 50) return 'P2';
    if (formData.severity === 'MEDIUM' || score >= 30) return 'P3';

    return 'P4';
  };

  const handleAiSuggest = async () => {
    if (!formData.description.trim() && !formData.title.trim()) {
      setErrors({
        description: 'Enter title or description first for AI threat analysis.'
      });
      return;
    }

    setAiSuggesting(true);

    try {
      const res = await analysisAPI.analyze({
        title: formData.title,
        text: formData.description,
        currentCategory: formData.category,
        currentSeverity: formData.severity,
        affectedAsset: formData.affectedAsset
      });

      const data = res.data;
      setAiAnalysis(data);

      setFormData(prev => ({
        ...prev,
        severity: data.predictedSeverity || prev.severity || 'MEDIUM',
        category: data.predictedCategory || prev.category || 'OTHER',
        priority: data.suggestedPriority || prev.priority || 'P3',
        assetCriticality: data.predictedSeverity === 'CRITICAL' ? 'CRITICAL' : (data.predictedSeverity === 'HIGH' ? 'HIGH' : prev.assetCriticality || 'MEDIUM'),
      }));

      const pct = Math.round((data.confidenceScore || 0.85) * 100);
      setAiReasoning(
        `AI Threat Classification (${pct}% confidence): ${data.explanation}`
      );
    } catch (err) {
      console.warn('Backend AI analysis endpoint unavailable, using heuristic fallback:', err);
      const text = (formData.title + ' ' + formData.description).toLowerCase();
      let suggestedSev = 'MEDIUM';
      let suggestedCat = 'SUSPICIOUS_ACTIVITY';
      let suggestedAssetCriticality = 'MEDIUM';

      if (text.includes('ransomware') || text.includes('encrypted') || text.includes('bitcoin')) {
        suggestedSev = 'CRITICAL';
        suggestedCat = 'RANSOMWARE';
        suggestedAssetCriticality = 'CRITICAL';
      } else if (text.includes('data breach') || text.includes('exfiltration') || text.includes('stolen data')) {
        suggestedSev = 'CRITICAL';
        suggestedCat = 'DATA_BREACH';
        suggestedAssetCriticality = 'HIGH';
      } else if (text.includes('network intrusion') || text.includes('intrusion') || text.includes('port scan')) {
        suggestedSev = 'HIGH';
        suggestedCat = 'NETWORK_INTRUSION';
        suggestedAssetCriticality = 'HIGH';
      } else if (text.includes('malware') || text.includes('trojan') || text.includes('backdoor')) {
        suggestedSev = 'HIGH';
        suggestedCat = 'MALWARE';
        suggestedAssetCriticality = 'HIGH';
      } else if (text.includes('ddos') || text.includes('denial of service')) {
        suggestedSev = 'HIGH';
        suggestedCat = 'DENIAL_OF_SERVICE';
        suggestedAssetCriticality = 'HIGH';
      } else if (text.includes('phishing') || text.includes('credential') || text.includes('fake login')) {
        suggestedSev = 'MEDIUM';
        suggestedCat = 'PHISHING';
        suggestedAssetCriticality = 'MEDIUM';
      }

      setFormData(prev => ({
        ...prev,
        severity: suggestedSev,
        category: suggestedCat,
        assetCriticality: suggestedAssetCriticality,
        priority: suggestedSev === 'CRITICAL' ? 'P1' : (suggestedSev === 'HIGH' ? 'P2' : 'P3')
      }));

      setAiReasoning(
        `AI Auto-Classification (Heuristic): Classified as ${suggestedCat.replace(/_/g, ' ')} (${suggestedSev} severity).`
      );
    } finally {
      setAiSuggesting(false);
    }
  };

  const validate = () => {
    const newErrors = {};

    if (!formData.title.trim()) {
      newErrors.title = 'Title is required';
    }

    if (!formData.description.trim()) {
      newErrors.description = 'Description is required';
    }

    if (!formData.severity) {
      newErrors.severity = 'Select a severity level';
    }

    if (!formData.category) {
      newErrors.category = 'Select a category';
    }

    if (!formData.affectedAsset.trim()) {
      newErrors.affectedAsset = 'Affected defence asset is required';
    }

    if (!formData.assetCriticality) {
      newErrors.assetCriticality = 'Select asset criticality';
    }

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validate()) return;

    setLoading(true);
    setSubmitError('');
    setIsWakingUp(false);

    if (coldStartTimerRef.current) {
      clearTimeout(coldStartTimerRef.current);
    }

    coldStartTimerRef.current = setTimeout(() => {
      setIsWakingUp(true);
    }, 4500);

    try {
      await incidentsAPI.create({
        ...formData,
        aiSummary: aiAnalysis?.explanation || aiReasoning || null,
      });

      if (coldStartTimerRef.current) {
        clearTimeout(coldStartTimerRef.current);
      }

      setIsWakingUp(false);
      setSuccess(true);

      setTimeout(() => {
        navigate('/incidents');
      }, 1500);
    } catch (err) {
      console.error('Failed to create incident:', err);

      if (coldStartTimerRef.current) {
        clearTimeout(coldStartTimerRef.current);
      }

      setIsWakingUp(false);

      const fieldErrors = err.response?.data?.fieldErrors;

      if (fieldErrors) {
        setErrors(fieldErrors);
      }

      setSubmitError(
        'Unable to submit the incident right now. Please try again.'
      );
    } finally {
      if (coldStartTimerRef.current) {
        clearTimeout(coldStartTimerRef.current);
      }

      setLoading(false);
      setIsWakingUp(false);
    }
  };

  if (success) {
    return (
      <div className="success-overlay">
        <div className="success-card">
          <div className="success-icon">
            <CheckCircle size={32} />
          </div>

          <h2
            style={{
              fontSize: 'var(--font-size-xl)',
              fontWeight: 700,
              marginBottom: 'var(--space-2)'
            }}
          >
            Defence Incident Reported
          </h2>

          <p
            style={{
              color: 'var(--color-text-secondary)',
              fontSize: 'var(--font-size-sm)'
            }}
          >
            Redirecting to incidents list...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <div
        className="page-header"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}
      >
        <div>
          <h1>Report New Cyber Incident</h1>
          <p>
            Submit a defence cyber security incident for AI-assisted
            investigation and response
          </p>
        </div>

        <button
          type="button"
          className="btn btn-secondary"
          onClick={handleAiSuggest}
          disabled={aiSuggesting}
          style={{
            gap: '8px',
            color: '#818cf8',
            borderColor: 'rgba(129, 140, 248, 0.4)'
          }}
        >
          <Sparkles size={16} />
          {aiSuggesting ? 'Analyzing with AI...' : 'AI Auto-Suggest'}
        </button>
      </div>

      {aiReasoning && (
        <div
          style={{
            padding: '16px 20px',
            backgroundColor: 'rgba(99, 102, 241, 0.12)',
            border: '1px solid rgba(99, 102, 241, 0.35)',
            borderRadius: '12px',
            marginBottom: '24px',
            color: '#e2e8f0',
            boxShadow: '0 4px 16px rgba(99, 102, 241, 0.1)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
            <Bot size={20} style={{ color: '#818cf8', flexShrink: 0 }} />
            <span style={{ fontWeight: 600, color: '#a5b4fc', fontSize: '0.95rem' }}>
              AI Threat Intelligence Assessment
            </span>
          </div>

          <p style={{ margin: '0 0 12px 0', fontSize: '0.875rem', lineHeight: 1.5, color: '#e2e8f0' }}>
            {aiReasoning}
          </p>

          {aiAnalysis?.matchedIndicators?.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center', marginBottom: '12px' }}>
              <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#94a3b8', marginRight: '4px' }}>
                Detected Indicators:
              </span>
              {aiAnalysis.matchedIndicators.map((ind, idx) => (
                <span
                  key={idx}
                  style={{
                    backgroundColor: 'rgba(59, 130, 246, 0.18)',
                    color: '#93c5fd',
                    padding: '2px 8px',
                    borderRadius: '4px',
                    fontSize: '0.75rem',
                    fontFamily: 'monospace',
                    border: '1px solid rgba(59, 130, 246, 0.3)',
                  }}
                >
                  {ind}
                </span>
              ))}
            </div>
          )}

          {aiAnalysis?.recommendations?.length > 0 && (
            <div style={{ borderTop: '1px solid rgba(99, 102, 241, 0.25)', paddingTop: '10px', marginTop: '10px' }}>
              <span style={{ fontSize: '0.8rem', fontWeight: 600, color: '#38bdf8', display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
                <ShieldAlert size={14} /> Immediate Defence Safety Guidance:
              </span>
              <ul style={{ margin: 0, paddingLeft: '20px', fontSize: '0.8125rem', color: '#cbd5e1', lineHeight: 1.6 }}>
                {aiAnalysis.recommendations.slice(0, 3).map((rec, idx) => (
                  <li key={idx}>{rec}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {loading && isWakingUp && (
        <div
          role="status"
          aria-live="polite"
          style={{
            padding: '14px 18px',
            backgroundColor: 'rgba(6, 182, 212, 0.12)',
            border: '1px solid rgba(6, 182, 212, 0.3)',
            borderRadius: 'var(--radius-lg, 14px)',
            marginBottom: '20px',
            fontSize: 'var(--font-size-sm, 0.875rem)',
            color: '#e2e8f0',
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            boxShadow: '0 4px 12px rgba(6, 182, 212, 0.1)'
          }}
        >
          <div
            className="spinner"
            style={{
              width: 18,
              height: 18,
              borderWidth: 2,
              borderColor: 'rgba(6, 182, 212, 0.3)',
              borderTopColor: '#06b6d4',
              flexShrink: 0
            }}
          />

          <div>
            <span
              style={{
                fontWeight: 600,
                color: '#22d3ee'
              }}
            >
              Connecting to backend services, please wait...
            </span>

            <span
              style={{
                marginLeft: '8px',
                color: '#94a3b8',
                fontSize: '0.8125rem'
              }}
            >
              The server is waking up. Please wait rather than clicking
              Submit again.
            </span>
          </div>
        </div>
      )}

      {submitError && (
        <div
          role="alert"
          style={{
            padding: '14px 18px',
            backgroundColor:
              'var(--color-critical-bg, rgba(239, 68, 68, 0.12))',
            border:
              '1px solid var(--color-critical-border, rgba(239, 68, 68, 0.3))',
            borderRadius: 'var(--radius-lg, 14px)',
            marginBottom: '20px',
            fontSize: 'var(--font-size-sm, 0.875rem)',
            color: '#fca5a5',
            display: 'flex',
            alignItems: 'center',
            gap: '12px'
          }}
        >
          <AlertCircle
            size={20}
            style={{
              color: 'var(--color-critical, #ef4444)',
              flexShrink: 0
            }}
          />

          <div style={{ flex: 1 }}>
            <span
              style={{
                fontWeight: 600,
                color: '#fca5a5'
              }}
            >
              {submitError}
            </span>

            <span
              style={{
                marginLeft: '8px',
                color: '#cbd5e1',
                fontSize: '0.8125rem'
              }}
            >
              Your form data has been preserved.
            </span>
          </div>
        </div>
      )}

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 300px',
          gap: 'var(--space-8)'
        }}
      >
        <div className="card animate-fade-in">
          <form onSubmit={handleSubmit}>
            {/* Incident Title */}
            <div className="form-group">
              <label
                className="form-label"
                htmlFor="incident-title"
              >
                Incident Title *
              </label>

              <input
                id="incident-title"
                type="text"
                name="title"
                className="form-input"
                placeholder="e.g. Unauthorized access detected on Defence Network Server"
                value={formData.title}
                onChange={handleChange}
              />

              {errors.title && (
                <div className="form-error">
                  {errors.title}
                </div>
              )}
            </div>

            {/* Description */}
            <div className="form-group">
              <label
                className="form-label"
                htmlFor="incident-description"
              >
                Description *
              </label>

              <textarea
                id="incident-description"
                name="description"
                className="form-textarea"
                placeholder="Describe the cyber incident, observed indicators, affected systems, suspicious activity, and initial findings..."
                value={formData.description}
                onChange={handleChange}
                rows={5}
              />

              {errors.description && (
                <div className="form-error">
                  {errors.description}
                </div>
              )}
            </div>

            {/* Location */}
            <div className="form-group">
              <label
                className="form-label"
                htmlFor="incident-location"
              >
                Location
              </label>

              <input
                id="incident-location"
                type="text"
                name="location"
                className="form-input"
                placeholder="e.g., Defence Data Center, Building A, Network Operations Center"
                value={formData.location}
                onChange={handleChange}
              />
            </div>

            {/* Defence Asset */}
            <div className="form-group">
              <label
                className="form-label"
                htmlFor="affected-asset"
              >
                Affected Defence Asset *
              </label>

              <input
                id="affected-asset"
                type="text"
                name="affectedAsset"
                className="form-input"
                placeholder="e.g., Mission Server, Defence Network, Database Server, Secure Endpoint"
                value={formData.affectedAsset}
                onChange={handleChange}
              />

              {errors.affectedAsset && (
                <div className="form-error">
                  {errors.affectedAsset}
                </div>
              )}
            </div>

            {/* Severity / Priority / Category */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr 1fr',
                gap: 'var(--space-4)'
              }}
            >
              {/* Severity */}
              <div className="form-group">
                <label
                  className="form-label"
                  htmlFor="incident-severity"
                >
                  Severity Level *
                </label>

                <select
                  id="incident-severity"
                  name="severity"
                  className="form-select"
                  value={formData.severity}
                  onChange={handleChange}
                >
                  <option value="">
                    Select severity
                  </option>

                  {SEVERITIES.map(s => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>

                {errors.severity && (
                  <div className="form-error">
                    {errors.severity}
                  </div>
                )}
              </div>

              {/* Priority */}
              <div className="form-group">
                <label
                  className="form-label"
                  htmlFor="incident-priority"
                >
                  Priority
                </label>

                <select
                  id="incident-priority"
                  name="priority"
                  className="form-select"
                  value={formData.priority}
                  onChange={handleChange}
                >
                  <option value="">
                    Auto-Assign ({calculatePriorityPreview()})
                  </option>

                  {PRIORITIES.map(p => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>

              {/* Category */}
              <div className="form-group">
                <label
                  className="form-label"
                  htmlFor="incident-category"
                >
                  Threat Category *
                </label>

                <select
                  id="incident-category"
                  name="category"
                  className="form-select"
                  value={formData.category}
                  onChange={handleChange}
                >
                  <option value="">
                    Select category
                  </option>

                  {categories.map(c => (
                    <option key={c} value={c}>
                      {c.replace(/_/g, ' ')}
                    </option>
                  ))}
                </select>

                {errors.category && (
                  <div className="form-error">
                    {errors.category}
                  </div>
                )}
              </div>
            </div>

            {/* Asset Criticality */}
            <div
              className="form-group"
              style={{ marginTop: 'var(--space-4)' }}
            >
              <label
                className="form-label"
                htmlFor="asset-criticality"
              >
                Defence Asset Criticality *
              </label>

              <select
                id="asset-criticality"
                name="assetCriticality"
                className="form-select"
                value={formData.assetCriticality}
                onChange={handleChange}
              >
                <option value="">
                  Select asset criticality
                </option>

                {ASSET_CRITICALITIES.map(level => (
                  <option key={level} value={level}>
                    {level}
                  </option>
                ))}
              </select>

              {errors.assetCriticality && (
                <div className="form-error">
                  {errors.assetCriticality}
                </div>
              )}
            </div>

            {/* Buttons */}
            <div
              style={{
                display: 'flex',
                gap: 'var(--space-3)',
                marginTop: 'var(--space-4)'
              }}
            >
              <button
                type="submit"
                className="btn btn-primary btn-lg"
                disabled={loading}
                id="submit-incident-btn"
              >
                {loading ? (
                  <span
                    className="spinner"
                    style={{
                      width: 18,
                      height: 18,
                      borderWidth: 2
                    }}
                  />
                ) : (
                  <>
                    <Send size={16} />
                    Submit Report
                  </>
                )}
              </button>

              <button
                type="button"
                className="btn btn-secondary btn-lg"
                onClick={() => navigate('/incidents')}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>

        {/* Live Risk Preview */}
        <div className="detail-sidebar animate-fade-in">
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
              Priority & Risk Preview
            </h3>

            <div style={{ marginBottom: '16px' }}>
              <PriorityBadge
                priority={calculatePriorityPreview()}
              />
            </div>

            <RiskGauge
              score={calculatePreviewRisk()}
              size={130}
            />

            <div
              style={{
                marginTop: '16px',
                textAlign: 'center',
                fontSize: '0.75rem',
                color: 'var(--color-text-muted)',
                lineHeight: 1.5
              }}
            >
              Risk considers severity, threat category,
              and defence asset criticality.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}