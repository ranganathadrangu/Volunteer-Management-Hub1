import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  Clock3,
  HeartHandshake,
  Plus,
  RefreshCw,
  Sparkles,
  TrendingUp,
  UserPlus,
  UsersRound,
  CalendarPlus,
} from 'lucide-react';
import { api } from '../api';
import Avatar from '../components/Avatar';
import EmptyState from '../components/EmptyState';
import { formatDate, formatHours, formatTime, pluralize, timeAgo } from '../utils';

const greeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
};

function StatCard({ label, value, suffix, icon: Icon, footer, tone = '', trend }) {
  return (
    <article className={`stat-card ${tone}`}>
      <div className="stat-top">
        <span className="stat-icon">
          <Icon size={20} strokeWidth={2} />
        </span>
        {trend ? (
          <span className={`stat-trend ${trend >= 0 ? 'up' : 'down'}`}>
            <TrendingUp size={13} />
            {trend >= 0 ? '+' : ''}
            {trend}%
          </span>
        ) : null}
      </div>
      <div className="stat-value">
        {value}
        {suffix ? <span>{suffix}</span> : null}
      </div>
      <h3>{label}</h3>
      <p>{footer}</p>
    </article>
  );
}

function ParticipationChart({ data }) {
  const max = Math.max(...data.map((item) => item.hours), 1);
  return (
    <div className="chart-wrap">
      <div className="chart-grid" aria-hidden="true">
        <span />
        <span />
        <span />
        <span />
      </div>
      <div className="bar-chart">
        {data.map((item, index) => (
          <div className="bar-column" key={item.key}>
            <div className="bar-area">
              <span className="bar-tooltip">{formatHours(item.hours)} hrs</span>
              <div
                className={`bar-fill ${index === data.length - 1 ? 'current' : ''}`}
                style={{ height: `${Math.max((item.hours / max) * 100, item.hours ? 6 : 2)}%` }}
              />
            </div>
            <span className="bar-label">{item.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function OpportunityPulse({ status }) {
  const total = status.Open + status.Filled + status.Closed;
  const openEnd = total ? (status.Open / total) * 360 : 0;
  const filledEnd = total ? openEnd + (status.Filled / total) * 360 : 0;
  const gradient = total
    ? `conic-gradient(#a6d977 0deg ${openEnd}deg, #e8bd63 ${openEnd}deg ${filledEnd}deg, rgba(255, 255, 255, 0.16) ${filledEnd}deg 360deg)`
    : 'conic-gradient(rgba(255, 255, 255, 0.08) 0deg 360deg)';

  const rows = [
    { label: 'Open', value: status.Open, color: 'green' },
    { label: 'Filled', value: status.Filled, color: 'gold' },
    { label: 'Closed', value: status.Closed, color: 'grey' },
  ];

  return (
    <div className="pulse-body">
      <div className="donut" style={{ background: gradient }}>
        <div className="donut-hole">
          <strong>{total}</strong>
          <span>Total</span>
        </div>
      </div>
      <div className="pulse-legend">
        {rows.map((row) => (
          <div className="legend-row" key={row.label}>
            <span className={`legend-dot ${row.color}`} />
            <span>{row.label}</span>
            <strong>{row.value}</strong>
          </div>
        ))}
      </div>
    </div>
  );
}

function ActivityIcon({ type }) {
  if (type === 'volunteer') return <UserPlus size={16} />;
  if (type === 'opportunity') return <CalendarPlus size={16} />;
  return <ClipboardCheck size={16} />;
}

const ROTATING_WORDS = [
  { text: 'community', font: 'mono', delay: '0s' },
  { text: 'connection', font: 'sans', delay: '-6s' },
  { text: 'impact', font: 'mono', delay: '-3s' },
];

function RotatingWord() {
  return (
    <span className="rotating-words" aria-label="community, connection, impact">
      {ROTATING_WORDS.map((word) => (
        <span
          key={word.text}
          className={`rotating-word rotating-word-${word.font}`}
          style={{ animationDelay: word.delay }}
          aria-hidden="true"
        >
          {word.text}
        </span>
      ))}
    </span>
  );
}

function Skeleton() {
  return (
    <div className="dashboard-skeleton">
      <div className="skeleton skeleton-title" />
      <div className="stats-grid">
        {[1, 2, 3, 4].map((item) => (
          <div className="skeleton skeleton-card" key={item} />
        ))}
      </div>
      <div className="dashboard-grid">
        <div className="skeleton skeleton-panel" />
        <div className="skeleton skeleton-panel" />
      </div>
    </div>
  );
}

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api.get('/stats');
      setStats(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const today = useMemo(
    () =>
      new Date().toLocaleDateString('en-US', {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
      }),
    []
  );

  if (loading) return <Skeleton />;

  if (error) {
    return (
      <div className="error-state">
        <span className="error-icon">
          <RefreshCw size={25} />
        </span>
        <h2>We could not load your dashboard</h2>
        <p>{error}</p>
        <button type="button" className="btn btn-primary" onClick={load}>
          Try again
        </button>
      </div>
    );
  }

  return (
    <div className="page dashboard-page">
      <div className="page-heading">
        <div>
          <span className="eyebrow">Community overview</span>
          <h1>
            {greeting()}, Alex<span className="heading-dot">.</span>
          </h1>
          <p className="hero-lede">
            Every hour you coordinate builds <RotatingWord /> for your neighbors.
          </p>
        </div>
        <div className="heading-actions">
          <span className="date-chip">
            <CalendarDays size={16} />
            {today}
          </span>
          <Link to="/opportunities?new=1" className="btn btn-primary">
            <Plus size={17} />
            Publish opportunity
          </Link>
        </div>
      </div>

      <section className="stats-grid" aria-label="Key statistics">
        <StatCard
          label="Active volunteers"
          value={stats.activeVolunteers}
          icon={UsersRound}
          footer={`${pluralize(stats.volunteers, 'volunteer')} registered in total`}
        />
        <StatCard
          label="Open opportunities"
          value={stats.openOpportunities}
          icon={HeartHandshake}
          footer={`${pluralize(stats.upcomingShifts, 'upcoming shift')} on the calendar`}
        />
        <StatCard
          label="Hours contributed"
          value={formatHours(stats.totalHours)}
          suffix="hrs"
          icon={Clock3}
          footer={`${formatHours(stats.hoursThisMonth)} hrs this month`}
          trend={stats.hoursChange}
          tone="stat-highlight"
        />
        <StatCard
          label="Duty completion"
          value={stats.completionRate}
          suffix="%"
          icon={CheckCircle2}
          footer={`${pluralize(stats.completedCount, 'duty', 'duties')} completed`}
        />
      </section>

      <div className="dashboard-grid">
        <div className="dashboard-main">
          <section className="card chart-card">
            <div className="card-head">
              <div>
                <h2>Participation hours</h2>
                <p>Completed volunteer hours over the last six months.</p>
              </div>
              <span className="subtle-chip">
                <TrendingUp size={14} />
                {formatHours(stats.totalHours)} hrs total
              </span>
            </div>
            <ParticipationChart data={stats.monthlyHours} />
          </section>

          <section className="card upcoming-card">
            <div className="card-head">
              <div>
                <h2>Upcoming shifts</h2>
                <p>Your next scheduled volunteer duties.</p>
              </div>
              <Link to="/assignments" className="text-link">
                View all <ArrowUpRight size={15} />
              </Link>
            </div>
            {stats.upcomingAssignments.length ? (
              <div className="upcoming-list">
                {stats.upcomingAssignments.map((assignment) => (
                  <Link
                    to={`/assignments?opportunity=${assignment.opportunity?._id || ''}`}
                    className="upcoming-row"
                    key={assignment._id}
                  >
                    <span className="date-block">
                      <span>
                        {new Date(assignment.scheduledDate).toLocaleDateString('en-US', {
                          month: 'short',
                        })}
                      </span>
                      <strong>{new Date(assignment.scheduledDate).getDate()}</strong>
                    </span>
                    <span className="upcoming-copy">
                      <strong>{assignment.opportunity?.title || 'Volunteer shift'}</strong>
                      <span>
                        {assignment.volunteer?.name || 'Volunteer'} ·{' '}
                        {formatTime(assignment.opportunity?.startTime)} –{' '}
                        {formatTime(assignment.opportunity?.endTime)}
                      </span>
                    </span>
                    <span className="upcoming-place">
                      {assignment.opportunity?.location || 'Location to be confirmed'}
                    </span>
                    <ChevronRight size={17} className="row-chevron" />
                  </Link>
                ))}
              </div>
            ) : (
              <EmptyState
                icon={CalendarDays}
                title="No upcoming shifts"
                message="Scheduled duties will appear here once volunteers are assigned."
              />
            )}
          </section>
        </div>

        <div className="dashboard-side">
          <section className="card pulse-card">
            <div className="card-head compact">
              <div>
                <h2>Opportunity pulse</h2>
                <p>A snapshot of your published roles.</p>
              </div>
            </div>
            <OpportunityPulse status={stats.opportunityStatus} />
          </section>

          <section className="card leader-card">
            <div className="card-head compact">
              <div>
                <h2>Top volunteers</h2>
                <p>Most hours contributed.</p>
              </div>
              <Link to="/volunteers" className="icon-link" aria-label="View volunteers">
                <ArrowUpRight size={17} />
              </Link>
            </div>
            {stats.topVolunteers.length ? (
              <div className="leader-list">
                {stats.topVolunteers.map((volunteer, index) => (
                  <div className="leader-row" key={volunteer.id}>
                    <span className="leader-rank">{String(index + 1).padStart(2, '0')}</span>
                    <Avatar name={volunteer.name} size="sm" />
                    <span className="leader-copy">
                      <strong>{volunteer.name}</strong>
                      <small>
                        {volunteer.city || 'Community member'} · {pluralize(volunteer.shifts, 'shift')}
                      </small>
                    </span>
                    <span className="leader-hours">
                      {formatHours(volunteer.hours)}
                      <small>hrs</small>
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState
                icon={Sparkles}
                title="No hours logged yet"
                message="Completed duties will highlight your most active volunteers."
              />
            )}
          </section>

          <section className="card activity-card">
            <div className="card-head compact">
              <div>
                <h2>Recent activity</h2>
                <p>Latest updates from your community.</p>
              </div>
            </div>
            {stats.recentActivity.length ? (
              <div className="activity-list">
                {stats.recentActivity.map((item) => (
                  <div className="activity-row" key={item.id}>
                    <span className={`activity-icon activity-${item.type}`}>
                      <ActivityIcon type={item.type} />
                    </span>
                    <span className="activity-copy">
                      <strong>{item.title}</strong>
                      <small>
                        {item.meta} · {timeAgo(item.date)}
                      </small>
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState
                icon={Sparkles}
                title="Quiet for now"
                message="New registrations and duty updates will show up here."
              />
            )}
          </section>
        </div>
      </div>

      <footer className="dashboard-footer">
        <span>Kinetik Code Volunteer Hub</span>
        <span>{formatDate(new Date(), { month: 'long', day: 'numeric', year: 'numeric' })}</span>
      </footer>
    </div>
  );
}
