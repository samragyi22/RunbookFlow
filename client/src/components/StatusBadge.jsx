function StatusBadge({ status }) {
  const value = (status || 'pending').toLowerCase();
  return <span className={`badge badge--${value}`}>{value.replace('_', ' ')}</span>;
}

export default StatusBadge;
