import avatarUrl from '../../assets/avatar.png';
import lofiUrl from '../../assets/lofi.wav';

const envDiscordId =
  typeof import.meta.env.VITE_DISCORD_USER_ID === 'string'
    ? import.meta.env.VITE_DISCORD_USER_ID.trim()
    : '';

export type Project = {
  name: string;
  desc: string;
  href: string;
  tag: string;
  accent: string;
};

export type Social = {
  label: string;
  href: string;
  icon: 'github';
};

/**
 * Everything personal lives here. Change these values to update the site.
 */
export const site = {
  name: 'mizzery',
  role: 'just a guy who likes making stuff on the internet.',
  skills: ['HTML', 'CSS', 'JS', 'TS', 'Python', 'C#', 'Java'],
  avatar: avatarUrl,
  socials: [
    {
      label: 'GitHub',
      icon: 'github',
      href: 'https://github.com/xXmizzeryXx',
    },
  ] satisfies Social[],
  contact: {
    handle: '@mizzery',
    button: 'Add @mizzery',
    copied: 'Copied!',
  },
  // Discord presence is read through Lanyard, a free public relay.
  // The default ID is the Discord profile linked on github.com/xXmizzeryXx.
  // Set VITE_DISCORD_USER_ID in .env.local to use a different account.
  discord: {
    userId: envDiscordId || '1120846397323878481',
    inviteUrl: 'https://discord.gg/lanyard',
  },
  nowPlaying: {
    status: 'now playing',
    track: 'mizz',
    artist: 'by ery',
    src: lofiUrl,
    volume: 50,
  },
  projects: [
    {
      name: 'plutonium',
      desc: 'the unblocked games website made for YOU',
      href: 'https://github.com/Plutonium-Net/Plutonium',
      tag: 'platform',
      accent: '#a9d9ff',
    },
    {
      name: 'compaxy',
      desc: 'web proxy with three interchangeable engines behind one origin',
      href: 'https://github.com/Plutonium-Net/Plutonium/tree/Compaxy',
      tag: 'proxy',
      accent: '#c7b8ff',
    },
    {
      name: 'cf-wisp',
      desc: 'a wisp server running entirely on cloudflare workers',
      href: 'https://github.com/Plutonium-Net/Plutonium/tree/CF-Wisp',
      tag: 'network',
      accent: '#93e6cf',
    },
    {
      name: 'gcdn',
      desc: 'browser-playable games served as standalone html from a cdn',
      href: 'https://github.com/Plutonium-Net/Plutonium/tree/GCDN',
      tag: 'games',
      accent: '#ffc89c',
    },
    {
      name: 'stelena',
      desc: 'the plutonium discord bot with a small read-only api',
      href: 'https://github.com/Plutonium-Net/Plutonium/tree/Stelena',
      tag: 'discord bot',
      accent: '#f6b4d3',
    },
    {
      name: 'rapi',
      desc: 'one http surface for four free music sources, no dependencies',
      href: 'https://github.com/Plutonium-Net/Plutonium/tree/RAPI',
      tag: 'api',
      accent: '#a9d9ff',
    },
    {
      name: 'plutopack',
      desc: 'single-file portable package format for web apps and games',
      href: 'https://github.com/Plutonium-Workshop/plutopack',
      tag: 'tooling',
      accent: '#c7b8ff',
    },
    {
      name: 'plutostrap',
      desc: "plutonium's roblox bootstrapper build",
      href: 'https://github.com/Plutonium-Workshop/plutostrap',
      tag: 'tooling',
      accent: '#93e6cf',
    },
    {
      name: 'eclipse',
      desc: 'the best proxy - with a whole suite built around it',
      href: 'https://github.com/xXmizzeryXx/eclipse',
      tag: 'proxy',
      accent: '#ffc89c',
    },
  ] satisfies Project[],
};
