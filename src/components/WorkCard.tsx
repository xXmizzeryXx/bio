import type { CSSProperties } from 'react';
import { site } from '../data/site';
import { MaterialIcon, type MaterialIconName } from './MaterialIcon';

const TAG_ICONS: Record<string, MaterialIconName> = {
  platform: 'language',
  proxy: 'swap_horiz',
  network: 'cloud',
  games: 'sports_esports',
  'discord bot': 'smart_toy',
  api: 'api',
  tooling: 'build',
};

const iconForTag = (tag: string): MaterialIconName => TAG_ICONS[tag] ?? 'language';

type WorkCardProps = {
  copied: boolean;
  onCopy: () => void;
};

/**
 * Projects card. The nine projects sit in one connected stack of tonal rows,
 * in the style of Caelestia's settings and launcher lists: icon blob, name with
 * a short description, tag, and an open arrow.
 */
export function WorkCard({ copied, onCopy }: WorkCardProps) {
  const projects = site.projects;
  const total = projects.length;

  return (
    <section className="dcard work-card" data-workspace="work" aria-labelledby="work-title">
      <div className="work-card__head">
        <h2 className="work-card__title" id="work-title">
          My work
          <span className="work-card__count" aria-label={`${total} projects`}>
            {String(total).padStart(2, '0')}
          </span>
        </h2>

        <button
          type="button"
          className={`copy-btn${copied ? ' is-copied' : ''}`}
          onClick={onCopy}
          aria-label={copied ? `Copied! ${site.contact.handle} is on your clipboard` : `Add ${site.contact.handle} to clipboard`}
          title={`Copy ${site.contact.handle} to the clipboard`}
        >
          <span>{copied ? site.contact.copied : site.contact.button}</span>
          <MaterialIcon name={copied ? 'check' : 'content_copy'} size={15} />
        </button>
      </div>

      <ul className="projects">
        {projects.map((project) => (
          <li key={project.name} className="projects__item">
            <a
              className="project"
              href={project.href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${project.name} — ${project.desc} (opens on GitHub in a new tab)`}
              style={{ '--tint': project.accent } as CSSProperties}
            >
              <span className="project__icon" aria-hidden="true">
                <MaterialIcon name={iconForTag(project.tag)} size={17} />
              </span>
              <span className="project__text">
                <span className="project__name">{project.name}</span>
                <span className="project__desc" title={project.desc}>
                  {project.desc}
                </span>
              </span>
              <span className="project__tag">{project.tag}</span>
              <span className="project__arrow" aria-hidden="true">
                <MaterialIcon name="arrow_outward" size={15} />
              </span>
            </a>
          </li>
        ))}
      </ul>

      <div className="work-card__foot">
        <span className="work__range">{total} projects</span>
        <span className="work__hint" aria-hidden="true">
          opens on GitHub
          <MaterialIcon name="arrow_outward" size={13} />
        </span>
      </div>
    </section>
  );
}
