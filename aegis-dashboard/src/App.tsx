import { useEffect, useState } from 'react';
import { SimulationPanel } from './components/SimulationPanel';
import './App.css';

// ─── Types ────────────────────────────────────────────────────────────────────
interface SagaLog {
  id: string;
  status: string;
  executionData: { failedAtStep?: string } | null;
  errorReason: string | null;
  createdAt: string;
}

// ─── Icons ────────────────────────────────────────────────────────────────────
const IconLayers = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <polygon points="12 2 2 7 12 12 22 7 12 2" />
    <polyline points="2 17 12 22 22 17" />
    <polyline points="2 12 12 17 22 12" />
  </svg>
);

const IconClipboard = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
    <rect x="8" y="2" width="8" height="4" rx="1" ry="1" />
  </svg>
);

const IconCheck = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="20 6 9 17 4 12" />
  </svg>
);

const IconX = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
  </svg>
);

// ─── Helpers ──────────────────────────────────────────────────────────────────
function formatTime(iso: string) {
  const d = new Date(iso);
  return {
    time: d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }),
    date: d.toLocaleDateString([], { month: 'short', day: 'numeric' }),
  };
}

function StatusBadge({ status }: { status: string }) {
  const label = status === 'COMPLETED' ? 'Completed'
               : status === 'ABORTED'  ? 'Aborted'
               : 'Running';
  return (
    <span className={`status-badge status-${status}`}>
      <span className="status-badge-dot" />
      {label}
    </span>
  );
}

// ─── Stats ────────────────────────────────────────────────────────────────────
interface Stats {
  total: number;
  completed: number;
  aborted: number;
  running: number;
}

function computeStats(sagas: SagaLog[]): Stats {
  return {
    total:     sagas.length,
    completed: sagas.filter(s => s.status === 'COMPLETED').length,
    aborted:   sagas.filter(s => s.status === 'ABORTED').length,
    running:   sagas.filter(s => s.status === 'RUNNING').length,
  };
}

// ─── App ──────────────────────────────────────────────────────────────────────
function App() {
  const [sagas, setSagas] = useState<SagaLog[]>([]);
  const [isAggressivePolling, setIsAggressivePolling] = useState(false);

  const fetchSagas = async () => {
    try {
      const response = await fetch('http://localhost:3000/api/sagas');
      if (!response.ok) throw new Error('Network response was not ok');
      const data = await response.json();
      setSagas(data);
    } catch (error) {
      console.error('Failed to fetch sagas:', error);
    }
  };

  const handleSagaDispatched = () => {
    setIsAggressivePolling(true);
    fetchSagas();
    setTimeout(() => setIsAggressivePolling(false), 8000);
  };

  useEffect(() => {
    fetchSagas();
    const pollRate = isAggressivePolling ? 500 : 3000;
    const interval = setInterval(fetchSagas, pollRate);
    return () => clearInterval(interval);
  }, [isAggressivePolling]);

  const stats = computeStats(sagas);
  const successRate = stats.total > 0
    ? Math.round((stats.completed / stats.total) * 100)
    : 0;

  return (
    <div className="dashboard-root">

      {/* ── Header ── */}
      <header className="dashboard-header fade-in">
        <div className="header-left">
          <div className="header-eyebrow">
            <span className="pulse-dot" />
            Distributed Systems
          </div>
          <h1 className="header-title">
            <span>Aegis</span> Orchestrator
          </h1>
          <p className="header-subtitle">
            Real-time distributed transaction monitoring, compensation tracking, and rollback audit log.
          </p>
        </div>
        <div className="header-meta">
          <div className="live-indicator">LIVE · polling every 3s</div>
          <div className="header-version">v2.4.1 · saga-engine</div>
        </div>
      </header>

      {/* ── Stats Row ── */}
      <div className="stats-row fade-in">
        <div className="stat-card">
          <div className="stat-label">Total Sagas</div>
          <div className="stat-value brand">{stats.total}</div>
          <div className="stat-footer">
            <IconLayers />
            Lifetime executions
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Completed</div>
          <div className="stat-value success">{stats.completed}</div>
          <div className="stat-footer">
            <span className="trend-up">↑</span>
            {successRate}% success rate
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Aborted</div>
          <div className="stat-value danger">{stats.aborted}</div>
          <div className="stat-footer">
            <span className="trend-down">↓</span>
            Compensations triggered
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">In Flight</div>
          <div className="stat-value">{stats.running}</div>
          <div className="stat-footer">
            Currently executing
          </div>
        </div>
      </div>

      {/* ── Simulation Panel ── */}
      <SimulationPanel onSagaDispatched={handleSagaDispatched} />

      {/* ── Logs Table ── */}
      <section className="logs-section fade-in">
        <div className="logs-header">
          <div className="logs-title-block">
            <IconClipboard />
            <span className="logs-title">Transaction Audit Trail</span>
            <span className="logs-count">{sagas.length}</span>
          </div>
          <div className="logs-meta">
            {isAggressivePolling
              ? <><span style={{ color: 'var(--warning)' }}>●</span> Rapid polling active</>
              : <><span style={{ color: 'var(--success)' }}>●</span> Polling every 3s</>
            }
          </div>
        </div>

        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Saga ID</th>
                <th>Status</th>
                <th>Timestamp</th>
                <th>Execution Details</th>
              </tr>
            </thead>
            <tbody>
              {sagas.length === 0 ? (
                <tr>
                  <td colSpan={4} style={{ border: 'none' }}>
                    <div className="empty-state">
                      <div className="empty-icon">
                        <IconClipboard />
                      </div>
                      <div className="empty-title">No telemetry data yet</div>
                      <div className="empty-desc">
                        Trigger a scenario above to dispatch a saga and see execution logs here.
                      </div>
                    </div>
                  </td>
                </tr>
              ) : (
                sagas.map((saga) => {
                  const { time, date } = formatTime(saga.createdAt);
                  const shortId = saga.id.split('_')[1] || saga.id;

                  return (
                    <tr key={saga.id}>
                      {/* ID */}
                      <td>
                        <span className="id-badge">{shortId}</span>
                      </td>

                      {/* Status */}
                      <td>
                        <StatusBadge status={saga.status} />
                      </td>

                      {/* Timestamp */}
                      <td>
                        <div className="ts-cell">
                          <span className="ts-time">{time}</span>
                          <span className="ts-date">{date}</span>
                        </div>
                      </td>

                      {/* Details */}
                      <td>
                        {saga.status === 'COMPLETED' ? (
                          <div className="detail-success">
                            <IconCheck />
                            All services committed successfully
                          </div>
                        ) : (
                          <div className="detail-error">
                            <div className="detail-error-step">
                              <IconX />
                              Rollback at&nbsp;
                              <span className="step-ref">
                                {saga.executionData?.failedAtStep ?? 'unknown'}
                              </span>
                              <span className="detail-rollback-tag">COMPENSATING</span>
                            </div>
                            {saga.errorReason && (
                              <div className="detail-error-reason">{saga.errorReason}</div>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

    </div>
  );
}

export default App;