import { useState } from "react";

interface SimulationPanelProps {
  onSagaDispatched: (sagaId: string) => void;
}

type ScenarioType = "happy" | "insufficientFunds" | "hotelFull";

// ─── Icons ────────────────────────────────────────────────────────────────────
const IconCheck = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
    <polyline points="22 4 12 14.01 9 11.01" />
  </svg>
);

const IconBolt = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
  </svg>
);

const IconAlert = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
    <line x1="12" y1="9" x2="12" y2="13" />
    <line x1="12" y1="17" x2="12.01" y2="17" />
  </svg>
);

const IconDispatch = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="22" y1="2" x2="11" y2="13" />
    <polygon points="22 2 15 22 11 13 2 9 22 2" />
  </svg>
);

// ─── Step Pips ────────────────────────────────────────────────────────────────
interface StepPipsProps {
  total: number;
  success: number;
  failed?: boolean;
}

function StepPips({ total, success, failed = false }: StepPipsProps) {
  return (
    <div className="card-steps">
      {Array.from({ length: total }).map((_, i) => {
        let cls = "step-pip";
        if (i < success) cls += " active";
        else if (failed && i === success) cls += " fail";
        return <div key={i} className={cls} />;
      })}
      <span style={{ fontSize: "0.68rem", fontFamily: "var(--font-mono)", color: "var(--text-muted)", marginLeft: "0.35rem" }}>
        {success}/{total} steps
      </span>
    </div>
  );
}

// ─── Component ────────────────────────────────────────────────────────────────
export function SimulationPanel({ onSagaDispatched }: SimulationPanelProps) {
  const [isDeploying, setIsDeploying] = useState(false);
  const [lastSaga, setLastSaga] = useState<string | null>(null);
  const [activeScenario, setActiveScenario] = useState<ScenarioType | null>(null);

  const payloads: Record<ScenarioType, { steps: object[] }> = {
    happy: {
      steps: [
        { id: "f1", action: "BOOK_FLIGHT",    compensation: "CANCEL_FLIGHT" },
        { id: "h1", action: "BOOK_HOTEL",     compensation: "CANCEL_HOTEL",   hotelId: "H-101" },
        { id: "p1", action: "PROCESS_PAYMENT",compensation: "REFUND_PAYMENT", amount: 150 },
      ],
    },
    hotelFull: {
      steps: [
        { id: "f3",     action: "BOOK_FLIGHT",    compensation: "CANCEL_FLIGHT" },
        { id: "h-fail", action: "BOOK_HOTEL",     compensation: "CANCEL_HOTEL", hotelId: "RESERVED_FULL" },
      ],
    },
    insufficientFunds: {
      steps: [
        { id: "f2",     action: "BOOK_FLIGHT",     compensation: "CANCEL_FLIGHT" },
        { id: "p-fail", action: "PROCESS_PAYMENT", compensation: "REFUND_PAYMENT", amount: 2000 },
      ],
    },
  };

  const triggerSaga = async (scenario: ScenarioType) => {
    setIsDeploying(true);
    setActiveScenario(scenario);
    setLastSaga(null);

    try {
      const response = await fetch("http://localhost:3000/api/sagas", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Idempotency-Key": `demo-${scenario}-${Date.now()}`,
        },
        body: JSON.stringify(payloads[scenario]),
      });

      const data = await response.json();
      setLastSaga(data.sagaId);
      onSagaDispatched(data.sagaId);
    } catch (error) {
      console.error("[API Error] Failed to dispatch saga:", error);
    } finally {
      setIsDeploying(false);
      setActiveScenario(null);
    }
  };

  const Spinner = () => <div className="spinner" />;

  return (
    <div className="sim-panel fade-in">
      {/* Header */}
      <div className="sim-panel-header">
        <div className="sim-panel-title-block">
          <span className="sim-panel-section-label">Scenario Executor</span>
          <span className="sim-panel-title">Execution Simulator</span>
          <span className="sim-panel-desc">
            Inject deterministic scenarios to test rollback integrity &amp; compensation chains.
          </span>
        </div>
        <span className="sim-panel-badge">3 scenarios available</span>
      </div>

      {/* Scenario Cards */}
      <div className="scenario-grid">

        {/* ── Happy Path ── */}
        <button
          className="scenario-card card-success"
          disabled={isDeploying}
          onClick={() => triggerSaga("happy")}
        >
          <div className="card-icon-wrap">
            {isDeploying && activeScenario === "happy" ? <Spinner /> : <IconCheck />}
          </div>
          <div className="card-body">
            <div className="card-title">Happy Path</div>
            <div className="card-desc">
              Simulates a fully successful reservation. Flight, hotel, and payment all commit without error.
            </div>
          </div>
          <StepPips total={3} success={3} />
          <div className="card-footer">→ COMPLETED · No compensations triggered</div>
        </button>

        {/* ── Hotel Unavailable ── */}
        <button
          className="scenario-card card-warning"
          disabled={isDeploying}
          onClick={() => triggerSaga("hotelFull")}
        >
          <div className="card-icon-wrap">
            {isDeploying && activeScenario === "hotelFull" ? <Spinner /> : <IconBolt />}
          </div>
          <div className="card-body">
            <div className="card-title">Hotel Unavailable</div>
            <div className="card-desc">
              Fails at step 2 when hotel is fully booked. Compensates by cancelling the committed flight.
            </div>
          </div>
          <StepPips total={2} success={1} failed />
          <div className="card-footer">→ ABORTED · 1 compensation rolled back</div>
        </button>

        {/* ── Insufficient Funds ── */}
        <button
          className="scenario-card card-danger"
          disabled={isDeploying}
          onClick={() => triggerSaga("insufficientFunds")}
        >
          <div className="card-icon-wrap">
            {isDeploying && activeScenario === "insufficientFunds" ? <Spinner /> : <IconAlert />}
          </div>
          <div className="card-body">
            <div className="card-title">Insufficient Funds</div>
            <div className="card-desc">
              Fails at step 2 during payment processing. Triggers full saga rollback and fires Admin Alert.
            </div>
          </div>
          <StepPips total={2} success={1} failed />
          <div className="card-footer">→ ABORTED · Full rollback + admin alert</div>
        </button>
      </div>

      {/* Last Dispatch */}
      {lastSaga && (
        <div className="last-dispatch">
          <IconDispatch />
          <span className="last-dispatch-label">Latest dispatch</span>
          <span className="id-badge">{lastSaga.split("_")[1] || lastSaga}</span>
          <span style={{ marginLeft: "auto", fontSize: "0.72rem", color: "var(--success)" }}>
            ✓ Dispatched successfully
          </span>
        </div>
      )}
    </div>
  );
}