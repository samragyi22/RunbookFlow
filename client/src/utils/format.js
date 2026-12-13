export const SEVERITIES = ['low', 'medium', 'high', 'critical'];

export const RUN_STATUSES = ['in_progress', 'completed', 'aborted'];

export const formatDuration = (seconds) => {
  if (seconds === null || seconds === undefined || Number.isNaN(seconds)) return '—';

  const total = Math.max(0, Math.floor(seconds));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  const pad = (value) => String(value).padStart(2, '0');

  return hours > 0 ? `${hours}:${pad(minutes)}:${pad(secs)}` : `${minutes}:${pad(secs)}`;
};

export const formatDateTime = (value) => {
  if (!value) return '—';
  return new Date(value).toLocaleString();
};

export const pluralWord = (count, singular, plural = `${singular}s`) =>
  count === 1 ? singular : plural;

export const pluralize = (count, singular, plural) =>
  `${count} ${pluralWord(count, singular, plural)}`;

export const pluralizeSteps = (count) => pluralize(count, 'step');
