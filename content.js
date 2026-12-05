/* ------------------------------------------------------------------
   EDIT THIS FILE — everything personal lives here.
   Nothing in index.html / style.css / app.js needs to change for text edits.
------------------------------------------------------------------ */

window.SITE = {
    // shown in the profile card and as the page title
    name: "mizzery",
    role: "just a guy who likes making stuff on the internet.",
    skills: ["HTML", "CSS", "JS", "TS", "Python", "C#", "Java"],

    // your GitHub avatar
    avatar: "assets/avatar.png",

    status: "online",

    socials: [
        { label: "GitHub", icon: "fa-brands fa-github", href: "https://github.com/xXmizzeryXx" }
    ],

    // copied to the clipboard by the button in the "my work" header
    contact: {
        handle: "@mizzery",
        button: "Add @mizzery",
        copied: "Copied!"
    },

    // assets/lofi.wav is a generated placeholder loop (27s, loops).
    // Point src at any audio file you own to use your own track instead.
    nowPlaying: {
        status: "now playing",
        track: "mizz",
        artist: "by ery",
        icon: "fa-brands fa-spotify",
        src: "assets/lofi.wav",
        volume: 50
    },

    // projects pulled from Plutonium-Net/Plutonium (one tree per project),
    // Plutonium-Workshop, and your personal profile
    projects: [
        { name: "plutonium", desc: "the unblocked games website made for YOU", href: "https://github.com/Plutonium-Net/Plutonium", icon: "fa-solid fa-folder" },
        { name: "compaxy", desc: "web proxy with three interchangeable engines behind one origin", href: "https://github.com/Plutonium-Net/Plutonium/tree/Compaxy", icon: "fa-solid fa-folder" },
        { name: "cf-wisp", desc: "a wisp server running entirely on cloudflare workers", href: "https://github.com/Plutonium-Net/Plutonium/tree/CF-Wisp", icon: "fa-solid fa-folder" },
        { name: "gcdn", desc: "browser-playable games served as standalone html from a cdn", href: "https://github.com/Plutonium-Net/Plutonium/tree/GCDN", icon: "fa-solid fa-folder" },
        { name: "stelena", desc: "the plutonium discord bot with a small read-only api", href: "https://github.com/Plutonium-Net/Plutonium/tree/Stelena", icon: "fa-solid fa-folder" },
        { name: "rapi", desc: "one http surface for four free music sources, no dependencies", href: "https://github.com/Plutonium-Net/Plutonium/tree/RAPI", icon: "fa-solid fa-folder" },
        { name: "plutopack", desc: "single-file portable package format for web apps and games", href: "https://github.com/Plutonium-Workshop/plutopack", icon: "fa-solid fa-folder" },
        { name: "plutostrap", desc: "plutonium's roblox bootstrapper build", href: "https://github.com/Plutonium-Workshop/plutostrap", icon: "fa-solid fa-folder" },
        { name: "eclipse", desc: "the best proxy - with a whole suite built around it", href: "https://github.com/xXmizzeryXx/eclipse", icon: "fa-solid fa-folder" }
    ]
};
