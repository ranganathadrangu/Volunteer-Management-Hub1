export default function EmptyState({ icon: Icon, title, message, action }) {
  return (
    <div className="empty-state">
      {Icon ? (
        <span className="empty-icon">
          <Icon size={26} strokeWidth={1.8} />
        </span>
      ) : null}
      <h3>{title}</h3>
      <p>{message}</p>
      {action}
    </div>
  );
}
