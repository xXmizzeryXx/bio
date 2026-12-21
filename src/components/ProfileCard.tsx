import { site } from '../data/site';
import { Icon } from './Icons';
import { MaterialIcon } from './MaterialIcon';

/** Scalloped "sunny" shape badge, a playful accent in the style of Caelestia's badges. */
function SunnyBadge() {
  const petals = Array.from({ length: 10 }, (_, index) => {
    const angle = (index / 10) * Math.PI * 2;
    return { cx: 20 + Math.cos(angle) * 10.4, cy: 20 + Math.sin(angle) * 10.4 };
  });

  return (
    <span className="badge badge--sunny" aria-hidden="true">
      <svg className="badge__shape" viewBox="0 0 40 40" focusable="false">
        {petals.map((petal, index) => (
          <circle key={index} cx={petal.cx} cy={petal.cy} r="8.4" />
        ))}
        <circle cx="20" cy="20" r="13" />
      </svg>
      <span className="badge__glyph">hi</span>
    </span>
  );
}

/**
 * Identity card in the style of Caelestia's dashboard "user" card: a large
 * pill-shaped photo with a gem logo badge and a scalloped badge, the pill handle,
 * then name, role, skills and a tonal GitHub row.
 */
export function ProfileCard() {
  return (
    <article className="dcard user-card" data-workspace="bio" aria-label="Profile">
      <div className="user-card__top">
        <div className="user-card__avatar">
          <img
            className="user-card__photo"
            src={site.avatar}
            alt={`${site.name} avatar`}
            width={256}
            height={256}
            draggable={false}
          />
          <span className="badge badge--gem" aria-hidden="true">
            <MaterialIcon name="auto_awesome" size={17} />
          </span>
          <SunnyBadge />
        </div>

        <span className="user-card__pill">
          <MaterialIcon name="alternate_email" size={14} />
          {site.contact.handle}
        </span>
      </div>

      <div className="user-card__main">
        <h1 className="user-card__name">{site.name}</h1>
        <p className="user-card__role">{site.role}</p>

        <ul className="skills" aria-label="Skills">
          {site.skills.map((skill) => (
            <li key={skill} className="skill">
              {skill}
            </li>
          ))}
        </ul>
      </div>

      <div className="user-card__foot">
        {site.socials.map((social) => (
          <a
            key={social.href}
            className="github-link"
            href={social.href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${social.label} (opens in a new tab)`}
          >
            <Icon name={social.icon} size={17} />
            <span>{social.label}</span>
            <MaterialIcon name="arrow_outward" size={16} className="github-link__arrow" />
          </a>
        ))}
      </div>
    </article>
  );
}
