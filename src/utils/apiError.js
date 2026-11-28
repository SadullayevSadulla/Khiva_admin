const pathOf = (item) => {
  const path = item?.path ?? item?.field ?? item?.param;
  return Array.isArray(path) ? path.join('.') : path || '';
};

const describeIssues = (data) => {
  const list = [data?.errors, data?.issues, data?.details, data?.error?.issues].find(
    (candidate) => Array.isArray(candidate) && candidate.length
  );
  if (!list) return '';
  return list
    .map((item) => {
      if (typeof item === 'string') return item;
      const message = item?.message || item?.msg || '';
      const path = pathOf(item);
      return path ? `${path}: ${message}` : message;
    })
    .filter(Boolean)
    .join('; ');
};

export function getApiError(err, fallback = 'Xatolik yuz berdi!') {
  const res = err?.response;
  if (!res) return err?.message || "Serverga ulanib bo'lmadi (tarmoq yoki CORS xatosi).";

  const data = res.data;
  const raw = data?.message ?? data?.error ?? data?.errors ?? data;
  let text = '';
  if (typeof raw === 'string') text = raw;
  else if (Array.isArray(raw)) text = '';
  else if (raw && typeof raw === 'object') {
    text = Object.values(raw).flat().map((x) => (typeof x === 'string' ? x : JSON.stringify(x))).join('; ');
  }

  const details = describeIssues(data);
  if (details) text = text && !text.includes(details) ? `${text} (${details})` : details;

  return `${res.status}: ${text || fallback}`;
}