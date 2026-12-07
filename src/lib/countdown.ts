// Countdown-Text für Termine (läuft im Browser, weil die Seite nicht täglich neu gebaut wird).
// Gibt null zurück, wenn der Termin vorbei ist.

const DAY = 86400000;

/** Datum "2026-12-08" als lokale Mitternacht */
function localDay(iso: string): number {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).getTime();
}

export function countdownLabel(start: string, end: string, endTime = '', now = new Date()): string | null {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const toStart = Math.round((localDay(start) - today) / DAY);
  const toEnd = Math.round((localDay(end || start) - today) / DAY);

  if (toEnd < 0) return null;
  if (toStart === 1) return 'morgen geht’s los!';
  if (toStart > 1) return `in ${toStart} tagen`;

  // Termin läuft
  if (toEnd >= 2) return `noch ${toEnd + 1} tage`;
  if (toEnd === 1) return 'morgen letzter tag!';

  // Heute letzter Tag
  const match = endTime.match(/^(\d{1,2})[:.](\d{2})/);
  if (!match) return 'heute letzter tag!';
  const close = new Date(now);
  close.setHours(Number(match[1]), Number(match[2]), 0, 0);
  const left = close.getTime() - now.getTime();
  if (left <= 0) return null;
  const mins = Math.ceil(left / 60000);
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  const rest = [h > 0 ? `${h} h` : '', m > 0 ? `${m} min` : ''].filter(Boolean).join(' ');
  return `heute letzter tag · noch ${rest}`;
}

/** Alle Elemente mit data-cd-start/-end/-time füllen und jede halbe Minute aktualisieren. */
export function initCountdowns(onOver?: (el: HTMLElement) => void) {
  const els = [...document.querySelectorAll<HTMLElement>('[data-cd-end]')];
  if (!els.length) return;
  const tick = () => {
    for (const el of els) {
      const label = countdownLabel(el.dataset.cdStart || '', el.dataset.cdEnd || '', el.dataset.cdTime || '');
      if (label === null) {
        el.hidden = true;
        onOver?.(el);
      } else {
        el.textContent = label;
        el.hidden = false;
      }
    }
  };
  tick();
  setInterval(tick, 30000);
}
