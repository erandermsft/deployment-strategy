import { useState, useEffect } from 'react';

const POLL_INTERVAL = 5000;

function StatusBadge({ status }) {
  const color = status === 'healthy' ? '#22c55e' : status === 'degraded' ? '#ef4444' : '#a3a3a3';
  return (
    <span style={{
      display: 'inline-block', padding: '2px 12px', borderRadius: 12,
      background: color, color: '#fff', fontWeight: 600, fontSize: 14
    }}>
      {status}
    </span>
  );
}

export default function App() {
  const [version, setVersion] = useState(null);
  const [health, setHealth] = useState(null);
  const [forecast, setForecast] = useState([]);
  const [simulating, setSimulating] = useState(false);

  const fetchAll = () => {
    fetch('/api/version').then(r => r.json()).then(setVersion).catch(() => {});
    fetch('/api/health').then(r => r.json()).then(h => { setHealth(h); setSimulating(h.simulatingErrors); }).catch(() => {});
    fetch('/api/weatherforecast').then(r => r.json()).then(setForecast).catch(() => {});
  };

  useEffect(() => { fetchAll(); const id = setInterval(fetchAll, POLL_INTERVAL); return () => clearInterval(id); }, []);

  const toggleErrors = async () => {
    const method = simulating ? 'DELETE' : 'POST';
    await fetch('/api/simulate-error', { method });
    fetchAll();
  };

  return (
    <div style={{ maxWidth: 800, margin: '40px auto', fontFamily: 'system-ui, sans-serif', padding: '0 20px' }}>
      <h1 style={{ borderBottom: '3px solid #2563eb', paddingBottom: 8 }}>
        🚀 Deployment Strategy Demo
      </h1>

      {/* Version & Slot Info */}
      <section style={{ background: '#f8fafc', borderRadius: 8, padding: 20, marginBottom: 20 }}>
        <h2 style={{ marginTop: 0 }}>📦 Version Info</h2>
        {version ? (
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <tbody>
              {Object.entries(version).map(([k, v]) => (
                <tr key={k} style={{ borderBottom: '1px solid #e2e8f0' }}>
                  <td style={{ padding: '6px 12px', fontWeight: 600, width: '40%' }}>{k}</td>
                  <td style={{ padding: '6px 12px' }}>{String(v)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : <p>Loading...</p>}
      </section>

      {/* Health Status */}
      <section style={{ background: '#f8fafc', borderRadius: 8, padding: 20, marginBottom: 20 }}>
        <h2 style={{ marginTop: 0 }}>
          🏥 Health Status {health && <StatusBadge status={health.status} />}
        </h2>
        {health ? (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <Metric label="Uptime" value={`${health.uptimeSeconds}s`} />
            <Metric label="Simulating Errors" value={health.simulatingErrors ? 'Yes' : 'No'} warn={health.simulatingErrors} />
          </div>
        ) : <p>Loading...</p>}
      </section>

      {/* Error Simulation */}
      <section style={{ background: simulating ? '#fef2f2' : '#f0fdf4', borderRadius: 8, padding: 20, marginBottom: 20, border: simulating ? '2px solid #ef4444' : '2px solid #22c55e' }}>
        <h2 style={{ marginTop: 0 }}>⚡ Error Simulation</h2>
        <p>{simulating ? '🔴 Errors are being simulated (~30% failure rate)' : '🟢 Normal operation'}</p>
        <button
          onClick={toggleErrors}
          style={{
            padding: '10px 24px', borderRadius: 6, border: 'none', cursor: 'pointer',
            background: simulating ? '#22c55e' : '#ef4444', color: '#fff', fontWeight: 600, fontSize: 16
          }}
        >
          {simulating ? '✅ Disable Error Simulation' : '💥 Enable Error Simulation'}
        </button>
      </section>

      {/* Weather Forecast */}
      <section style={{ background: '#f8fafc', borderRadius: 8, padding: 20 }}>
        <h2 style={{ marginTop: 0 }}>🌤️ Weather Forecast (Sample API)</h2>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '2px solid #cbd5e1' }}>
              <th style={{ textAlign: 'left', padding: 8 }}>Date</th>
              <th style={{ textAlign: 'left', padding: 8 }}>Temp (°C)</th>
              <th style={{ textAlign: 'left', padding: 8 }}>Summary</th>
            </tr>
          </thead>
          <tbody>
            {forecast.map((f, i) => (
              <tr key={i} style={{ borderBottom: '1px solid #e2e8f0' }}>
                <td style={{ padding: 8 }}>{f.date}</td>
                <td style={{ padding: 8 }}>{f.temperatureC}°</td>
                <td style={{ padding: 8 }}>{f.summary}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}

function Metric({ label, value, warn }) {
  return (
    <div style={{
      background: '#fff', borderRadius: 6, padding: 12,
      border: warn ? '2px solid #ef4444' : '1px solid #e2e8f0'
    }}>
      <div style={{ fontSize: 12, color: '#64748b', marginBottom: 4 }}>{label}</div>
      <div style={{ fontSize: 24, fontWeight: 700, color: warn ? '#ef4444' : '#0f172a' }}>{value}</div>
    </div>
  );
}
