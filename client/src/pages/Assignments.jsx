import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  CalendarCheck2,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Clock3,
  Pencil,
  Plus,
  Search,
  Timer,
  Trash2,
  UserRound,
  UsersRound,
  X,
} from 'lucide-react';
import { api } from '../api';
import { useAuth } from '../auth';
import Avatar from '../components/Avatar';
import ConfirmDialog from '../components/ConfirmDialog';
import EmptyState from '../components/EmptyState';
import Modal from '../components/Modal';
import StatusPill from '../components/StatusPill';
import { useToast } from '../components/ToastProvider';
import {
  formatDate,
  formatHours,
  formatLongDate,
  formatTime,
  pluralize,
  todayInput,
  toDateInput,
} from '../utils';

const blankForm = {
  volunteer: '',
  opportunity: '',
  duty: '',
  group: '',
  shiftName: '',
  scheduledDate: todayInput(),
  scheduledHours: 3,
  status: 'Scheduled',
  hoursLogged: '',
  notes: '',
};

const STATUSES = ['All', 'Scheduled', 'Completed', 'Cancelled'];

function AssignmentForm({
  form,
  setForm,
  onSubmit,
  saving,
  submitLabel,
  volunteers,
  opportunities,
  editing,
}) {
  const update = (field, value) => setForm((current) => ({ ...current, [field]: value }));

  const handleOpportunity = (id) => {
    const opportunity = opportunities.find((item) => item._id === id);
    setForm((current) => ({
      ...current,
      opportunity: id,
      duty: current.duty && opportunity?.duties?.includes(current.duty) ? current.duty : '',
      group: current.group && opportunity?.groups?.includes(current.group) ? current.group : '',
      shiftName: current.shiftName && opportunity?.shifts?.some((s)=> (s.name||'')===current.shiftName) ? current.shiftName : '',
      scheduledDate: opportunity ? toDateInput(opportunity.date) : current.scheduledDate,
      scheduledHours: opportunity ? opportunity.hours : current.scheduledHours,
    }));
  };

  return (
    <form id="assignment-form" onSubmit={onSubmit} className="form-stack">
      <div className="form-grid two">
        <div className="field">
          <label htmlFor="duty-volunteer">Volunteer</label>
          <select
            id="duty-volunteer"
            value={form.volunteer}
            onChange={(event) => update('volunteer', event.target.value)}
            required
          >
            <option value="">Choose a volunteer</option>
            {volunteers.map((volunteer) => (
              <option key={volunteer._id} value={volunteer._id} disabled={volunteer.status === 'Inactive'}>
                {volunteer.name}
                {volunteer.status === 'Inactive' ? ' (inactive)' : ''}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="duty-opportunity">Opportunity</label>
          <select
            id="duty-opportunity"
            value={form.opportunity}
            onChange={(event) => handleOpportunity(event.target.value)}
            required
          >
            <option value="">Choose an opportunity</option>
            {opportunities.map((opportunity) => (
              <option
                key={opportunity._id}
                value={opportunity._id}
                disabled={opportunity.status === 'Closed' && opportunity._id !== form.opportunity}
              >
                {opportunity.title}
                {opportunity.status === 'Closed' ? ' (closed)' : ''}
              </option>
            ))}
          </select>
        </div>
      </div>

      {(() => {
        const selectedOpp = opportunities.find((o) => o._id === form.opportunity);
        const dutyOptions = selectedOpp?.duties || [];
        const groupOptions = selectedOpp?.groups || [];
        const shiftOptions = selectedOpp?.shifts || [];
        return (
          <>
            <div className="field">
              <label htmlFor="duty-name">Assigned duty</label>
              {dutyOptions.length ? (
                <select id="duty-name" value={form.duty} onChange={(e) => update('duty', e.target.value)} required>
                  <option value="">Choose a duty</option>
                  {dutyOptions.map((d) => <option key={d} value={d}>{d}</option>)}
                  {form.duty && !dutyOptions.includes(form.duty) ? <option value={form.duty}>{form.duty}</option> : null}
                </select>
              ) : (
                <input id="duty-name" value={form.duty} onChange={(event) => update('duty', event.target.value)} placeholder="e.g. Registration desk and welcome team" required maxLength={200} />
              )}
              <span className="field-hint">Pick a duty for this volunteer (you can define duties in the opportunity).</span>
            </div>
            <div className="form-grid two">
              <div className="field">
                <label htmlFor="duty-group">Group</label>
                {groupOptions.length ? (
                  <select id="duty-group" value={form.group} onChange={(e) => update('group', e.target.value)}>
                    <option value="">No group</option>
                    {groupOptions.map((g) => <option key={g} value={g}>{g}</option>)}
                    {form.group && !groupOptions.includes(form.group) ? <option value={form.group}>{form.group}</option> : null}
                  </select>
                ) : (
                  <input id="duty-group" value={form.group} onChange={(e) => update('group', e.target.value)} placeholder="e.g. Group A" />
                )}
              </div>
              <div className="field">
                <label htmlFor="duty-shift">Shift</label>
                {shiftOptions.length ? (
                  <select id="duty-shift" value={form.shiftName} onChange={(e) => update('shiftName', e.target.value)}>
                    <option value="">No shift</option>
                    {shiftOptions.map((sh, i) => {
                      const name = sh.name || `Shift ${i + 1}`;
                      const label = name + (sh.startTime ? ` (${sh.startTime}${sh.endTime ? '-' + sh.endTime : ''})` : '');
                      return <option key={name + i} value={name}>{label}</option>;
                    })}
                    {form.shiftName && !shiftOptions.some((sh) => (sh.name || '') === form.shiftName) ? <option value={form.shiftName}>{form.shiftName}</option> : null}
                  </select>
                ) : (
                  <input id="duty-shift" value={form.shiftName} onChange={(e) => update('shiftName', e.target.value)} placeholder="e.g. Morning shift" />
                )}
              </div>
            </div>
          </>
        );
      })()}

      <div className="form-grid three">
        <div className="field">
          <label htmlFor="duty-date">Shift date</label>
          <input
            id="duty-date"
            type="date"
            value={form.scheduledDate}
            onChange={(event) => update('scheduledDate', event.target.value)}
            required
          />
        </div>
        <div className="field">
          <label htmlFor="duty-hours">Planned hours</label>
          <input
            id="duty-hours"
            type="number"
            min="0"
            step="0.5"
            value={form.scheduledHours}
            onChange={(event) => update('scheduledHours', event.target.value)}
            required
          />
        </div>
        <div className="field">
          <label htmlFor="duty-status">Status</label>
          <select
            id="duty-status"
            value={form.status}
            onChange={(event) => update('status', event.target.value)}
          >
            <option>Scheduled</option>
            <option>Completed</option>
            <option>Cancelled</option>
          </select>
        </div>
      </div>

      {form.status === 'Completed' ? (
        <div className="form-grid two">
          <div className="field">
            <label htmlFor="duty-logged">Hours logged</label>
            <input
              id="duty-logged"
              type="number"
              min="0"
              step="0.25"
              value={form.hoursLogged}
              onChange={(event) => update('hoursLogged', event.target.value)}
              placeholder={String(form.scheduledHours)}
            />
          </div>
          <div className="field">
            <label htmlFor="duty-notes">Participation notes</label>
            <input
              id="duty-notes"
              value={form.notes}
              onChange={(event) => update('notes', event.target.value)}
              placeholder="Optional note about the shift"
            />
          </div>
        </div>
      ) : (
        <div className="field">
          <label htmlFor="duty-notes">Notes</label>
          <textarea
            id="duty-notes"
            rows={3}
            value={form.notes}
            onChange={(event) => update('notes', event.target.value)}
            placeholder="Optional context, instructions, or follow-up."
            maxLength={500}
          />
        </div>
      )}

      {!editing && form.opportunity ? (
        <div className="inline-note">
          <CalendarClock size={16} />
          The shift date and planned hours are prefilled from the opportunity. You can adjust them above.
        </div>
      ) : null}

      <button type="submit" hidden disabled={saving}>
        {submitLabel}
      </button>
    </form>
  );
}

export default function Assignments() {
  const { toast } = useToast();
  const { isAdmin } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [assignments, setAssignments] = useState([]);
  const [volunteers, setVolunteers] = useState([]);
  const [opportunities, setOpportunities] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [opportunityFilter, setOpportunityFilter] = useState('All');
  const [volunteerFilter, setVolunteerFilter] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(blankForm);
  const [saving, setSaving] = useState(false);

  const [completing, setCompleting] = useState(null);
  const [completion, setCompletion] = useState({ hours: '', notes: '' });
  const [completionBusy, setCompletionBusy] = useState(false);

  const [deleting, setDeleting] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [assignmentsData, opportunitiesData, volunteersData] = await Promise.all([
        api.get('/assignments'),
        api.get('/opportunities'),
        isAdmin ? api.get('/volunteers') : api.get('/volunteers/options'),
      ]);
      setAssignments(assignmentsData);
      setVolunteers(volunteersData);
      setOpportunities(opportunitiesData);
    } catch (error) {
      toast(error.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [toast, isAdmin]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const opportunityId = searchParams.get('opportunity');
    const volunteerId = searchParams.get('volunteer');
    const shouldCreate = searchParams.get('new') === '1';

    if (opportunityId) setOpportunityFilter(opportunityId);
    if (volunteerId) setVolunteerFilter(volunteerId);

    if (shouldCreate && isAdmin) {
      setEditing(null);
      setForm({
        ...blankForm,
        opportunity: opportunityId || '',
        volunteer: volunteerId || '',
        scheduledDate: todayInput(),
      });
      setFormOpen(true);
      setSearchParams({}, { replace: true });
    }
  }, [isAdmin, searchParams, setSearchParams]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return assignments.filter((assignment) => {
      const matchesStatus = statusFilter === 'All' || assignment.status === statusFilter;
      const matchesOpportunity =
        opportunityFilter === 'All' || assignment.opportunity?._id === opportunityFilter;
      const matchesVolunteer = !volunteerFilter || assignment.volunteer?._id === volunteerFilter;
      const matchesSearch =
        !term ||
        [assignment.duty, assignment.volunteer?.name, assignment.opportunity?.title]
          .join(' ')
          .toLowerCase()
          .includes(term);
      return matchesStatus && matchesOpportunity && matchesVolunteer && matchesSearch;
    });
  }, [assignments, search, statusFilter, opportunityFilter, volunteerFilter]);

  const counts = useMemo(
    () =>
      STATUSES.reduce((result, status) => {
        result[status] =
          status === 'All'
            ? assignments.length
            : assignments.filter((assignment) => assignment.status === status).length;
        return result;
      }, {}),
    [assignments]
  );

  const scheduledCount = counts.Scheduled || 0;
  const completedCount = counts.Completed || 0;
  const loggedHours = assignments
    .filter((assignment) => assignment.status === 'Completed')
    .reduce((sum, assignment) => sum + (assignment.hoursLogged || 0), 0);
  const committedVolunteers = new Set(
    assignments
      .filter((assignment) => assignment.status !== 'Cancelled')
      .map((assignment) => assignment.volunteer?._id)
      .filter(Boolean)
  ).size;

  const selectedVolunteer = volunteers.find((volunteer) => volunteer._id === volunteerFilter);

  const openCreate = () => {
    setEditing(null);
    setForm(blankForm);
    setFormOpen(true);
  };

  const openEdit = (assignment) => {
    setEditing(assignment);
    setForm({
      volunteer: assignment.volunteer?._id || '',
      opportunity: assignment.opportunity?._id || '',
      duty: assignment.duty,
      scheduledDate: toDateInput(assignment.scheduledDate),
      scheduledHours: assignment.scheduledHours,
      status: assignment.status,
      hoursLogged: assignment.status === 'Completed' ? assignment.hoursLogged : '',
      notes: assignment.notes || '',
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
        volunteer: form.volunteer,
        opportunity: form.opportunity,
        duty: form.duty,
        group: form.group,
        shiftName: form.shiftName,
        scheduledDate: new Date(`${form.scheduledDate}T12:00:00`).toISOString(),
        scheduledHours: Number(form.scheduledHours),
        status: form.status,
        hoursLogged:
          form.status === 'Completed'
            ? Number(form.hoursLogged !== '' ? form.hoursLogged : form.scheduledHours)
            : 0,
        notes: form.notes,
      };

      if (editing) {
        await api.put(`/assignments/${editing._id}`, payload);
        toast('Duty updated');
      } else {
        await api.post('/assignments', payload);
        toast('Volunteer duty assigned');
      }
      setFormOpen(false);
      setEditing(null);
      await load();
    } catch (error) {
      toast(error.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const openComplete = (assignment) => {
    setCompleting(assignment);
    setCompletion({
      hours: assignment.scheduledHours || 0,
      notes: assignment.notes || '',
    });
  };

  const handleComplete = async (event) => {
    event.preventDefault();
    setCompletionBusy(true);
    try {
      await api.put(`/assignments/${completing._id}`, {
        status: 'Completed',
        hoursLogged: Number(completion.hours),
        notes: completion.notes,
      });
      toast(`${formatHours(completion.hours)} participation hours recorded`);
      setCompleting(null);
      await load();
    } catch (error) {
      toast(error.message, 'error');
    } finally {
      setCompletionBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setDeleteBusy(true);
    try {
      await api.delete(`/assignments/${deleting._id}`);
      toast('Duty assignment deleted');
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
    setOpportunityFilter('All');
    setVolunteerFilter('');
  };

  return (
    <div className="page">
      <div className="page-heading">
        <div>
          <span className="eyebrow">Participation</span>
          <h1>{isAdmin ? 'Duties & hours' : 'My duties'}</h1>
          <p>
            {isAdmin
              ? 'Match volunteers to meaningful work and keep an accurate record of their time.'
              : 'Every shift you have applied for, with attendance and service hours in one view.'}
          </p>
        </div>
        <div className="heading-actions">
          {isAdmin ? (
            <button type="button" className="btn btn-primary" onClick={openCreate}>
              <Plus size={17} />
              Assign duty
            </button>
          ) : null}
        </div>
      </div>

      <section className="mini-stats" aria-label="Duty summary">
        <div className="mini-stat">
          <span className="mini-icon sky">
            <CalendarClock size={19} />
          </span>
          <span>
            <strong>{scheduledCount}</strong>
            <small>Shifts scheduled</small>
          </span>
        </div>
        <div className="mini-stat">
          <span className="mini-icon green">
            <CheckCircle2 size={19} />
          </span>
          <span>
            <strong>{completedCount}</strong>
            <small>Duties completed</small>
          </span>
        </div>
        <div className="mini-stat">
          <span className="mini-icon gold">
            <Timer size={19} />
          </span>
          <span>
            <strong>{formatHours(loggedHours)} hrs</strong>
            <small>Participation logged</small>
          </span>
        </div>
        <div className="mini-stat">
          <span className="mini-icon clay">
            <UsersRound size={19} />
          </span>
          <span>
            <strong>{isAdmin ? committedVolunteers : assignments.length}</strong>
            <small>{isAdmin ? 'Volunteers engaged' : 'Applications'}</small>
          </span>
        </div>
      </section>

      <section className="toolbar card">
        <div className="search-field">
          <Search size={17} />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search duties, volunteers, or opportunities"
            aria-label="Search duty assignments"
          />
        </div>
        <div className="toolbar-filters">
          <select
            value={opportunityFilter}
            onChange={(event) => setOpportunityFilter(event.target.value)}
            aria-label="Filter by opportunity"
          >
            <option value="All">All opportunities</option>
            {opportunities.map((opportunity) => (
              <option key={opportunity._id} value={opportunity._id}>
                {opportunity.title}
              </option>
            ))}
          </select>
        </div>
      </section>

      <div className="filter-strip">
        <div className="tab-row" role="tablist" aria-label="Filter by duty status">
          {STATUSES.map((status) => (
            <button
              key={status}
              type="button"
              role="tab"
              aria-selected={statusFilter === status}
              className={`tab-button ${statusFilter === status ? 'active' : ''}`}
              onClick={() => setStatusFilter(status)}
            >
              {status}
              <span>{counts[status] || 0}</span>
            </button>
          ))}
        </div>
        <div className="active-filters">
          {volunteerFilter ? (
            <span className="filter-chip">
              <UserRound size={13} />
              {selectedVolunteer?.name || 'Filtered volunteer'}
              <button
                type="button"
                onClick={() => setVolunteerFilter('')}
                aria-label="Clear volunteer filter"
              >
                <X size={13} />
              </button>
            </span>
          ) : null}
          {(search || statusFilter !== 'All' || opportunityFilter !== 'All' || volunteerFilter) && (
            <button type="button" className="text-link muted" onClick={resetFilters}>
              Reset all
            </button>
          )}
        </div>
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
            <table className="data-table assignment-table">
              <thead>
                <tr>
                  <th>Duty</th>
                  <th>Volunteer</th>
                  <th>Opportunity</th>
                  <th>Shift date</th>
                  <th>Hours</th>
                  <th>Status</th>
                  {isAdmin ? <th aria-label="Actions" /> : null}
                </tr>
              </thead>
              <tbody>
                {filtered.map((assignment) => (
                  <tr key={assignment._id}>
                    <td>
                      <div className="duty-cell">
                        <strong>{assignment.duty}</strong>
                        <small>{[assignment.group, assignment.shiftName].filter(Boolean).join(' ? ') || '?'}</small>
                        {assignment.notes ? <small>{assignment.notes}</small> : null}
                      </div>
                    </td>
                    <td>
                      <div className="person-cell">
                        <Avatar name={assignment.volunteer?.name || 'Volunteer'} size="sm" />
                        <span>
                          <strong>{assignment.volunteer?.name || 'Removed volunteer'}</strong>
                          <small>{assignment.volunteer?.email || ''}</small>
                        </span>
                      </div>
                    </td>
                    <td>
                      <div className="opportunity-cell">
                        <strong>{assignment.opportunity?.title || 'Removed opportunity'}</strong>
                        <small>{assignment.opportunity?.category || ''}</small>
                      </div>
                    </td>
                    <td>
                      <div className="date-cell">
                        <strong>{formatDate(assignment.scheduledDate, { year: false })}</strong>
                        <small>
                          {assignment.opportunity
                            ? `${formatTime(assignment.opportunity.startTime)} â€“ ${formatTime(
                                assignment.opportunity.endTime
                              )}`
                            : formatLongDate(assignment.scheduledDate)}
                        </small>
                      </div>
                    </td>
                    <td>
                      <div className="hours-cell">
                        {assignment.status === 'Completed' ? (
                          <>
                            <strong>{formatHours(assignment.hoursLogged)}</strong>
                            <span>of {formatHours(assignment.scheduledHours)} hrs</span>
                          </>
                        ) : (
                          <>
                            <strong>{formatHours(assignment.scheduledHours)}</strong>
                            <span>planned hrs</span>
                          </>
                        )}
                      </div>
                    </td>
                    <td>
                      <StatusPill status={assignment.status} />
                    </td>
                    {isAdmin ? (
                      <td>
                        <div className="table-actions">
                          {assignment.status === 'Scheduled' ? (
                            <button
                              type="button"
                              className="icon-btn icon-btn-success"
                              title="Log participation hours"
                              onClick={() => openComplete(assignment)}
                            >
                              <CheckCircle2 size={17} />
                            </button>
                          ) : null}
                          <button
                            type="button"
                            className="icon-btn"
                            title="Edit duty"
                            onClick={() => openEdit(assignment)}
                          >
                            <Pencil size={16} />
                          </button>
                          <button
                            type="button"
                            className="icon-btn icon-btn-danger"
                            title="Delete duty"
                            onClick={() => setDeleting(assignment)}
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    ) : null}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            icon={ClipboardList}
            title="No duties found"
            message="Try adjusting your filters, or assign a volunteer to their next opportunity."
            action={
              isAdmin ? (
                <button type="button" className="btn btn-primary" onClick={openCreate}>
                  <Plus size={16} />
                  Assign a duty
                </button>
              ) : null
            }
          />
        )}
      </section>

      <Modal
        open={formOpen}
        onClose={closeForm}
        title={editing ? 'Edit duty assignment' : 'Assign a volunteer duty'}
        subtitle={
          editing
            ? 'Update the responsibility, schedule, or status of this duty.'
            : 'Connect a volunteer to an opportunity and define their responsibility.'
        }
        size="lg"
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={closeForm} disabled={saving}>
              Cancel
            </button>
            <button type="submit" form="assignment-form" className="btn btn-primary" disabled={saving}>
              {saving ? 'Savingâ€¦' : editing ? 'Save changes' : 'Assign duty'}
            </button>
          </>
        }
      >
        <AssignmentForm
          form={form}
          setForm={setForm}
          onSubmit={handleSubmit}
          saving={saving}
          submitLabel={editing ? 'Save changes' : 'Assign duty'}
          volunteers={volunteers}
          opportunities={opportunities}
          editing={editing}
        />
      </Modal>

      <Modal
        open={Boolean(completing)}
        onClose={() => !completionBusy && setCompleting(null)}
        title="Record participation hours"
        subtitle={completing ? `${completing.volunteer?.name} Â· ${completing.duty}` : ''}
        size="sm"
        footer={
          <>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => setCompleting(null)}
              disabled={completionBusy}
            >
              Cancel
            </button>
            <button
              type="submit"
              form="completion-form"
              className="btn btn-primary"
              disabled={completionBusy}
            >
              {completionBusy ? 'Recordingâ€¦' : 'Mark completed'}
            </button>
          </>
        }
      >
        <form id="completion-form" className="form-stack" onSubmit={handleComplete}>
          <div className="completion-summary">
            <span className="completion-icon">
              <CalendarCheck2 size={22} />
            </span>
            <span>
              <strong>{completing?.opportunity?.title}</strong>
              <small>{formatLongDate(completing?.scheduledDate)}</small>
            </span>
          </div>
          <div className="field">
            <label htmlFor="completion-hours">Hours contributed</label>
            <input
              id="completion-hours"
              type="number"
              min="0"
              step="0.25"
              value={completion.hours}
              onChange={(event) => setCompletion((current) => ({ ...current, hours: event.target.value }))}
              required
              autoFocus
            />
            <span className="field-hint">
              Planned commitment: {formatHours(completing?.scheduledHours)} hours.
            </span>
          </div>
          <div className="field">
            <label htmlFor="completion-notes">Shift notes</label>
            <textarea
              id="completion-notes"
              rows={3}
              value={completion.notes}
              onChange={(event) => setCompletion((current) => ({ ...current, notes: event.target.value }))}
              placeholder="Optional notes about the volunteer's contribution."
              maxLength={500}
            />
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        busy={deleteBusy}
        title="Delete this duty?"
        message={`The duty "${deleting?.duty || ''}" and any recorded participation hours will be permanently removed.`}
      />
    </div>
  );
}

