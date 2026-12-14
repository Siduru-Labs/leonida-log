export function Tick({ on, onClick, label }: { on: boolean; onClick: () => void; label: string }) {
  return <button className={'tick' + (on ? ' on' : '')} role="checkbox" aria-checked={on} aria-label={label} onClick={onClick}>{on ? '✓' : ''}</button>
}

export const has = (q: string, ...s: string[]) => !q || s.some(x => x.toLowerCase().includes(q))
