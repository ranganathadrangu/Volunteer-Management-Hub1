import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Clock3,
  MapPin,
  Sparkles,
  Timer,
  UsersRound,
} from 'lucide-react';
import { api } from '../api';
import { useAuth } from '../auth';
import EmptyState from '../components/EmptyState';
import StatusPill from '../components/StatusPill';
import { useToast } from '../components/ToastProvider';
import { formatHours, formatLongDate, formatTime } from '../utils';

const greeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
};

const CERTIFICATE_HOURS = 50;

export default function VolunteerDashboard() {
  const { toast } = useToast();
  const { user, summary, volunteer, refresh } = useAuth();
  const [assignments, setAssignments] = useState([]);
  const [opportunities, setOpportunities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [applyingId, setApplyingId] = useState(null);

  const load = useCallback(async () => {
    try {
      const [assignmentData, opportunityData] = await Promise.all([
        api.get('/assignments'),
        api.get('/opportunities'),
      ]);
      setAssignments(assignmentData);
      setOpportunities(opportunityData);
    } catch (error) {
      toast(error.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const completed = assignments.filter((item) => item.status === 'Completed');
  const scheduled = assignments.filter((item) => item.status === 'Scheduled');
  const totalHours =
    summary?.totalHours ??
    completed.reduce((sum, item) => sum + (item.hoursLogged || 0), 0);
  const attendance = completed.length + scheduled.length
    ? Math.round((completed.length / (completed.length + scheduled.length)) * 100)
    : 0;
  const certificateProgress = Math.min(100, Math.round((totalHours / CERTIFICATE_HOURS) * 100));
  const hoursToGo = Math.max(0, CERTIFICATE_HOURS - totalHours);

  const upcoming = useMemo(
    () =>
      scheduled
        .slice()
        .sort((a, b) => new Date(a.scheduledDate) - new Date(b.scheduledDate))
        .slice(0, 4),
    [scheduled]
  );

  const openOpportunities = useMemo(
    () =>
      opportunities
        .filter((item) => item.status === 'Open' && !item.viewerApplied)
        .sort((a, b) => new Date(a.date) - new Date(b.date))
        .slice(0, 6),
    [opportunities]
  );

  const apply = async (opportunity) => {
    setApplyingId(opportunity._id);
    try {
      await api.post(`/opportunities/${opportunity._id}/apply`, {});
      toast(`Application sent for ${opportunity.title}`);
      setOpportunities((current) =>
        current.map((item) =>
          item._id === opportunity._id
            ? {
                ...item,
                viewerApplied: true,
                assignedCount: (item.assignedCount || 0) + 1,
              }
            : item
        )
      );
      await Promise.all([load(), refresh()]);
    } catch (error) {
      toast(error.message, 'error');
    } finally {
      setApplyingId(null);
    }
  };

  return (
    <div className="page">
      <div className="page-heading">
        <div>
          <span className="eyebrow">Volunteer workspace</span>
          <h1>
            {greeting()}, {user?.name?.split(' ')[0] || 'friend'}.
          </h1>
          <p>
            Your shifts, service hours and opportunities - all in one calm place.
          </p>
        </div>
        <div className="heading-actions">
          <span className="date-chip">
            <Sparkles size={15} />
            {volunteer?.organization || user?.organization || 'Volunteer network'}
          </span>
        </div>
      </div>

      <section className="mini-stats" aria-label="Your volunteer summary">
        <div className="mini-stat">
          <span className="mini-icon gold">
            <Timer size={19} />
          </span>
          <span>
            <strong>{formatHours(totalHours)} hrs</strong>
            <small>Service hours</small>
          </span>
        </div>
        <div className="mini-stat">
          <span className="mini-icon sky">
            <CalendarDays size={19} />
          </span>
          <span>
            <strong>{scheduled.length}</strong>
            <small>Shifts scheduled</small>
          </span>
        </div>
        <div className="mini-stat">
          <span className="mini-icon green">
            <CheckCircle2 size={19} />
          </span>
          <span>
            <strong>{completed.length}</strong>
            <small>Duties completed</small>
          </span>
        </div>
        <div className="mini-stat">
          <span className="mini-icon clay">
            <ClipboardList size={19} />
          </span>
          <span>
            <strong>{attendance}%</strong>
            <small>Attendance rate</small>
          </span>
        </div>
      </section>

      <div className="volunteer-grid">
        <section className="card volunteer-card">
          <div className="card-heading">
            <div>
              <span className="eyebrow">Next up</span>
              <h2>Upcoming duties</h2>
            </div>
            <Link className="text-link" to="/assignments">
              View all
            </Link>
          </div>

          {loading ? (
            <div className="volunteer-skeleton">
              <div className="skeleton skeleton-line wide" />
              <div className="skeleton skeleton-line" />
              <div className="skeleton skeleton-line" />
            </div>
          ) : upcoming.length ? (
            <ul className="duty-list">
              {upcoming.map((assignment) => (
                <li key={assignment._id}>
                  <span className="duty-date">
                    <strong>
                      {new Date(assignment.scheduledDate).toLocaleDateString('en-US', {
                        day: '2-digit',
                      })}
                    </strong>
                    <small>
                      {new Date(assignment.scheduledDate).toLocaleString('en-US', {
                        month: 'short',
                      })}
                    </small>
                  </span>
                  <span className="duty-copy">
                    <strong>{assignment.duty}</strong>
                    <small>{assignment.opportunity?.title || 'Opportunity'}</small>
                    <em>
                      <Clock3 size={12} />
                      {formatHours(assignment.scheduledHours)} hrs
                      {assignment.opportunity
                        ? ` / ${formatTime(assignment.opportunity.startTime)}`
                        : ''}
                    </em>
                  </span>
                  <StatusPill status={assignment.status} />
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              icon={CalendarDays}
              title="No shifts scheduled"
              message="Apply to an open opportunity and your upcoming duties will appear here."
            />
          )}
        </section>

        <section className="card certificate-card">
          <div className="card-heading">
            <div>
              <span className="eyebrow">Recognition</span>
              <h2>Service certificate</h2>
            </div>
            <span className="certificate-badge">
              <Award size={16} />
              {certificateProgress}%
            </span>
          </div>
          <p className="certificate-copy">
            {hoursToGo > 0
              ? `${formatHours(hoursToGo)} more hours unlock your Kinetik Code service certificate.`
              : 'You have unlocked your service certificate. Your coordinator can issue it from reports.'}
          </p>
          <div className="certificate-progress">
            <div className="progress-copy">
              <span>
                <Timer size={14} />
                {formatHours(totalHours)} of {CERTIFICATE_HOURS} hours
              </span>
              <strong>{certificateProgress}%</strong>
            </div>
            <div className="progress-track">
              <span style={{ width: `${certificateProgress}%` }} />
            </div>
          </div>
          <div className="certificate-foot">
            <span>
              <UsersRound size={14} />
              {volunteer?.availability || 'Flexible'} availability
            </span>
            <span>{volunteer?.city || 'Remote friendly'}</span>
          </div>
        </section>
      </div>

      <section className="platform-section">
        <div className="section-heading">
          <div>
            <span className="eyebrow">Discover</span>
            <h2>Open opportunities</h2>
          </div>
          <Link className="text-link" to="/opportunities">
            Browse everything
          </Link>
        </div>

        {loading ? (
          <div className="card-grid">
            {[1, 2, 3].map((item) => (
              <div className="skeleton skeleton-opp" key={item} />
            ))}
          </div>
        ) : openOpportunities.length ? (
          <div className="volunteer-opp-grid">
            {openOpportunities.map((opportunity) => (
              <article className="card volunteer-opp" key={opportunity._id}>
                <div className="opp-top">
                  <span className="tag">{opportunity.category}</span>
                  <StatusPill status={opportunity.status} />
                </div>
                <h3>{opportunity.title}</h3>
                <p>{opportunity.description}</p>
                <div className="volunteer-opp-meta">
                  <span>
                    <CalendarDays size={14} />
                    {formatLongDate(opportunity.date)}
                  </span>
                  <span>
                    <MapPin size={14} />
                    {opportunity.location}
                  </span>
                  <span>
                    <Clock3 size={14} />
                    {formatHours(opportunity.hours)} hrs
                  </span>
                </div>
                <div className="opp-footer">
                  <span className="hours-badge">
                    <UsersRound size={14} />
                    {opportunity.assignedCount || 0} of {opportunity.slots} filled
                  </span>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => apply(opportunity)}
                    disabled={applyingId === opportunity._id}
                  >
                    {applyingId === opportunity._id ? 'Applying...' : 'Apply'}
                  </button>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="card">
            <EmptyState
              icon={Sparkles}
              title="You are all caught up"
              message="New opportunities will appear here as soon as your coordinator publishes them."
              action={
                <Link className="btn btn-ghost" to="/assignments">
                  Review my duties
                </Link>
              }
            />
          </div>
        )}
      </section>
    </div>
  );
}
