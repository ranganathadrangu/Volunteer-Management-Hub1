import { avatarColor, initials } from '../utils';

export default function Avatar({ name, size = 'md', className = '' }) {
  return (
    <span
      className={`avatar avatar-${size} avatar-${avatarColor(name)} ${className}`}
      aria-hidden="true"
      title={name}
    >
      {initials(name)}
    </span>
  );
}
