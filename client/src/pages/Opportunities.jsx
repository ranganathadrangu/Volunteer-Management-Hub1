import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowUpRight,
  BookOpen,
  CalendarDays,
  CalendarPlus,
  Check,
  ChevronRight,
  Clock3,
  HeartPulse,
  Leaf,
  MapPin,
  Palette,
  PawPrint,
  Pencil,
  Plus,
  Search,
  SlidersHorizontal,
  Trash2,
  UsersRound,
  Utensils,
} from 'lucide-react';
import { api } from '../api';
import { useAuth } from '../auth';
import Avatar from '../components/Avatar';
import ConfirmDialog from '../components/ConfirmDialog';
import Drawer from '../components/Drawer';
import EmptyState from '../components/EmptyState';
import Modal from '../components/Modal';
import StatusPill from '../components/StatusPill';
import { useToast } from '../components/ToastProvider';
import {
  CATEGORIES,
  formatHours,
  formatLongDate,
  formatTime,
  pluralize,
  todayInput,
  toDateInput,
} from '../utils';

const categoryIcons = {
  Community: UsersRound,
  Environment: Leaf,
  Education: BookOpen,
  Health: HeartPulse,
  Animals: PawPrint,
  'Food Security': Utensils,
  'Arts & Culture': Palette,
};

const blankForm = {
  title: '',
  category: 'Community',
  description: '',
  location: '',
  mode: 'On-site',
  date: todayInput(),
  startTime: '09:00',
  endTime: '12:00',
  slots: 10,
  hours: 3,
  skills: '',
  duties: '',
  groups: '',
  shifts: '',
  status: 'Open',
  organizer: 'Kinetik Code Community Team',
};

