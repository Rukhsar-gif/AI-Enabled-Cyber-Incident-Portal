
import { useState, useRef, useEffect } from 'react';
import { Sparkles, X, Send, Bot, ArrowRight } from 'lucide-react';
import { incidentsAPI } from '../api/client';
import { Link } from 'react-router-dom';
import { buildMitrePlaybook } from '../utils/mitrePlaybook';

export default function AiCopilotWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    {
      id: 'init-1',
      sender: 'ai',
      text: 'Hello! I am your Defence Cyber SOC Copilot. I can help summarize incidents, identify critical threats, suggest mitigation actions, and map incidents to MITRE ATT&CK.',
      time: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit'
      })
    }
  ]);

  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);
  const msgCounter = useRef(100);

  const quickPrompts = [
    'What is highest priority?',
    'Summarize incidents',
    'Recommend mitigation actions',
    'Show critical threats',
    'Map the highest-risk incident to MITRE ATT&CK'
  ];

  const getTime = () =>
    new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit'
    });

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({
      behavior: 'smooth'
    });
  };

  useEffect(() => {
    if (isOpen) scrollToBottom();
  }, [messages, isOpen, loading]);

  useEffect(() => {
    const handleClose = () => setIsOpen(false);

    window.addEventListener('app:close-drawers', handleClose);

    return () =>
      window.removeEventListener('app:close-drawers', handleClose);
  }, []);

  // Normalize different possible API response formats.
  const getIncidentList = (response) => {
    const data = response?.data;

    if (Array.isArray(data)) return data;
    if (Array.isArray(data?.content)) return data.content;
    if (Array.isArray(data?.data)) return data.data;
    if (Array.isArray(data?.incidents)) return data.incidents;

    return [];
  };

  const createResponse = async (question, incidents, incidentFetchFailed) => {
    const q = question.toLowerCase();

    let replyText = '';
    let actionLink = null;
    let playbook = null;

    if (
      q.includes('mitre') ||
      q.includes('playbook') ||
      q.includes('technique')
    ) {
      if (incidentFetchFailed) {
        replyText =
          'I could not retrieve live incident data. Please check your connection and login session before requesting a MITRE ATT&CK mapping.';
      } else if (incidents.length === 0) {
        replyText =
          'There are no incidents available to map yet. Report an incident first, then ask me to generate a MITRE ATT&CK mapping.';
      } else {
        const highestRisk = [...incidents].sort(
          (a, b) => (Number(b.riskScore) || 0) - (Number(a.riskScore) || 0)
        );

        playbook = buildMitrePlaybook(highestRisk);

        replyText =
          playbook.techniques?.length > 0
            ? `I generated an evidence-based MITRE ATT&CK mapping for "${playbook.incidentTitle}" with ${playbook.techniques.length} candidate technique(s). An analyst should verify the evidence before confirming these mappings.`
            : `No supported MITRE ATT&CK technique was confidently matched. Please review the incident evidence and analyst checklist.`;
      }
    }

    else if (
      q.includes('priority') ||
      q.includes('highest') ||
      q.includes('risk')
    ) {
      if (incidentFetchFailed) {
        replyText =
          'I could not retrieve live incident data. Please check your login session and backend connection.';
      } else if (incidents.length === 0) {
        replyText = 'No incidents are currently available in the system.';
      } else {
        const sorted = [...incidents].sort((a, b) => {
          const scoreA = Number(a.riskScore) || 0;
          const scoreB = Number(b.riskScore) || 0;
          return scoreB - scoreA;
        });

        const highest = sorted[0];

        replyText =
          `The highest-risk incident currently available is "${highest.title}". ` +
          `Its risk score is ${Number(highest.riskScore) || 0}/100. ` +
          `Severity: ${highest.severity || 'Not specified'}.`;

        if (highest.id) {
          actionLink = {
            label: 'View Incident',
            url: `/incidents/${highest.id}`
          };
        }
      }
    }

    else if (
      q.includes('summarize') ||
      q.includes('summary') ||
      q.includes('today')
    ) {
      if (incidentFetchFailed) {
        replyText =
          'I could not load the incident records, so I cannot prepare a live incident summary. Please check your backend connection.';
      } else {
        const total = incidents.length;

        const active = incidents.filter((i) =>
          ['OPEN', 'INVESTIGATING'].includes(
            String(i.status || '').toUpperCase()
          )
        ).length;

        const critical = incidents.filter(
          (i) => String(i.severity || '').toUpperCase() === 'CRITICAL'
        ).length;

        const high = incidents.filter(
          (i) => String(i.severity || '').toUpperCase() === 'HIGH'
        ).length;

        replyText =
          `Incident Summary:\n` +
          `Total incidents: ${total}\n` +
          `Open or investigating: ${active}\n` +
          `Critical incidents: ${critical}\n` +
          `High-severity incidents: ${high}\n\n` +
          `These figures summarize the incident records currently available.`;
      }
    }

    else if (
      q.includes('recommend') ||
      q.includes('mitigat') ||
      q.includes('action')
    ) {
      replyText =
        `Recommended Cybersecurity Mitigation Actions:\n\n` +
        `1. Isolate affected systems when compromise is suspected.\n` +
        `2. Preserve logs, evidence files, and relevant timestamps.\n` +
        `3. Reset compromised credentials and revoke exposed tokens.\n` +
        `4. Enable multi-factor authentication.\n` +
        `5. Investigate suspicious URLs, attachments, and network activity.\n` +
        `6. Escalate critical incidents to the responsible security team.\n\n` +
        `These are general recommendations. An analyst should adapt them to the incident and operational environment.`;
    }

    else if (
      q.includes('critical') ||
      q.includes('threat')
    ) {
      if (incidentFetchFailed) {
        replyText =
          'I could not retrieve incident records. Please check your backend connection and login session.';
      } else {
        const criticals = incidents.filter(
          (i) => String(i.severity || '').toUpperCase() === 'CRITICAL'
        );

        const highs = incidents.filter(
          (i) => String(i.severity || '').toUpperCase() === 'HIGH'
        );

        replyText =
          `Threat Overview:\n` +
          `Critical incidents: ${criticals.length}\n` +
          `High-severity incidents: ${highs.length}`;

        if (criticals.length > 0) {
          replyText += '\n\nCritical incidents requiring review:\n';

          criticals.slice(0, 5).forEach((incident, index) => {
            replyText += `\n${index + 1}. ${incident.title || 'Untitled incident'}`;
          });
        } else {
          replyText += '\n\nNo critical incidents were found in the available records.';
        }
      }
    }

    else {
      replyText = incidentFetchFailed
        ? 'I can help with incident summaries, critical threats, MITRE ATT&CK mapping, and mitigation recommendations. Try one of the suggested prompts above.'
        : `I received your question: "${question}". I currently have access to ${incidents.length} incident record(s). Try asking about the highest priority, critical threats, incident summary, or mitigation actions.`;
    }

    return { replyText, actionLink, playbook };
  };

  const handleSend = async (queryText) => {
    const question = (queryText ?? input).trim();

    if (!question || loading) return;

    msgCounter.current += 1;

    const userMessage = {
      id: `user-${msgCounter.current}`,
      sender: 'user',
      text: question,
      time: getTime()
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setLoading(true);

    let incidents = [];
    let incidentFetchFailed = false;

    // Incident fetching failure should not stop general Copilot responses.
    try {
      const response = await incidentsAPI.getAll();
      incidents = getIncidentList(response);
    } catch (error) {
      console.error('Copilot incident fetch failed:', error);
      incidentFetchFailed = true;
    }

    try {
      const result = await createResponse(
        question,
        incidents,
        incidentFetchFailed
      );

      msgCounter.current += 1;

      setMessages((prev) => [
        ...prev,
        {
          id: `ai-${msgCounter.current}`,
          sender: 'ai',
          text: result.replyText,
          link: result.actionLink,
          playbook: result.playbook,
          time: getTime()
        }
      ]);
    } catch (error) {
      console.error('Copilot response generation failed:', error);

      msgCounter.current += 1;

      setMessages((prev) => [
        ...prev,
        {
          id: `error-${msgCounter.current}`,
          sender: 'ai',
          text: 'I encountered an error while preparing the response. Please try again.',
          time: getTime()
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button
        id="ai-copilot-trigger"
        onClick={() => setIsOpen((prev) => !prev)}
        className="btn"
        style={{
          position: 'fixed',
          bottom: '24px',
          right: '24px',
          zIndex: 9999,
          borderRadius: '50px',
          padding: '14px 20px',
          background: 'linear-gradient(135deg, #3b82f6, #1d4ed8)',
          color: '#ffffff',
          boxShadow: '0 8px 24px rgba(59, 130, 246, 0.4)',
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          border: 'none',
          cursor: 'pointer'
        }}
      >
        <Sparkles size={20} />
        <span style={{ fontWeight: 600, fontSize: '14px' }}>
          AI Copilot
        </span>
      </button>

      {isOpen && (
        <div
          className="animate-scale-in"
          style={{
            position: 'fixed',
            bottom: '88px',
            right: '24px',
            width: 'min(380px, calc(100vw - 32px))',
            maxHeight: '520px',
            height: '80vh',
            zIndex: 9999,
            backgroundColor: 'var(--color-bg-secondary, #0f172a)',
            border: '1px solid var(--color-border, #1e293b)',
            borderRadius: '16px',
            boxShadow: '0 20px 40px rgba(0, 0, 0, 0.5)',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden'
          }}
        >
          {/* Header */}
          <div
            style={{
              padding: '16px 20px',
              background: 'linear-gradient(90deg, #1e293b, #0f172a)',
              borderBottom: '1px solid #334155',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <Bot size={22} color="#3b82f6" />

              <div>
                <h4 style={{ margin: 0, fontSize: '15px', color: '#f8fafc' }}>
                  SOC Copilot
                </h4>

                <span style={{ fontSize: '11px', color: '#10b981' }}>
                  ● Deterministic SOC Assistance
                </span>
              </div>
            </div>

            <button
              onClick={() => setIsOpen(false)}
              aria-label="Close Copilot"
              style={{
                background: 'none',
                border: 'none',
                color: '#94a3b8',
                cursor: 'pointer'
              }}
            >
              <X size={18} />
            </button>
          </div>

          {/* Quick prompts */}
          <div
            style={{
              padding: '10px 14px',
              display: 'flex',
              gap: '6px',
              overflowX: 'auto',
              borderBottom: '1px solid #1e293b'
            }}
          >
            {quickPrompts.map((prompt) => (
              <button
                key={prompt}
                onClick={() => handleSend(prompt)}
                disabled={loading}
                style={{
                  fontSize: '11px',
                  whiteSpace: 'nowrap',
                  padding: '6px 10px',
                  borderRadius: '12px',
                  background: 'rgba(59, 130, 246, 0.1)',
                  color: '#60a5fa',
                  border: '1px solid rgba(59, 130, 246, 0.2)',
                  cursor: loading ? 'not-allowed' : 'pointer',
                  opacity: loading ? 0.5 : 1
                }}
              >
                {prompt}
              </button>
            ))}
          </div>

          {/* Messages */}
          <div
            style={{
              flex: 1,
              padding: '16px',
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px'
            }}
          >
            {messages.map((message) => (
              <div
                key={message.id}
                style={{
                  alignSelf:
                    message.sender === 'user' ? 'flex-end' : 'flex-start',
                  maxWidth: '90%'
                }}
              >
                <div
                  style={{
                    padding: '10px 14px',
                    borderRadius: '12px',
                    fontSize: '13px',
                    lineHeight: '1.5',
                    background:
                      message.sender === 'user'
                        ? '#2563eb'
                        : 'rgba(30, 41, 59, 0.8)',
                    color: '#f8fafc',
                    border:
                      message.sender === 'user'
                        ? 'none'
                        : '1px solid #334155',
                    whiteSpace: 'pre-line'
                  }}
                >
                  {message.text}

                  {message.link && (
                    <div style={{ marginTop: '8px' }}>
                      <Link
                        to={message.link.url}
                        onClick={() => setIsOpen(false)}
                        style={{
                          fontSize: '12px',
                          color: '#60a5fa',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px'
                        }}
                      >
                        {message.link.label}
                        <ArrowRight size={12} />
                      </Link>
                    </div>
                  )}

                  {message.playbook && (
                    <div
                      style={{
                        marginTop: '10px',
                        paddingTop: '10px',
                        borderTop: '1px solid #475569'
                      }}
                    >
                      <div
                        style={{
                          fontSize: '11px',
                          color: '#cbd5e1',
                          marginBottom: '8px'
                        }}
                      >
                        {message.playbook.mappingMode} · {message.playbook.incidentTitle}
                      </div>

                      {message.playbook.techniques?.map((technique) => (
                        <a
                          key={technique.id}
                          href={technique.sourceUrl}
                          target="_blank"
                          rel="noreferrer"
                          style={{
                            display: 'block',
                            color: '#93c5fd',
                            fontSize: '12px',
                            marginBottom: '4px'
                          }}
                        >
                          {technique.id} — {technique.name} ({technique.tactic})
                        </a>
                      ))}

                      <div
                        style={{
                          marginTop: '8px',
                          fontSize: '11px',
                          color: '#94a3b8'
                        }}
                      >
                        Analyst checklist
                      </div>

                      <ul
                        style={{
                          margin: '4px 0 0 16px',
                          padding: 0,
                          color: '#cbd5e1',
                          fontSize: '11px'
                        }}
                      >
                        {message.playbook.checklist?.map((step, index) => (
                          <li key={index} style={{ marginBottom: '3px' }}>
                            {step}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                <div
                  style={{
                    fontSize: '10px',
                    color: '#64748b',
                    marginTop: '3px',
                    textAlign:
                      message.sender === 'user' ? 'right' : 'left'
                  }}
                >
                  {message.time}
                </div>
              </div>
            ))}

            {loading && (
              <div
                style={{
                  alignSelf: 'flex-start',
                  background: 'rgba(30, 41, 59, 0.8)',
                  padding: '10px 14px',
                  borderRadius: '12px',
                  color: '#94a3b8',
                  fontSize: '13px'
                }}
              >
                Analyzing incident data...
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <div
            style={{
              padding: '12px',
              borderTop: '1px solid #1e293b'
            }}
          >
            <form
              onSubmit={(event) => {
                event.preventDefault();
                handleSend();
              }}
              style={{ display: 'flex', gap: '8px' }}
            >
              <input
                type="text"
                className="form-input"
                placeholder="Ask SOC Copilot..."
                value={input}
                onChange={(event) => setInput(event.target.value)}
                disabled={loading}
                style={{
                  fontSize: '13px',
                  padding: '8px 12px',
                  flex: 1,
                  minWidth: 0
                }}
              />

              <button
                type="submit"
                className="btn btn-primary"
                disabled={loading || !input.trim()}
                style={{ padding: '8px 12px' }}
              >
                <Send size={16} />
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
