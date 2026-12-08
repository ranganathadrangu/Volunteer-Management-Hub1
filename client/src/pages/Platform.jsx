import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowUpRight,
  Bot,
  Braces,
  CalendarHeart,
  Check,
  ClipboardCheck,
  ClipboardList,
  Copy,
  Database,
  Gauge,
  Layers,
  Radio,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Terminal,
  UsersRound,
  Zap,
} from 'lucide-react';
import { api } from '../api';

const RESOURCES = [
  {
    name: 'Volunteers',
    icon: UsersRound,
    tone: 'green',
    summary: 'People, skills, availability and lifetime hour totals.',
    routes: [
      { method: 'GET', path: '/api/volunteers', note: 'search · status · skill' },
      { method: 'GET', path: '/api/volunteers/:id', note: 'profile + history' },
      { method: 'POST', path: '/api/volunteers', note: 'create' },
      { method: 'PUT', path: '/api/volunteers/:id', note: 'update' },
      { method: 'DELETE', path: '/api/volunteers/:id', note: 'cascade delete' },
    ],
  },
  {
    name: 'Opportunities',
    icon: CalendarHeart,
    tone: 'sky',
    summary: 'Shifts, capacity, skills and assignment counts.',
    routes: [
      { method: 'GET', path: '/api/opportunities', note: 'search · status · category' },
      { method: 'GET', path: '/api/opportunities/:id', note: 'detail + roster' },
      { method: 'POST', path: '/api/opportunities', note: 'create' },
      { method: 'PUT', path: '/api/opportunities/:id', note: 'update' },
      { method: 'DELETE', path: '/api/opportunities/:id', note: 'cascade delete' },
    ],
  },
  {
    name: 'Duties',
    icon: ClipboardList,
    tone: 'gold',
    summary: 'Scheduling, completion, logged hours and capacity guardrails.',
    routes: [
      { method: 'GET', path: '/api/assignments', note: 'status · volunteer · search' },
      { method: 'GET', path: '/api/assignments/:id', note: 'populated detail' },
      { method: 'POST', path: '/api/assignments', note: 'schedule duty' },
      { method: 'PUT', path: '/api/assignments/:id', note: 'update / complete' },
      { method: 'DELETE', path: '/api/assignments/:id', note: 'remove' },
    ],
  },
  {
    name: 'System',
    icon: Database,
    tone: 'clay',
    summary: 'Live health plus the aggregate that powers the dashboard.',
    routes: [
      { method: 'GET', path: '/api/health', note: 'api + database' },
      { method: 'GET', path: '/api/stats', note: 'aggregate overview' },
    ],
  },
];

const SAMPLES = [
  {
    id: 'discover',
    label: 'Discover',
    title: 'GET /api/volunteers',
    code: `curl "http://localhost:5000/api/volunteers?search=portland&skill=gardening"

# 200 OK
[
  {
    "name": "Maya Chen",
    "city": "Portland",
    "skills": ["Gardening", "Mentoring"],
    "totalHours": 42,
    "scheduledCount": 2
  }
]`,
  },
  {
    id: 'schedule',
    label: 'Schedule',
    title: 'POST /api/assignments',
    code: `curl -X POST http://localhost:5000/api/assignments \\
  -H "Content-Type: application/json" \\
  -d '{
    "volunteer": "<volunteerId>",
    "opportunity": "<opportunityId>",
    "duty": "Garden steward",
    "scheduledHours": 4
  }'

# 201 Created
# capacity checked, volunteer state verified`,
  },
  {
    id: 'insight',
    label: 'Insight',
    title: 'GET /api/stats',
    code: `curl http://localhost:5000/api/stats

# 200 OK
{
  "volunteers": 48,
  "totalHours": 1260,
  "completionRate": 87,
  "monthlyHours": [{ "label": "May", "hours": 164 }],
  "topVolunteers": [...],
  "opportunityStatus": { "Open": 6, "Filled": 3 }
}`,
  },
];

