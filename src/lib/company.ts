const key = 'humora.company';

// Capture once per document. A pending callback must never pick up a later selection.
function workspacePath() {
  return /^\/(app|admin)(\/|$)/.test(location.pathname);
}
function selection() {
  if (typeof window === 'undefined' || !workspacePath()) return;
  const raw = sessionStorage.getItem(key);
  if (!raw) return;
  const [company, session] = raw.split('/');
  if (company && session) return { company, session };
}
export const selected = selection();

export function companyHeaders(): Record<string, string> {
  return selected
    ? {
        'x-humora-company': selected.company,
        'x-humora-session': selected.session,
      }
    : {};
}

export function enterCompany(company: string, session: string) {
  sessionStorage.setItem(key, company + '/' + session);
  location.replace('/app');
}
export function exitCompany(destination = '/platform') {
  sessionStorage.removeItem(key);
  location.replace(destination);
}

if (typeof window !== 'undefined') {
  window.addEventListener('pageshow', (e) => {
    if (e.persisted && workspacePath()) location.reload();
  });
}