const categoryClass = (category) =>
  `category-${(category || '').toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;

function CategoryBadge({ category }) {
  const Icon = categoryIcons[category] || UsersRound;
  return (
    <span className={`category-badge ${categoryClass(category)}`}>
      <Icon size={13} />
      {category}
    </span>
  );
}

function OpportunityForm({ form, setForm, onSubmit, saving, submitLabel }) {
  const update = (field, value) => setForm((current) => ({ ...current, [field]: value }));

  return (
    <form id="opportunity-form" onSubmit={onSubmit} className="form-stack">
      <div className="field">
        <label htmlFor="opp-title">Opportunity title</label>
        <input
          id="opp-title"
          value={form.title}
          onChange={(event) => update('title', event.target.value)}
          placeholder="e.g. Community garden build day"
          required
          maxLength={120}
        />
      </div>

      <div className="form-grid two">
        <div className="field">
          <label htmlFor="opp-category">Category</label>
          <select
            id="opp-category"
            value={form.category}
            onChange={(event) => update('category', event.target.value)}
          >
            {CATEGORIES.map((category) => (
              <option key={category}>{category}</option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="opp-status">Status</label>
          <select
            id="opp-status"
            value={form.status}
            onChange={(event) => update('status', event.target.value)}
          >
            <option>Open</option>
            <option>Filled</option>
            <option>Closed</option>
          </select>
        </div>
      </div>

      <div className="field">
        <label htmlFor="opp-description">Description</label>
        <textarea
          id="opp-description"
          rows={4}
          value={form.description}
          onChange={(event) => update('description', event.target.value)}
          placeholder="Describe the work, what volunteers will do, and what to bring."
          required
          maxLength={1200}
        />
      </div>

      <div className="form-grid two">
        <div className="field">
          <label htmlFor="opp-location">Location</label>
          <input
            id="opp-location"
            value={form.location}
            onChange={(event) => update('location', event.target.value)}
            placeholder="Venue or neighborhood"
            required
          />
        </div>
        <div className="field">
          <label htmlFor="opp-mode">Format</label>
          <select
            id="opp-mode"
            value={form.mode}
            onChange={(event) => update('mode', event.target.value)}
          >
            <option>On-site</option>
            <option>Remote</option>
            <option>Hybrid</option>
          </select>
        </div>
      </div>

      <div className="form-grid three">
        <div className="field">
          <label htmlFor="opp-date">Date</label>
          <input
            id="opp-date"
            type="date"
            value={form.date}
            onChange={(event) => update('date', event.target.value)}
            required
          />
        </div>
        <div className="field">
          <label htmlFor="opp-start">Starts</label>
          <input
            id="opp-start"
            type="time"
            value={form.startTime}
            onChange={(event) => update('startTime', event.target.value)}
            required
          />
        </div>
        <div className="field">
          <label htmlFor="opp-end">Ends</label>
          <input
            id="opp-end"
            type="time"
            value={form.endTime}
            onChange={(event) => update('endTime', event.target.value)}
            required
          />
        </div>
      </div>

      <div className="form-grid three">
        <div className="field">
          <label htmlFor="opp-slots">Volunteer slots</label>
          <input
            id="opp-slots"
            type="number"
            min="1"
            value={form.slots}
            onChange={(event) => update('slots', event.target.value)}
            required
          />
        </div>
        <div className="field">
          <label htmlFor="opp-hours">Hours per shift</label>
          <input
            id="opp-hours"
            type="number"
            min="0.5"
            step="0.5"
            value={form.hours}
            onChange={(event) => update('hours', event.target.value)}
            required
          />
        </div>
        <div className="field">
          <label htmlFor="opp-organizer">Organizer</label>
          <input
            id="opp-organizer"
            value={form.organizer}
            onChange={(event) => update('organizer', event.target.value)}
            placeholder="Team or partner"
          />
        </div>
      </div>

      <div className="field">
        <label htmlFor="opp-skills">Helpful skills</label>
        <input
          id="opp-skills"
          value={form.skills}
          onChange={(event) => update('skills', event.target.value)}
          placeholder="Gardening, teamwork, heavy lifting"
        />
        <span className="field-hint">Separate skills with commas.</span>
      </div>

      <div className="field">
        <label htmlFor="opp-duties">Duties (one per line)</label>
        <textarea
          id="opp-duties"
          rows={3}
          value={form.duties}
          onChange={(event) => update('duties', event.target.value)}
          placeholder={'Registration desk\nFood serving\nCleanup team'}
        />
        <span className="field-hint">These duties can be selected/used when assigning volunteers.</span>
      </div>

      <div className="form-grid two">
        <div className="field">
          <label htmlFor="opp-groups">Groups (comma or new line)</label>
          <textarea
            id="opp-groups"
            rows={3}
            value={form.groups}
            onChange={(event) => update('groups', event.target.value)}
            placeholder={'Group A\nGroup B'}
          />
        </div>
        <div className="field">
          <label htmlFor="opp-shifts">Shifts (one per line: Name | start-end | slots)</label>
          <textarea
            id="opp-shifts"
            rows={3}
            value={form.shifts}
            onChange={(event) => update('shifts', event.target.value)}
            placeholder={'Morning | 09:00-12:00 | 5\nAfternoon | 13:00-16:00 | 5'}
          />
        </div>
      </div>

      <button type="submit" hidden disabled={saving}>
        {submitLabel}
      </button>
    </form>
  );
}

const parseShiftLines = (value) =>
  String(value || '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [name, time = '', slots = '1'] = line.split('|').map((part) => part.trim());
      const [startTime = '', endTime = ''] = time.split('-').map((part) => part.trim());
      return { name: name || 'Shift', startTime, endTime, slots: Math.max(1, Number(slots) || 1) };
    });

const shiftsToText = (shifts = []) =>
  (shifts || [])
    .map((s) => `${s.name || 'Shift'} | ${s.startTime || ''}-${s.endTime || ''} | ${s.slots || 1}`)
    .join('\n');

export default function Opportunities() {
  const { toast } = useToast();
  const { isAdmin } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [opportunities, setOpportunities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(blankForm);
  const [saving, setSaving] = useState(false);

  const [detailId, setDetailId] = useState(null);
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const [deleting, setDeleting] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [applyingId, setApplyingId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.get('/opportunities');
      setOpportunities(data);
    } catch (error) {
      toast(error.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const openCreate = useCallback(() => {
    setEditing(null);
    setForm({ ...blankForm, date: todayInput() });
    setFormOpen(true);
  }, []);

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      openCreate();
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams, openCreate]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return opportunities.filter((item) => {
      const matchesSearch =
        !term ||
        [item.title, item.description, item.location, item.organizer, ...(item.skills || [])]
          .join(' ')
          .toLowerCase()
          .includes(term);
      const matchesStatus = statusFilter === 'All' || item.status === statusFilter;
      const matchesCategory = categoryFilter === 'All' || item.category === categoryFilter;
      return matchesSearch && matchesStatus && matchesCategory;
    });
  }, [opportunities, search, statusFilter, categoryFilter]);

  const openEdit = (opportunity) => {
    setEditing(opportunity);
    setForm({
      title: opportunity.title,
      category: opportunity.category,
      description: opportunity.description,
      location: opportunity.location,
      mode: opportunity.mode,
      date: toDateInput(opportunity.date),
      startTime: opportunity.startTime,
      endTime: opportunity.endTime,
      slots: opportunity.slots,
      hours: opportunity.hours,
      skills: (opportunity.skills || []).join(', '),
      duties: (opportunity.duties || []).join('\n'),
      groups: (opportunity.groups || []).join('\n'),
      shifts: shiftsToText(opportunity.shifts || []),
      status: opportunity.status,
      organizer: opportunity.organizer || '',
    });
    setFormOpen(true);
  };

  const closeForm = () => {
    if (saving) return;
    setFormOpen(false);
    setEditing(null);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        date: new Date(`${form.date}T12:00:00`).toISOString(),
        slots: Number(form.slots),
        hours: Number(form.hours),
        skills: form.skills,
        duties: form.duties,
        groups: form.groups,
        shifts: parseShiftLines(form.shifts),
      };
      if (editing) {
        await api.put(`/opportunities/${editing._id}`, payload);
        toast('Opportunity updated');
      } else {
        await api.post('/opportunities', payload);
        toast('Opportunity published');
      }
      setFormOpen(false);
      setEditing(null);
      await load();
      if (detailId) openDetail(detailId);
    } catch (error) {
      toast(error.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const openDetail = async (id) => {
    setDetailId(id);
    setDetail((current) => (current?._id === id ? current : null));
    setDetailLoading(true);
    try {
      const data = await api.get(`/opportunities/${id}`);
      setDetail(data);
    } catch (error) {
      toast(error.message, 'error');
      setDetailId(null);
    } finally {
      setDetailLoading(false);
    }
  };

  const closeDetail = () => {
    setDetailId(null);
    setDetail(null);
  };

  const applyToOpportunity = async (id) => {
    setApplyingId(id);
    try {
      await api.post(`/opportunities/${id}/apply`, {});
      toast('Application sent. Your coordinator will confirm the duty.');
      await load();
      if (detailId === id) await openDetail(id);
    } catch (error) {
      toast(error.message, 'error');
    } finally {
      setApplyingId(null);
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setDeleteBusy(true);
    try {
      await api.delete(`/opportunities/${deleting._id}`);
      toast('Opportunity deleted');
      if (detailId === deleting._id) closeDetail();
      setDeleting(null);
      await load();
    } catch (error) {
      toast(error.message, 'error');
    } finally {
      setDeleteBusy(false);
    }
  };

  const resetFilters = () => {
    setSearch('');
    setStatusFilter('All');
    setCategoryFilter('All');
  };

  const openCount = opportunities.filter((item) => item.status === 'Open').length;

  return (
    <div className="page">
      <div className="page-heading">
        <div>
          <span className="eyebrow">{isAdmin ? 'Programs' : 'Discover'}</span>
          <h1>Volunteer opportunities</h1>
          <p>
            {isAdmin
              ? 'Publish meaningful roles and keep every shift full of helping hands.'
              : 'Find a cause that fits your time, apply in one tap and track your service hours.'}
          </p>
        </div>
        <div className="heading-actions">
          <span className="soft-stat">
            <span>{openCount}</span> open roles
          </span>
          <button type="button" className="btn btn-primary" onClick={openCreate}>
            <Plus size={17} />
            New opportunity
          </button>
        </div>
      </div>

      <section className="toolbar card">
        <div className="search-field">
          <Search size={17} />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search roles, locations, or skills"
            aria-label="Search opportunities"
          />
        </div>
        <div className="toolbar-filters">
          <span className="filter-label">
            <SlidersHorizontal size={15} />
            Filters
          </span>
          <select
            value={categoryFilter}
            onChange={(event) => setCategoryFilter(event.target.value)}
            aria-label="Filter by category"
          >
            <option value="All">All categories</option>
            {CATEGORIES.map((category) => (
              <option key={category}>{category}</option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            aria-label="Filter by status"
          >
            <option value="All">All statuses</option>
            <option>Open</option>
            <option>Filled</option>
            <option>Closed</option>
          </select>
        </div>
      </section>

      <div className="list-meta">
        <span>
          Showing <strong>{filtered.length}</strong> of {opportunities.length} opportunities
        </span>
        {(search || statusFilter !== 'All' || categoryFilter !== 'All') && (
          <button type="button" className="text-link muted" onClick={resetFilters}>
            Clear filters
          </button>
        )}
      </div>

      {loading ? (
        <div className="card-grid">
          {[1, 2, 3, 4, 5, 6].map((item) => (
            <div className="skeleton skeleton-opp" key={item} />
          ))}
        </div>
      ) : filtered.length ? (
        <div className="card-grid">
          {filtered.map((opportunity) => {
            const filled = Math.min(opportunity.assignedCount || 0, opportunity.slots);
            const percent = Math.round((filled / opportunity.slots) * 100);
            return (
              <article
                className="opportunity-card"
                key={opportunity._id}
                tabIndex={0}
                role="button"
                onClick={() => openDetail(opportunity._id)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    openDetail(opportunity._id);
                  }
                }}
              >
                <div className="opp-top">
                  <CategoryBadge category={opportunity.category} />
                  <StatusPill status={opportunity.status} />
                </div>
                <div className="opp-title-row">
                  <h2>{opportunity.title}</h2>
                  <ChevronRight size={18} className="opp-chevron" />
                </div>
                <p className="opp-description">{opportunity.description}</p>
                <div className="opp-meta">
                  <span>
                    <CalendarDays size={15} />
                    {formatLongDate(opportunity.date)}
                    <small>
                      {formatTime(opportunity.startTime)} – {formatTime(opportunity.endTime)}
                    </small>
                  </span>
                  <span>
                    <MapPin size={15} />
                    {opportunity.location}
                    <small>{opportunity.mode}</small>
                  </span>
                </div>
                {opportunity.skills?.length ? (
                  <div className="tag-row">
                    {opportunity.skills.slice(0, 3).map((skill) => (
                      <span className="tag" key={skill}>
                        {skill}
                      </span>
                    ))}
                    {opportunity.skills.length > 3 ? (
                      <span className="tag more">+{opportunity.skills.length - 3}</span>
                    ) : null}
                  </div>
                ) : null}
                <div className="opp-progress">
                  <div className="progress-copy">
                    <span>
                      <UsersRound size={14} />
                      {filled} of {opportunity.slots} volunteers
                    </span>
                    <strong>{percent}%</strong>
                  </div>
                  <div className="progress-track">
                    <span style={{ width: `${percent}%` }} />
                  </div>
                </div>
                <div className="opp-footer">
                  <span className="hours-badge">
                    <Clock3 size={14} />
                    {formatHours(opportunity.hours)} hours
                  </span>
                  <div className="card-actions" onClick={(event) => event.stopPropagation()}>
                    {opportunity.canManage ? (
                      <>
                        <button
                          type="button"
                          className="icon-btn"
                          title="Edit opportunity"
                          onClick={() => openEdit(opportunity)}
                        >
                          <Pencil size={16} />
                        </button>
                        <button
                          type="button"
                          className="icon-btn icon-btn-danger"
                          title="Delete opportunity"
                          onClick={() => setDeleting(opportunity)}
                        >
                          <Trash2 size={16} />
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => applyToOpportunity(opportunity._id)}
                        disabled={
                          applyingId === opportunity._id ||
                          opportunity.viewerApplied ||
                          opportunity.status !== 'Open'
                        }
                      >
                        {opportunity.viewerApplied ? (
                          <>
                            <Check size={14} />
                            Applied
                          </>
                        ) : opportunity.status !== 'Open' ? (
                          'Filled'
                        ) : applyingId === opportunity._id ? (
                          'Applying…'
                        ) : (
                          'Apply now'
                        )}
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="card">
          <EmptyState
            icon={CalendarDays}
            title="No opportunities found"
            message="Try a different search or filter, or publish a new opportunity for your community."
            action={
              <button type="button" className="btn btn-primary" onClick={openCreate}>
                <Plus size={16} />
                Publish an opportunity
              </button>
            }
          />
        </div>
      )}

      <Modal
        open={formOpen}
        onClose={closeForm}
        title={editing ? 'Edit opportunity' : 'Publish an opportunity'}
        subtitle={
          editing
            ? 'Update the details volunteers will see.'
            : 'Create a clear, welcoming role for your next volunteer shift.'
        }
        size="lg"
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={closeForm} disabled={saving}>
              Cancel
            </button>
            <button type="submit" form="opportunity-form" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving…' : editing ? 'Save changes' : 'Publish opportunity'}
            </button>
          </>
        }
      >
        <OpportunityForm
          form={form}
          setForm={setForm}
          onSubmit={handleSubmit}
          saving={saving}
          submitLabel={editing ? 'Save changes' : 'Publish opportunity'}
        />
      </Modal>

      <Drawer
        open={Boolean(detailId)}
        onClose={closeDetail}
        title={detail?.title || 'Opportunity details'}
        subtitle={detail ? `${detail.category} · ${detail.mode}` : 'Loading opportunity…'}
        footer={
          detail ? (
            detail.canManage ? (
              <>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => {
                    closeDetail();
                    openEdit(detail);
                  }}
                >
                  <Pencil size={16} />
                  Edit
                </button>
                <Link
                  to={`/assignments?new=1&opportunity=${detail._id}`}
                  className="btn btn-primary"
                  onClick={closeDetail}
                >
                  <Plus size={16} />
                  Assign volunteer
                </Link>
              </>
            ) : (
              <button
                type="button"
                className="btn btn-primary"
                disabled={applyingId === detail._id || detail.viewerApplied || detail.status !== 'Open'}
                onClick={() => applyToOpportunity(detail._id)}
              >
                {detail.viewerApplied ? (
                  <>
                    <Check size={16} />
                    Applied
                  </>
                ) : detail.status !== 'Open' ? (
                  'No longer accepting applications'
                ) : applyingId === detail._id ? (
                  'Applying…'
                ) : (
                  <>
                    <Plus size={16} />
                    Apply to this opportunity
                  </>
                )}
              </button>
            )
          ) : null
        }
      >
        {detailLoading && !detail ? (
          <div className="drawer-skeleton">
            <div className="skeleton skeleton-line wide" />
            <div className="skeleton skeleton-line" />
            <div className="skeleton skeleton-block" />
          </div>
        ) : detail ? (
          <div className="detail-stack">
            <div className="detail-badges">
              <CategoryBadge category={detail.category} />
              <StatusPill status={detail.status} />
            </div>
            <p className="detail-description">{detail.description}</p>

            <div className="detail-facts">
              <div>
                <span className="fact-icon">
                  <CalendarDays size={17} />
                </span>
                <span>
                  <small>Date & time</small>
                  <strong>{formatLongDate(detail.date)}</strong>
                  <em>
                    {formatTime(detail.startTime)} – {formatTime(detail.endTime)}
                  </em>
                </span>
              </div>
              <div>
                <span className="fact-icon">
                  <MapPin size={17} />
                </span>
                <span>
                  <small>Location</small>
                  <strong>{detail.location}</strong>
                  <em>{detail.mode}</em>
                </span>
              </div>
              <div>
                <span className="fact-icon">
                  <UsersRound size={17} />
                </span>
                <span>
                  <small>Volunteer capacity</small>
                  <strong>
                    {detail.assignedCount} of {detail.slots} filled
                  </strong>
                  <em>{detail.organizer}</em>
                </span>
              </div>
              <div>
                <span className="fact-icon">
                  <Clock3 size={17} />
                </span>
                <span>
                  <small>Time commitment</small>
                  <strong>{formatHours(detail.hours)} hours</strong>
                  <em>per volunteer</em>
                </span>
              </div>
            </div>

            {detail.skills?.length ? (
              <div className="detail-section">
                <h3>Helpful skills</h3>
                <div className="tag-row">
                  {detail.skills.map((skill) => (
                    <span className="tag" key={skill}>
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            ) : null}

            {detail.duties?.length ? (
              <div className="detail-section">
                <h3>Duties</h3>
                <div className="tag-row">
                  {detail.duties.map((duty) => (
                    <span className="tag" key={duty}>{duty}</span>
                  ))}
                </div>
              </div>
            ) : null}

            {detail.groups?.length ? (
              <div className="detail-section">
                <h3>Groups</h3>
                <div className="tag-row">
                  {detail.groups.map((group) => (
                    <span className="tag" key={group}>{group}</span>
                  ))}
                </div>
              </div>
            ) : null}

            {detail.shifts?.length ? (
              <div className="detail-section">
                <h3>Shifts</h3>
                <div className="assigned-list">
                  {detail.shifts.map((shift, idx) => (
                    <div className="assigned-row" key={`${shift.name}-${idx}`}>
                      <span>
                        <strong>{shift.name || `Shift ${idx + 1}`}</strong>
                        <small>{shift.startTime || '--'} - {shift.endTime || '--'} • {shift.slots || 1} slots</small>
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            <div className="detail-section">
              <div className="section-title-row">
                <h3>Assigned volunteers</h3>
                <span className="count-chip">{pluralize(detail.assignments.length, 'duty', 'duties')}</span>
              </div>
              {detail.assignments.length ? (
                <div className="assigned-list">
                  {detail.assignments.map((assignment) => (
                    <div className="assigned-row" key={assignment._id}>
                      <Avatar name={assignment.volunteer?.name || 'Volunteer'} size="sm" />
                      <span>
                        <strong>{assignment.volunteer?.name || 'Volunteer'}</strong>
                        <small>{assignment.duty}</small>
                      </span>
                      <StatusPill status={assignment.status} />
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState
                  icon={UsersRound}
                  title="No volunteers assigned"
                  message="Assign a volunteer to start filling this shift."
                />
              )}
            </div>

            <Link
              to={`/assignments?opportunity=${detail._id}`}
              className="text-link detail-all-link"
              onClick={closeDetail}
            >
              View all duties for this opportunity <ArrowUpRight size={15} />
            </Link>
          </div>
        ) : null}
      </Drawer>

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        busy={deleteBusy}
        title="Delete this opportunity?"
        message={`"${deleting?.title || ''}" and its assigned duties will be permanently removed. This cannot be undone.`}
      />
    </div>
  );
}