const CAPABILITIES = [
  {
    icon: Braces,
    title: 'JSON-first',
    copy: 'Structured records, populated relations and computed totals on every response.',
  },
  {
    icon: ShieldCheck,
    title: 'Guarded writes',
    copy: 'Capacity checks, inactive-volunteer blocks and cascade cleanup run before data changes.',
  },
  {
    icon: Layers,
    title: 'Composable queries',
    copy: 'Search, status, skill and relation filters compose without extra endpoints.',
  },
  {
    icon: Bot,
    title: 'Agent-friendly',
    copy: 'Stable paths, predictable errors and one base URL keep tool calling simple.',
  },
];

export default function Platform() {
  const [health, setHealth] = useState(null);
  const [stats, setStats] = useState(null);
  const [latency, setLatency] = useState(null);
  const [status, setStatus] = useState('checking');
  const [activeSample, setActiveSample] = useState(SAMPLES[0].id);
  const [copied, setCopied] = useState(false);

  const loadStatus = useCallback(async () => {
    setStatus('checking');
    const started = performance.now();
    try {
      const [healthData, statsData] = await Promise.all([api.get('/health'), api.get('/stats')]);
      setHealth(healthData);
      setStats(statsData);
      setLatency(Math.max(1, Math.round(performance.now() - started)));
      setStatus('online');
    } catch {
      setStatus('offline');
    }
  }, []);

  useEffect(() => {
    loadStatus();
  }, [loadStatus]);

  const endpointCount = useMemo(
    () => RESOURCES.reduce((total, resource) => total + resource.routes.length, 0),
    []
  );

  const sample = SAMPLES.find((item) => item.id === activeSample) || SAMPLES[0];

  const records = stats
    ? (stats.volunteers || 0) + (stats.totalAssignments || 0) + (stats.openOpportunities || 0)
    : null;

  const metrics = [
    {
      label: 'API status',
      value: status === 'online' ? 'Operational' : status === 'offline' ? 'Offline' : 'Checking',
      icon: Activity,
      tone: 'green',
    },
    {
      label: 'Database',
      value: health?.database === 'connected' ? 'Connected' : 'Unknown',
      icon: Database,
      tone: 'sky',
    },
    {
      label: 'Round trip',
      value: latency ? `${latency} ms` : '—',
      icon: Gauge,
      tone: 'lime',
    },
    {
      label: 'Live records',
      value: records === null ? '—' : records.toLocaleString('en-US'),
      icon: Layers,
      tone: 'gold',
    },
  ];

  const copySample = async () => {
    try {
      await navigator.clipboard.writeText(sample.code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="platform-page">
      <section className="platform-hero">
        <div className="platform-hero-copy">
          <span className="agent-chip">
            <span className="agent-pulse" />
            agent-ready api · v1
          </span>
          <h1>
            One API.{' '}
            <br />
            <em>Every workflow.</em>
          </h1>
          <p>
            Volunteers, opportunities, duties, logged hours and live analytics sit behind one
            predictable REST surface — built for humans to read and for agents to reason over.
          </p>
          <div className="platform-actions">
            <a className="btn btn-primary" href="/api/health" target="_blank" rel="noreferrer">
              Open API
              <ArrowUpRight size={16} />
            </a>
            <button type="button" className="btn btn-ghost" onClick={loadStatus}>
              <RefreshCw size={15} />
              Refresh status
            </button>
          </div>
          <div className="hero-meta">
            <span>
              <Braces size={14} />
              {endpointCount} endpoints
            </span>
            <span>
              <ShieldCheck size={14} />
              guarded writes
            </span>
            <span>
              <Zap size={14} />
              JSON responses
            </span>
          </div>
        </div>

        <aside className="api-status-card">
          <div className="api-status-head">
            <span className="agent-chip">
              <Sparkles size={13} />
              system pulse
            </span>
            <span className="status-live">
              <Radio size={12} />
              {status === 'online' ? 'live' : status}
            </span>
          </div>
          <h2>Everything, in one place.</h2>
          <p>One base URL. Four resources. Zero glue code between them.</p>
          <div className="api-metrics">
            {metrics.map(({ label, value, icon: Icon, tone }) => (
              <div className={`api-metric ${tone}`} key={label}>
                <Icon size={17} />
                <div>
                  <span>{label}</span>
                  <strong>{value}</strong>
                </div>
              </div>
            ))}
          </div>
          <div className="api-status-foot">
            <span>
              hours this month <strong>{stats?.hoursThisMonth ?? 0}</strong>
            </span>
            <span>
              completion <strong>{stats?.completionRate ?? 0}%</strong>
            </span>
          </div>
        </aside>
      </section>

      <section className="platform-section">
        <div className="section-heading">
          <div>
            <span className="eyebrow">Endpoint map</span>
            <h2>{endpointCount} routes. Four resources.</h2>
          </div>
          <p>
            Every capability in the workspace is reachable with plain HTTP and JSON. Filters
            compose, writes are validated, and related records are populated for you.
          </p>
        </div>
        <div className="endpoint-grid">
          {RESOURCES.map(({ name, icon: Icon, tone, summary, routes }) => (
            <article className="endpoint-card" key={name}>
              <div className="endpoint-head">
                <span className={`resource-icon ${tone}`}>
                  <Icon size={19} />
                </span>
                <div>
                  <h3>{name}</h3>
                  <p>{summary}</p>
                </div>
                <span className="endpoint-count">{routes.length}</span>
              </div>
              <ul className="endpoint-routes">
                {routes.map((route) => (
                  <li key={`${route.method}-${route.path}`}>
                    <span className={`method method-${route.method.toLowerCase()}`}>
                      {route.method}
                    </span>
                    <code>{route.path}</code>
                    <span className="route-note">{route.note}</span>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </section>

      <section className="platform-section platform-build">
        <div className="code-panel">
          <div className="code-head">
            <span className="code-dots" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            <span className="code-title">{sample.title}</span>
            <button type="button" className="copy-btn" onClick={copySample}>
              {copied ? <Check size={12} /> : <Copy size={12} />}
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
          <div className="code-tabs">
            {SAMPLES.map((item) => (
              <button
                type="button"
                key={item.id}
                className={`code-tab ${item.id === activeSample ? 'active' : ''}`}
                onClick={() => setActiveSample(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>
          <pre>
            <code>{sample.code}</code>
          </pre>
        </div>

        <div className="agent-console">
          <div className="agent-console-head">
            <span className="agent-live">
              <span className="agent-pulse" />
              agent online
            </span>
            <span>kinetik-agent / v1</span>
          </div>
          <div className="agent-console-body">
            <p>
              <span className="prompt">$</span> agent.query(&quot;volunteers in Portland who can
              garden&quot;)
            </p>
            <p className="agent-call">→ GET /api/volunteers?search=portland&amp;skill=gardening</p>
            <p className="agent-result">✓ 12 matches · 340 hours contributed</p>
            <p>
              <span className="prompt">$</span>{' '}
              {'agent.schedule({ volunteer, opportunity, duty })'}
            </p>
            <p className="agent-call">→ POST /api/assignments</p>
            <p className="agent-result">✓ duty scheduled · capacity validated</p>
            <p className="agent-typing">
              <span className="prompt">$</span> <span className="terminal-cursor" />
            </p>
          </div>
          <div className="agent-console-foot">
            <span>
              <Radio size={12} />
              live surface
            </span>
            <span>{endpointCount} routes · 1 base URL</span>
          </div>
        </div>
      </section>

      <section className="agent-ready-grid">
        {CAPABILITIES.map(({ icon: Icon, title, copy }) => (
          <article className="capability-card" key={title}>
            <Icon size={18} />
            <h3>{title}</h3>
            <p>{copy}</p>
          </article>
        ))}
      </section>

      <div className="platform-footer">
        <ClipboardCheck size={14} />
        <span>health check included — point any agent or uptime monitor at /api/health.</span>
        <Terminal size={14} />
      </div>
    </div>
  );
}
