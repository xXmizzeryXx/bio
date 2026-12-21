export type MaterialIconName =
  | 'alternate_email'
  | 'api'
  | 'arrow_forward'
  | 'arrow_outward'
  | 'auto_awesome'
  | 'build'
  | 'check'
  | 'cloud'
  | 'content_copy'
  | 'grid_view'
  | 'language'
  | 'lock'
  | 'lyrics'
  | 'music_note'
  | 'pause'
  | 'person'
  | 'play_arrow'
  | 'power_settings_new'
  | 'refresh'
  | 'skip_next'
  | 'skip_previous'
  | 'smart_toy'
  | 'sports_esports'
  | 'swap_horiz'
  | 'volume_off'
  | 'volume_up';

type MaterialIconProps = {
  name: MaterialIconName;
  size?: number;
  className?: string;
};

/**
 * Icon from a self-hosted subset of Material Symbols Rounded, the same icon
 * family Caelestia Shell uses. The glyph is drawn from the icon name ligature.
 */
export function MaterialIcon({ name, size = 20, className = '' }: MaterialIconProps) {
  return (
    <span
      className={`msym${className ? ` ${className}` : ''}`}
      style={{ fontSize: `${size}px` }}
      aria-hidden="true"
    >
      {name}
    </span>
  );
}
