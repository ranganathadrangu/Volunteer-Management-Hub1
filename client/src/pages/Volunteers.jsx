import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  Award,
  CalendarClock,
  CalendarDays,
  ChevronRight,
  Clock3,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Search,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  UserPlus,
  UsersRound,
} from 'lucide-react';
import { api } from '../api';
import Avatar from '../components/Avatar';
import ConfirmDialog from '../components/ConfirmDialog';
import Drawer from '../components/Drawer';
import EmptyState from '../components/EmptyState';
import Modal from '../components/Modal';
import StatusPill from '../components/StatusPill';
import { useToast } from '../components/ToastProvider';
import {
  AVAILABILITY,
  SKILL_SUGGESTIONS,
  formatDate,
  formatHours,
  pluralize,
  timeAgo,
} from '../utils';

const blankForm = {
  name: '',
  email: '',
  phone: '',
  city: '',
  organization: '',
  skills: '',
  availability: 'Flexible',
  status: 'Active',
  notes: '',
};

function VolunteerForm({ form, setForm, onSubmit, saving, submitLabel }) {
  const update = (field, value) => setForm((current) => ({ ...current, [field]: value }));
  const selected = form.skills
    .split(',')
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);

  const toggleSkill = (skill) => {
    const exists = selected.includes(skill.toLowerCase());
    const next = exists
      ? form.skills
          .split(',')
          .map((item) => item.trim())
          .filter((item) => item.toLowerCase() !== skill.toLowerCase())
      : [...form.skills.split(',').map((item) => item.trim()).filter(Boolean), skill];
    update('skills', next.join(', '));
  };

  return (
    <form id="volunteer-form" onSubmit={onSubmit} className="form-stack">
      <div className="form-grid two">
        <div className="field">
          <label htmlFor="vol-name">Full name</label>
          <input
            id="vol-name"
            value={form.name}
            onChange={(event) => update('name', event.target.value)}
            placeholder="e.g. Aisha Patel"
            required
            maxLength={80}
          />
        </div>
        <div className="field">
          <label htmlFor="vol-email">Email address</label>
          <input
            id="vol-email"
            type="email"
            value={form.email}
            onChange={(event) => update('email', event.target.value)}
            placeholder="name@example.com"
            required
          />
        </div>
      </div>

      <div className="form-grid three">
        <div className="field">
          <label htmlFor="vol-phone">Phone</label>
          <input
            id="vol-phone"
            value={form.phone}
            onChange={(event) => update('phone', event.target.value)}
            placeholder="+91 98450 12345"
          />
        </div>
        <div className="field">
          <label htmlFor="vol-city">City</label>
          <input
            id="vol-city"
            value={form.city}
            onChange={(event) => update('city', event.target.value)}
            placeholder="e.g. Bengaluru"
          />
        </div>
        <div className="field">
          <label htmlFor="vol-org">College / organisation</label>
          <input
            id="vol-org"
            value={form.organization}
            onChange={(event) => update('organization', event.target.value)}
            placeholder="e.g. RV College"
          />
        </div>
      </div>

      <div className="form-grid three">
        <div className="field">
          <label htmlFor="vol-availability">Availability</label>
          <select
            id="vol-availability"
            value={form.availability}
            onChange={(event) => update('availability', event.target.value)}
          >
            {AVAILABILITY.map((option) => (
              <option key={option}>{option}</option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="vol-status">Status</label>
          <select
            id="vol-status"
            value={form.status}
            onChange={(event) => update('status', event.target.value)}
          >
            <option>Active</option>
            <option>Inactive</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="vol-skills">Skills</label>
          <input
            id="vol-skills"
            value={form.skills}
            onChange={(event) => update('skills', event.target.value)}
            placeholder="Cooking, first aid"
          />
        </div>
      </div>

      <div className="field">
        <span className="label-text">Popular skills</span>
        <div className="skill-picker">
          {SKILL_SUGGESTIONS.slice(0, 12).map((skill) => (
            <button
              type="button"
              key={skill}
              className={`skill-option ${selected.includes(skill.toLowerCase()) ? 'selected' : ''}`}
              onClick={() => toggleSkill(skill)}
            >
              {skill}
            </button>
          ))}
        </div>
      </div>

      <div className="field">
        <label htmlFor="vol-notes">Notes</label>
        <textarea
          id="vol-notes"
          rows={3}
          value={form.notes}
          onChange={(event) => update('notes', event.target.value)}
          placeholder="Languages, accessibility needs, or anything helpful to know."
          maxLength={500}
        />
      </div>

      <button type="submit" hidden disabled={saving}>
        {submitLabel}
      </button>
    </form>
  );
}

export default function Volunteers() {
  const { toast } = useToast();
  const [volunteers, setVolunteers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [skillFilter, setSkillFilter] = useState('All');

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(blankForm);
  const [saving, setSaving] = useState(false);

  const [detailId, setDetailId] = useState(null);
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const [deleting, setDeleting] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.get('/volunteers');
      setVolunteers(data);
    } catch (error) {
      toast(error.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const skills = useMemo(() => {
    const all = new Set();
    volunteers.forEach((volunteer) => volunteer.skills?.forEach((skill) => all.add(skill)));
    return [...all].sort((a, b) => a.localeCompare(b));
  }, [volunteers]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return volunteers.filter((volunteer) => {
      const matchesSearch =
        !term ||
        [volunteer.name, volunteer.email, volunteer.city, volunteer.phone, ...(volunteer.skills || [])]
          .join(' ')
          .toLowerCase()
          .includes(term);
      const matchesStatus = statusFilter === 'All' || volunteer.status === statusFilter;
      const matchesSkill =
        skillFilter === 'All' ||
        volunteer.skills?.some((skill) => skill.toLowerCase() === skillFilter.toLowerCase());
      return matchesSearch && matchesStatus && matchesSkill;
    });
  }, [volunteers, search, statusFilter, skillFilter]);

  const totalHours = volunteers.reduce((sum, volunteer) => sum + (volunteer.totalHours || 0), 0);
  const activeCount = volunteers.filter((volunteer) => volunteer.status === 'Active').length;
  const scheduledCount = volunteers.reduce((sum, volunteer) => sum + (volunteer.scheduledCount || 0), 0);

  const openCreate = () => {
    setEditing(null);
    setForm(blankForm);
    setFormOpen(true);
  };

  const openEdit = (volunteer) => {
    setEditing(volunteer);
    setForm({
      name: volunteer.name,
      email: volunteer.email,
      phone: volunteer.phone || '',
      city: volunteer.city || '',
      organization: volunteer.organization || '',
      skills: (volunteer.skills || []).join(', '),
      availability: volunteer.availability,
      status: volunteer.status,
      notes: volunteer.notes || '',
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
      if (editing) {
        await api.put(`/volunteers/${editing._id}`, form);
        toast('Volunteer profile updated');
      } else {
        await api.post('/volunteers', form);
        toast('Volunteer registered');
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
      const data = await api.get(`/volunteers/${id}`);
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

  const handleDelete = async () => {
    if (!deleting) return;
    setDeleteBusy(true);
    try {
      await api.delete(`/volunteers/${deleting._id}`);
      toast('Volunteer removed');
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
    setSkillFilter('All');
  };

  return (
    <div className="page">
      <div className="page-heading">
        <div>
          <span className="eyebrow">Community</span>
          <h1>Your volunteers</h1>
          <p>Welcome new helpers, understand their strengths, and celebrate their time.</p>
        </div>
        <div className="heading-actions">
          <button type="button" className="btn btn-primary" onClick={openCreate}>
            <UserPlus size={17} />
            Register volunteer
          </button>
        </div>
      </div>

      <section className="mini-stats" aria-label="Volunteer summary">
        <div className="mini-stat">
          <span className="mini-icon green">
            <UsersRound size={19} />
          </span>
          <span>
            <strong>{volunteers.length}</strong>
            <small>Total volunteers</small>
          </span>
        </div>
        <div className="mini-stat">
          <span className="mini-icon sky">
            <Sparkles size={19} />
          </span>
          <span>
            <strong>{activeCount}</strong>
            <small>Active right now</small>
          </span>
        </div>
        <div className="mini-stat">
          <span className="mini-icon gold">
            <Clock3 size={19} />
          </span>
          <span>
            <strong>{formatHours(totalHours)} hrs</strong>
            <small>Hours contributed</small>
          </span>
        </div>
        <div className="mini-stat">
          <span className="mini-icon clay">
            <CalendarClock size={19} />
          </span>
          <span>
            <strong>{scheduledCount}</strong>
            <small>Upcoming duties</small>
          </span>
        </div>
      </section>

      <section className="toolbar card">
        <div className="search-field">
          <Search size={17} />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by name, email, city, or skill"
            aria-label="Search volunteers"
          />
        </div>
        <div className="toolbar-filters">
          <span className="filter-label">
            <SlidersHorizontal size={15} />
            Filters
          </span>
          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            aria-label="Filter by status"
          >
            <option value="All">All statuses</option>
            <option>Active</option>
            <option>Inactive</option>
          </select>
          <select
            value={skillFilter}
            onChange={(event) => setSkillFilter(event.target.value)}
            aria-label="Filter by skill"
          >
            <option value="All">All skills</option>
            {skills.map((skill) => (
              <option key={skill}>{skill}</option>
            ))}
          </select>
        </div>
      </section>

      <div className="list-meta">
        <span>
          Showing <strong>{filtered.length}</strong> of {volunteers.length} volunteers
        </span>
        {(search || statusFilter !== 'All' || skillFilter !== 'All') && (
          <button type="button" className="text-link muted" onClick={resetFilters}>
            Clear filters
          </button>
        )}
      </div>

      <section className="card table-card">
        {loading ? (
          <div className="table-skeleton">
            {[1, 2, 3, 4, 5].map((item) => (
              <div className="skeleton skeleton-row" key={item} />
            ))}
          </div>
        ) : filtered.length ? (
          <div className="table-scroll">
            <table className="data-table volunteer-table">
              <thead>
                <tr>
                  <th>Volunteer</th>
                  <th>Location</th>
                  <th>Skills</th>
                  <th>Availability</th>
                  <th>Hours</th>
                  <th>Status</th>
                  <th aria-label="Actions" />
                </tr>
              </thead>
              <tbody>
                {filtered.map((volunteer) => (
                  <tr
                    key={volunteer._id}
                    onClick={() => openDetail(volunteer._id)}
                    className="clickable-row"
                  >
                    <td>
                      <div className="person-cell">
                        <Avatar name={volunteer.name} size="sm" />
                        <span>
                          <strong>{volunteer.name}</strong>
                          <small>{volunteer.email}</small>
                        </span>
                      </div>
                    </td>
                    <td>
                      <span className="muted-cell">
                        <MapPin size={14} />
                        {volunteer.city || '—'}
                      </span>
                    </td>
                    <td>
                      <div className="table-tags">
                        {(volunteer.skills || []).slice(0, 2).map((skill) => (
                          <span className="tag" key={skill}>
                            {skill}
                          </span>
                        ))}
                        {volunteer.skills?.length > 2 ? (
                          <span className="tag more">+{volunteer.skills.length - 2}</span>
                        ) : !volunteer.skills?.length ? (
                          <span className="muted-cell">—</span>
                        ) : null}
                      </div>
                    </td>
                    <td>
                      <span className="availability-chip">{volunteer.availability}</span>
                    </td>
                    <td>
                      <div className="hours-cell">
                        <strong>{formatHours(volunteer.totalHours)}</strong>
                        <span>hrs</span>
                      </div>
                    </td>
                    <td>
                      <StatusPill status={volunteer.status} />
                    </td>
                    <td>
                      <div
                        className="table-actions"
                        onClick={(event) => event.stopPropagation()}
                      >
                        <button
                          type="button"
                          className="icon-btn"
                          title="Edit volunteer"
                          onClick={() => openEdit(volunteer)}
                        >
                          <Pencil size={16} />
                        </button>
                        <button
                          type="button"
                          className="icon-btn icon-btn-danger"
                          title="Delete volunteer"
                          onClick={() => setDeleting(volunteer)}
                        >
                          <Trash2 size={16} />
                        </button>
                        <button
                          type="button"
                          className="icon-btn"
                          title="View profile"
                          onClick={() => openDetail(volunteer._id)}
                        >
                          <ChevronRight size={17} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            icon={UsersRound}
            title="No volunteers found"
            message="Try adjusting your filters, or register someone new to grow your community."
            action={
              <button type="button" className="btn btn-primary" onClick={openCreate}>
                <UserPlus size={16} />
                Register a volunteer
              </button>
            }
          />
        )}
      </section>

      <Modal
        open={formOpen}
        onClose={closeForm}
        title={editing ? 'Edit volunteer' : 'Register a volunteer'}
        subtitle={
          editing
            ? 'Keep contact details and availability up to date.'
            : 'Add a new helper to your community and capture what they are great at.'
        }
        size="lg"
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={closeForm} disabled={saving}>
              Cancel
            </button>
            <button type="submit" form="volunteer-form" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving…' : editing ? 'Save changes' : 'Register volunteer'}
            </button>
          </>
        }
      >
        <VolunteerForm
          form={form}
          setForm={setForm}
          onSubmit={handleSubmit}
          saving={saving}
          submitLabel={editing ? 'Save changes' : 'Register volunteer'}
        />
      </Modal>

      <Drawer
        open={Boolean(detailId)}
        onClose={closeDetail}
        title={detail?.name || 'Volunteer profile'}
        subtitle={detail ? `${detail.availability} availability` : 'Loading profile…'}
        footer={
          detail ? (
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
                to={`/assignments?new=1&volunteer=${detail._id}`}
                className="btn btn-primary"
                onClick={closeDetail}
              >
                <Plus size={16} />
                Assign duty
              </Link>
            </>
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
            <div className="volunteer-hero">
              <Avatar name={detail.name} size="xl" />
              <div>
                <h3>{detail.name}</h3>
                <StatusPill status={detail.status} />
                <span className="joined-label">Joined {timeAgo(detail.joinedAt)}</span>
              </div>
            </div>

            <div className="contact-list">
              <a href={`mailto:${detail.email}`}>
                <Mail size={16} />
                {detail.email}
              </a>
              {detail.phone ? (
                <a href={`tel:${detail.phone}`}>
                  <Phone size={16} />
                  {detail.phone}
                </a>
              ) : null}
              <span>
                <MapPin size={16} />
                {detail.city || 'City not provided'}
              </span>
            </div>

            <div className="profile-stats">
              <div>
                <span className="mini-icon green">
                  <Clock3 size={18} />
                </span>
                <strong>{formatHours(detail.totalHours)}</strong>
                <small>Hours contributed</small>
              </div>
              <div>
                <span className="mini-icon sky">
                  <Award size={18} />
                </span>
                <strong>{detail.assignmentCount}</strong>
                <small>Duties assigned</small>
              </div>
              <div>
                <span className="mini-icon gold">
                  <CalendarClock size={18} />
                </span>
                <strong>{detail.assignments.filter((item) => item.status === 'Scheduled').length}</strong>
                <small>Upcoming shifts</small>
              </div>
            </div>

            {detail.skills?.length ? (
              <div className="detail-section">
                <h3>Skills & strengths</h3>
                <div className="tag-row">
                  {detail.skills.map((skill) => (
                    <span className="tag" key={skill}>
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            ) : null}

            {detail.notes ? (
              <div className="detail-section note-box">
                <h3>Notes</h3>
                <p>{detail.notes}</p>
              </div>
            ) : null}

            <div className="detail-section">
              <div className="section-title-row">
                <h3>Duty history</h3>
                <span className="count-chip">{pluralize(detail.assignments.length, 'duty', 'duties')}</span>
              </div>
              {detail.assignments.length ? (
                <div className="history-list">
                  {detail.assignments.map((assignment) => (
                    <div className="history-item" key={assignment._id}>
                      <span className="history-date">
                        <strong>{new Date(assignment.scheduledDate).getDate()}</strong>
                        <small>
                          {new Date(assignment.scheduledDate).toLocaleDateString('en-US', {
                            month: 'short',
                          })}
                        </small>
                      </span>
                      <span className="history-copy">
                        <strong>{assignment.opportunity?.title || 'Opportunity removed'}</strong>
                        <small>{assignment.duty}</small>
                        <em>
                          {assignment.status === 'Completed'
                            ? `${formatHours(assignment.hoursLogged)} hrs logged`
                            : `${formatHours(assignment.scheduledHours)} hrs planned`}
                        </em>
                      </span>
                      <StatusPill status={assignment.status} />
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState
                  icon={CalendarDays}
                  title="No duties yet"
                  message="Assign a volunteer opportunity to start building their history."
                />
              )}
            </div>

            <Link
              to={`/assignments?volunteer=${detail._id}`}
              className="text-link detail-all-link"
              onClick={closeDetail}
            >
              View all duties for {detail.name.split(' ')[0]} <ArrowUpRight size={15} />
            </Link>
          </div>
        ) : null}
      </Drawer>

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        busy={deleteBusy}
        title="Remove this volunteer?"
        message={`${deleting?.name || 'This volunteer'} and all of their duty records will be permanently removed.`}
      />
    </div>
  );
}
