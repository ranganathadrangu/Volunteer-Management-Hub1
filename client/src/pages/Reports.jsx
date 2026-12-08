import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Clock3,
  Download,
  FileBadge2,
  Printer,
  Search,
  Timer,
  UsersRound,
} from 'lucide-react';
import { api } from '../api';
import EmptyState from '../components/EmptyState';
import { useToast } from '../components/ToastProvider';
import { formatHours } from '../utils';

const escapeHtml = (value = '') =>
  String(value).replace(/[&<>"']/g, (character) => {
    const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
    return map[character];
  });

const certificateHtml = (volunteer) => {
  const issued = new Date().toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
  return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<title>Service certificate - ${escapeHtml(volunteer.name)}</title>
<style>
  @page { size: A4 landscape; margin: 0; }
  * { box-sizing: border-box; }
  body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: #060c09; color: #edf5e8; font-family: Georgia, 'Times New Roman', serif; }
  .certificate { position: relative; width: 1000px; max-width: 100vw; padding: 54px 64px; background: radial-gradient(circle at 85% 0%, rgba(211,247,124,.16), transparent 50%), #0e1612; border: 1px solid rgba(211,247,124,.35); }
  .certificate::before { content: ''; position: absolute; inset: 14px; border: 1px solid rgba(211,247,124,.18); pointer-events: none; }
  .brand { display: flex; align-items: center; gap: 12px; font-family: Arial, sans-serif; font-size: 12px; letter-spacing: 3px; text-transform: uppercase; color: #d3f77c; }
  .mark { display: grid; width: 42px; height: 42px; place-items: center; border: 1px solid rgba(211,247,124,.4); border-radius: 10px; font-weight: bold; letter-spacing: 0; }
  h1 { margin: 34px 0 6px; font-size: 46px; font-weight: normal; letter-spacing: -.02em; }
  .subtitle { margin: 0; font-family: Arial, sans-serif; font-size: 12px; letter-spacing: 2px; text-transform: uppercase; color: #8a998c; }
  .name { margin: 34px 0 10px; font-size: 42px; color: #d3f77c; }
  .copy { max-width: 720px; margin: 0; font-size: 17px; line-height: 1.7; color: #c6d2c4; }
  .facts { display: flex; gap: 48px; margin-top: 36px; font-family: Arial, sans-serif; }
  .facts span { display: block; font-size: 10px; letter-spacing: 1.6px; text-transform: uppercase; color: #8a998c; }
  .facts strong { display: block; margin-top: 5px; font-size: 20px; color: #edf5e8; }
  .foot { display: flex; align-items: flex-end; justify-content: space-between; margin-top: 54px; font-family: Arial, sans-serif; font-size: 11px; color: #8a998c; }
  .sign { width: 220px; padding-top: 8px; border-top: 1px solid rgba(211,247,124,.35); text-align: center; }
  @media print { body { background: #fff; } .certificate { background: #fff; color: #12261a; border-color: #9bbf6a; } .copy, .foot { color: #405047; } .name, .brand { color: #2b6b4d; } .facts strong { color: #12261a; } }
</style>
</head>
<body>
  <main class="certificate">
    <div class="brand"><span class="mark">KC</span><span>Kinetik Code / Volunteer operations</span></div>
    <h1>Certificate of service</h1>
    <p class="subtitle">Presented in recognition of verified community service</p>
    <p class="name">${escapeHtml(volunteer.name)}</p>
    <p class="copy">
      For dedicated participation with ${escapeHtml(volunteer.organization || 'the Kinetik Code volunteer network')},
      contributing ${formatHours(volunteer.totalHours)} verified service hours across
      ${volunteer.completedCount} completed ${volunteer.completedCount === 1 ? 'duty' : 'duties'}.
      Thank you for showing up for your community.
    </p>
    <div class="facts">
      <div><span>Service hours</span><strong>${formatHours(volunteer.totalHours)}</strong></div>
      <div><span>Duties completed</span><strong>${volunteer.completedCount}</strong></div>
      <div><span>Issued on</span><strong>${issued}</strong></div>
    </div>
    <div class="foot">
      <span>Certificate ID: KC-${String(volunteer._id).slice(-8).toUpperCase()}</span>
      <div class="sign">Program coordinator</div>
    </div>
  </main>
</body>
</html>`;
};

export default function Reports() {
  const { toast } = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const load = useCallback(async () => {
    try {
      const response = await api.get('/reports/summary');
      setData(response);
    } catch (error) {
      toast(error.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    if (!data) return [];
    const term = search.trim().toLowerCase();
    if (!term) return data.volunteers;
    return data.volunteers.filter((volunteer) =>
      [volunteer.name, volunteer.email, volunteer.organization, volunteer.city]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(term)
    );
  }, [data, search]);

  const printCertificate = (volunteer) => {
    const win = window.open('', '_blank', 'width=1100,height=760');
    if (!win) {
      toast('Allow popups to print certificates', 'error');
      return;
    }
    win.document.open();
    win.document.write(certificateHtml(volunteer));
    win.document.close();
    win.focus();
    window.setTimeout(() => win.print(), 400);
  };

  const exportCsv = () => {
    if (!data) return;
    const header = [
      'Name',
      'Email',
      'Phone',
      'Organisation',
      'Status',
      'Service hours',
      'Completed duties',
      'Scheduled duties',
      'Attendance %',
    ];
    const rows = filtered.map((volunteer) => [
      volunteer.name,
      volunteer.email,
      volunteer.phone,
      volunteer.organization,
      volunteer.status,
      volunteer.totalHours,
      volunteer.completedCount,
      volunteer.scheduledCount,
      volunteer.attendanceRate,
    ]);
    const csv = [header, ...rows]
      .map((row) => row.map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `kinetik-volunteer-report-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast('Report exported as CSV');
  };

  const totals = data?.totals;

  return (
    <div className="page">
      <div className="page-heading">
        <div>
          <span className="eyebrow">Insight</span>
          <h1>Reports &amp; certificates</h1>
          <p>Verify attendance, review service hours and issue recognition in one place.</p>
        </div>
        <div className="heading-actions">
          <button type="button" className="btn btn-ghost" onClick={exportCsv} disabled={!data}>
            <Download size={16} />
            Export CSV
          </button>
        </div>
      </div>

      <section className="mini-stats" aria-label="Report summary">
        <div className="mini-stat">
          <span className="mini-icon gold">
            <Timer size={19} />
          </span>
          <span>
            <strong>{formatHours(totals?.totalHours || 0)} hrs</strong>
            <small>Verified service hours</small>
          </span>
        </div>
        <div className="mini-stat">
          <span className="mini-icon sky">
            <UsersRound size={19} />
          </span>
          <span>
            <strong>{totals?.activeVolunteers || 0}</strong>
            <small>Active volunteers</small>
          </span>
        </div>
        <div className="mini-stat">
          <span className="mini-icon green">
            <CheckCircle2 size={19} />
          </span>
          <span>
            <strong>{totals?.attendanceRate || 0}%</strong>
            <small>Attendance rate</small>
          </span>
        </div>
        <div className="mini-stat">
          <span className="mini-icon clay">
            <Award size={19} />
          </span>
          <span>
            <strong>{totals?.certificatesReady || 0}</strong>
            <small>Certificates ready</small>
          </span>
        </div>
      </section>

      <section className="toolbar card">
        <div className="search-field">
          <Search size={17} />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search volunteers, organisations or email"
            aria-label="Search report rows"
          />
        </div>
        <div className="toolbar-filters">
          <span className="filter-label">
            <FileBadge2 size={15} />
            {filtered.length} volunteers
          </span>
        </div>
      </section>

      <section className="card table-card">
        {loading ? (
          <div className="table-skeleton">
            {[1, 2, 3, 4, 5].map((item) => (
              <div className="skeleton skeleton-row" key={item} />
            ))}
          </div>
        ) : filtered.length ? (
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Volunteer</th>
                  <th>Organisation</th>
                  <th>Hours</th>
                  <th>Attendance</th>
                  <th>Certificate</th>
                  <th aria-label="Actions" />
                </tr>
              </thead>
              <tbody>
                {filtered.map((volunteer) => {
                  const ready = volunteer.totalHours >= 50;
                  return (
                    <tr key={volunteer._id}>
                      <td>
                        <div className="report-person">
                          <strong>{volunteer.name}</strong>
                          <small>{volunteer.email}</small>
                        </div>
                      </td>
                      <td>
                        <div className="report-person">
                          <strong>{volunteer.organization || 'Independent'}</strong>
                          <small>{volunteer.city || 'Location not set'}</small>
                        </div>
                      </td>
                      <td>
                        <div className="hours-cell">
                          <strong>{formatHours(volunteer.totalHours)}</strong>
                          <span>{volunteer.completedCount} completed</span>
                        </div>
                      </td>
                      <td>
                        <div className="hours-cell">
                          <strong>{volunteer.attendanceRate}%</strong>
                          <span>{volunteer.scheduledCount} scheduled</span>
                        </div>
                      </td>
                      <td>
                        <span className={`certificate-state ${ready ? 'ready' : ''}`}>
                          {ready ? <Award size={14} /> : <Clock3 size={14} />}
                          {ready ? 'Ready' : 'In progress'}
                        </span>
                      </td>
                      <td>
                        <div className="table-actions">
                          <button
                            type="button"
                            className="icon-btn"
                            title="Print service certificate"
                            onClick={() => printCertificate(volunteer)}
                          >
                            <Printer size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            icon={FileBadge2}
            title="No report rows"
            message="Volunteer participation will appear here once accounts are verified and duties are logged."
          />
        )}
      </section>
    </div>
  );
}
