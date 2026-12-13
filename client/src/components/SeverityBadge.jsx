function SeverityBadge({ severity }) {
  const value = (severity || 'medium').toLowerCase();
  return <span className={`badge badge--${value}`}>{value}</span>;
}

export default SeverityBadge;
