export default function StatusPill({ status }) {
  const value = status || 'Unknown';
  return (
    <span className={`status-pill status-${value.toLowerCase().replace(/\s+/g, '-')}`}>
      <span className="status-dot" />
      {value}
    </span>
  );
}
