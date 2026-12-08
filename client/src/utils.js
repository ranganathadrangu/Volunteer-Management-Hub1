export const CATEGORIES = [
  'Community',
  'Environment',
  'Education',
  'Health',
  'Animals',
  'Food Security',
  'Arts & Culture',
];

export const AVAILABILITY = ['Flexible', 'Weekdays', 'Weekends', 'Evenings'];

export const SKILL_SUGGESTIONS = [
  'Animal care',
  'Carpentry',
  'Cooking',
  'Customer service',
  'Data entry',
  'Event coordination',
  'First aid',
  'Gardening',
  'Heavy lifting',
  'Logistics',
  'Organizing',
  'Outdoor work',
  'Patience',
  'Photography',
  'Public speaking',
  'Teaching',
  'Teamwork',
  'Tech support',
  'Translation',
];

export const toDateInput = (value) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60000).toISOString().slice(0, 10);
};

export const formatDate = (value, options = {}) => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  const format = { month: 'short', day: 'numeric', year: 'numeric', ...options };
  if (format.year === false) delete format.year;
  return date.toLocaleDateString('en-US', format);
};

export const formatLongDate = (value) =>
  formatDate(value, { weekday: 'short', month: 'short', day: 'numeric', year: false });

export const formatTime = (value) => {
  if (!value) return '';
  const [hours, minutes] = value.split(':').map(Number);
  if (Number.isNaN(hours)) return value;
  const date = new Date();
  date.setHours(hours, minutes || 0, 0, 0);
  return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
};

export const timeAgo = (value) => {
  if (!value) return '';
  const date = new Date(value);
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (seconds < 60) return 'Just now';
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  if (seconds < 604800) return `${Math.floor(seconds / 86400)}d ago`;
  return formatDate(date, { year: false });
};

export const initials = (name = '') =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();

export const avatarColor = (name = '') => {
  const colors = [
    'sage',
    'clay',
    'sky',
    'gold',
    'lilac',
    'rose',
    'mint',
  ];
  const sum = [...name].reduce((total, char) => total + char.charCodeAt(0), 0);
  return colors[sum % colors.length];
};

export const formatHours = (value) => {
  const number = Number(value || 0);
  return Number.isInteger(number) ? String(number) : number.toFixed(1);
};

export const pluralize = (count, singular, plural = `${singular}s`) =>
  `${count} ${count === 1 ? singular : plural}`;

export const todayInput = () => toDateInput(new Date());
