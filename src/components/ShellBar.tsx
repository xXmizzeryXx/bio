import { TABS, type WorkspaceId } from '../data/tabs';
import { useClock } from '../hooks/useClock';
import { MaterialIcon } from './MaterialIcon';

type ShellBarProps = {
  active: WorkspaceId;
  onSelect: (id: WorkspaceId) => void;
  onLock: () => void;
};

/**
 * The floating desktop bar: logo, section pills, live clock and lock button.
 * It sits on the left edge on wide screens and becomes a top bar on phones.
 */
export function ShellBar({ active, onSelect, onLock }: ShellBarProps) {
  const now = useClock();
  const hours24 = now.getHours();
  const hours = String(hours24 % 12 || 12).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  const meridiem = hours24 >= 12 ? 'PM' : 'AM';
  const fullTime = now.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
  const dateLabel = now.toLocaleDateString(undefined, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  return (
    <aside className="bar" aria-label="mizzery desktop bar">
      <span className="bar__logo" title="mizzery" aria-hidden="true">
        <MaterialIcon name="auto_awesome" size={20} />
      </span>

      <nav className="bar__workspaces" aria-label="Jump to section">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`ws${active === item.id ? ' is-active' : ''}`}
            onClick={() => onSelect(item.id)}
            aria-label={`Show ${item.label.toLowerCase()}`}
            aria-current={active === item.id ? 'true' : undefined}
            title={item.label.toLowerCase()}
          >
            <MaterialIcon name={item.icon} size={19} />
          </button>
        ))}
      </nav>

      <span className="bar__spacer" aria-hidden="true" />

      <time
        className="bar__clock"
        dateTime={now.toISOString()}
        title={dateLabel}
        aria-label={`${fullTime}, ${dateLabel}`}
      >
        <span className="bar__clock-h" aria-hidden="true">
          {hours}
        </span>
        <span className="bar__clock-m" aria-hidden="true">
          {minutes}
        </span>
        <span className="bar__clock-ap" aria-hidden="true">
          {meridiem}
        </span>
      </time>

      <button
        type="button"
        className="bar__lock"
        onClick={onLock}
        aria-label="Lock screen"
        title="Lock screen"
      >
        <MaterialIcon name="power_settings_new" size={19} />
      </button>
    </aside>
  );
}
