# Reference notes

These are general observations from sites and open-source projects the owner asked me to study.
No code, copy, images, fonts files, or unique visual assets were taken from any of them.

## Caelestia Shell (caelestia-dots/shell)

The owner asked me to rebuild this bio with the look of Caelestia Shell, a GPL-3.0 desktop shell
for Hyprland on Linux. I used public screenshots and videos from the project README and PRs for
general inspiration. Its shell code is licensed GPL-3.0, so I did not copy or adapt any QML,
C++, or other source from it. The bio is an original React and CSS implementation.

Visual ideas I took inspiration from:

- The floating vertical bar: a logo, workspace pills (the active one is taller and filled with
  the accent color), a stacked clock at the bottom and a lock/power button.
- A dark Material 3 style color scheme with surfaces tinted from the wallpaper, a pale mint
  primary, lavender secondary and peach tertiary accent, round shapes, and soft shadows.
- The dashboard drawer: one dark panel with a tab strip at the top (icon above the label, a
  short rounded active underline and a thin divider) and flat tonal cards inside it.
- Dashboard cards: a user card with a large pill-shaped photo, a gem logo badge, a scalloped
  badge and a pill handle; a media card with circular cover art, a wavy tick progress ring and a
  rounded primary play button between round tonal skip buttons; ring gauges.
- The Nexus settings list style: connected rows with large outer corners and small inner seams,
  each with a soft icon blob, title, supporting text and a trailing arrow.
- "Quick toggles": round icon buttons that are filled with the accent color when a feature is
  on, in a flat tonal sidebar card.
- Rounded Material Symbols icons and Google Sans Flex lettering, with quiet labels and bold
  numbers.
- A lock screen with a large clock and a blurred wallpaper.

What I did differently: the bio keeps one dashboard drawer split into three tabs: Bio, Work and
Links. The Bio tab holds the user card, the Discord presence card and one combined now playing
card with the player and the lyrics side by side; the Work tab holds the connected list of
projects; the Links tab holds the quick toggles. The sidebar keeps three workspace pills, one
for each tab (bio, work, links), and a pill flashes its card when selected again. The lock
button returns to the entry gate. All app logic (audio, Discord presence, Spotify handoff,
project list, React Bits AnimatedContent entrance and ShinyText gate label) is the existing code
of this project. Only AnimatedContent (drawer entrance) and ShinyText (gate label) are used; the
glass, gradient text and spotlight card files were removed when the panels became flat tonal
cards, as in Caelestia.

## Lyrics data (SyncLRC and LRCLIB)

When Discord reports what is playing on Spotify, the lyrics side of the now playing card asks
two free public lyrics APIs from the browser, in this order:

- SyncLRC (https://synclrc.dev, API at https://api.synclrc.dev/lyrics) by track, artist, album and
  duration.
- LRCLIB (https://lrclib.net, API at https://lrclib.net/api/get and /api/search) as the fallback.

Both return LRC text ("[mm:ss.xx] line") for timed lyrics. This project parses those timestamps
itself and shows the line that matches the playback time from Lanyard's Spotify timestamps in an
Apple Music style window: three lines at a time, the active line in the middle, the previous
line above it and the next line below it. When the song moves on, the list slides up by one
line. Untimed (plain) lyrics fall back to a scrollable list.
No lyrics are stored in this project, and no code was taken from either service.

## chancie.me

- It opens with a single personal introduction: a round avatar, a handwritten greeting, and a few short paragraphs about who the person is and what they care about.
- The canvas is mostly black, with a slow glowing line field that moves around the centered text.
- Navigation is a small pill bar at the bottom with plain labels: About Me, My Work, Photography, Contact.
- The tone is personal and curious. The page leads with the person, not a list of skills.

**What fits this site:** keep the portrait, name, and short bio first; use plain labels; let one strong background carry the mood. I did not copy the glowing-line artwork or the script lettering.

## occurs.lol

- The site carries an explicit notice asking visitors not to copy its code, design, or content. I respected that and only recorded high-level impressions.
- It is a personal hub inside a rounded dark panel, with a small floating top navigation.
- The first screen combines a compact profile card, short bio, and social links. Other sections live behind the top navigation.
- Live identity is part of the page: the profile card shows Discord-style status, badges, and activity details next to the bio.

**What fits this site:** a personal homepage can show live Discord presence beside the bio instead of hiding it on a separate page. I did not copy its layout, colors, artwork, copy, or components.

## Result for this site

- Kept the original mountain backdrop, profile, skills, lofi player, all 9 projects, GitHub link, and `@mizzery` copy button.
- Rebuilt the UI with the Caelestia Shell style: floating desktop bar, a dark dashboard drawer with three tabs (Bio, Work, Links) and flat tonal cards, Material 3 colors, Google Sans Flex and Material Symbols Rounded, quick toggles, and a clock lock screen. Music lives in the Bio tab.
- Added a live Discord Rich Presence card with a ring gauge and honest idle, offline, loading, error and setup states.
- One now playing card in the Bio tab holds both the player and the lyrics. When Discord reports a Spotify track, the player switches from the local lofi loop to that track, its album art, live progress, and an Open in Spotify link, and the lyrics side fetches timed lyrics from SyncLRC or LRCLIB and follows the playback time reported by Lanyard. The lyrics show three lines at a time like Apple Music: the active line in the middle, the previous line above it and the next line below it, sliding up one line when the song moves on.
- The UI code, styles, and icon subset are original work. No reference code was copied.
