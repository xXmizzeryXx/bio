(() => {
    'use strict';

    const SITE = window.SITE || {};
    const wrapper = document.getElementById('wrapper');
    const profileCard = document.getElementById('profile');
    const musicCard = document.getElementById('music');
    const workCard = document.getElementById('work');
    const grid = document.getElementById('workGrid');
    const pagination = document.getElementById('pagination');
    const previous = document.getElementById('previousProjects');
    const next = document.getElementById('nextProjects');
    const status = document.getElementById('projectPageStatus');
    const countLabel = document.getElementById('projectCount');
    const empty = document.getElementById('emptyProjects');
    const copyBtn = document.getElementById('copyContact');
    const scene = document.querySelector('.scene');
    const glassDefs = document.getElementById('glassDefs');
    const SVG_NS = 'http://www.w3.org/2000/svg';
    const NEUTRAL_MAP = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
    let filterSeq = 0;
    let lensStarted = 0;

    let projects = [];
    let page = 0;
    let pageSize = 1;
    let columnCount = 1;
    let gridHeight = 0;
    let rowGap = 10;
    let pendingFrame = 0;

    const pixels = value => parseFloat(value) || 0;

    const outerHeight = element => {
        const style = getComputedStyle(element);
        return element.getBoundingClientRect().height + pixels(style.marginTop) + pixels(style.marginBottom);
    };

    const make = (tag, className, text) => {
        const node = document.createElement(tag);
        if (className) node.className = className;
        if (text !== undefined) node.textContent = text;
        return node;
    };

    const makeIcon = (className, label) => {
        const node = document.createElement('i');
        node.className = className;
        if (label) {
            node.setAttribute('role', 'img');
            node.setAttribute('aria-label', label);
        } else {
            node.setAttribute('aria-hidden', 'true');
        }
        return node;
    };

    /* ---------------------------------------------------------------- glass shell */

    function glassify(card) {
        const inner = make('div', 'card-inner');
        while (card.firstChild) inner.appendChild(card.firstChild);

        ['glass-refraction', 'glass-tint', 'glass-sheen', 'glass-rim'].forEach(className => {
            const layer = make('div', className);
            layer.setAttribute('aria-hidden', 'true');
            card.appendChild(layer);
        });

        card.appendChild(inner);
        return inner;
    }

    // The refraction layer shows the real backdrop, so it must sit exactly under
    // the page background: same cover scale, offset by each card's position.
    function alignGlass() {
        const viewportWidth = window.innerWidth;
        const viewportHeight = window.innerHeight;
        const imageWidth = scene.naturalWidth || 1600;
        const imageHeight = scene.naturalHeight || 900;
        const scale = Math.max(viewportWidth / imageWidth, viewportHeight / imageHeight);
        const backgroundWidth = imageWidth * scale;
        const backgroundHeight = imageHeight * scale;
        const offsetX = -(backgroundWidth - viewportWidth) / 2;
        const offsetY = -(backgroundHeight - viewportHeight) / 2;

        document.querySelectorAll('.glass-refraction').forEach(layer => {
            const rect = layer.getBoundingClientRect();
            layer.style.backgroundSize = `${backgroundWidth}px ${backgroundHeight}px`;
            layer.style.backgroundPosition = `${offsetX - rect.left}px ${offsetY - rect.top}px`;
        });
    }

    /* Signed distance to a rounded rectangle, negative inside. */
    function roundedDistance(px, py, width, height, radius) {
        const halfW = width / 2;
        const halfH = height / 2;
        const qx = Math.abs(px - halfW) - (halfW - radius);
        const qy = Math.abs(py - halfH) - (halfH - radius);
        return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - radius;
    }

    /* Build the displacement map for one card. Two optical effects live in it:
       a bevel that points each rim pixel's sample outward (hardest at the very
       edge) so the scene bends around the glass, and a whisper of magnification
       across the body so the pane reads as a lens instead of a flat tint. */
    function buildLens(layer) {
        const card = layer.parentElement;
        const layerRect = layer.getBoundingClientRect();
        const cardRect = card.getBoundingClientRect();
        const width = Math.round(layerRect.width);
        const height = Math.round(layerRect.height);
        if (width < 16 || height < 16) return null;

        const cardStyle = getComputedStyle(card);
        const cardWidth = cardRect.width;
        const cardHeight = cardRect.height;
        const radius = Math.min(pixels(cardStyle.borderTopLeftRadius) || 12, Math.min(cardWidth, cardHeight) / 2);
        const originX = cardRect.left - layerRect.left;
        const originY = cardRect.top - layerRect.top;

        const band = Math.max(16, Math.min(28, Math.min(cardWidth, cardHeight) * 0.15));
        const bend = Math.min(30, band * 1.1);
        const magnify = 0.012;
        const mapScale = bend * 2;

        const scale = 0.5;
        const mapWidth = Math.max(8, Math.round(width * scale));
        const mapHeight = Math.max(8, Math.round(height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = mapWidth;
        canvas.height = mapHeight;
        const context = canvas.getContext('2d');
        const image = context.createImageData(mapWidth, mapHeight);
        const data = image.data;
        const epsilon = 1.5;
        const centerX = cardWidth / 2;
        const centerY = cardHeight / 2;

        for (let y = 0; y < mapHeight; y++) {
            const localY = y / scale - originY;
            for (let x = 0; x < mapWidth; x++) {
                const index = (y * mapWidth + x) * 4;
                data[index + 3] = 255;
                const localX = x / scale - originX;
                const depth = -roundedDistance(localX, localY, cardWidth, cardHeight, radius);
                if (depth < 0) {
                    data[index] = 128;
                    data[index + 1] = 128;
                    continue;
                }

                let offsetX = (centerX - localX) * magnify;
                let offsetY = (centerY - localY) * magnify;

                if (depth <= band) {
                    const falloff = Math.pow(1 - depth / band, 1.5);
                    const dx = roundedDistance(localX + epsilon, localY, cardWidth, cardHeight, radius)
                        - roundedDistance(localX - epsilon, localY, cardWidth, cardHeight, radius);
                    const dy = roundedDistance(localX, localY + epsilon, cardWidth, cardHeight, radius)
                        - roundedDistance(localX, localY - epsilon, cardWidth, cardHeight, radius);
                    const length = Math.hypot(dx, dy) || 1;
                    offsetX += (dx / length) * falloff * bend;
                    offsetY += (dy / length) * falloff * bend;
                }

                data[index] = Math.max(0, Math.min(255, 127.5 + (offsetX / mapScale) * 255));
                data[index + 1] = Math.max(0, Math.min(255, 127.5 + (offsetY / mapScale) * 255));
            }
        }

        context.putImageData(image, 0, 0);
        return { url: canvas.toDataURL('image/png'), bend: mapScale, width, height };
    }

    function ensureFilter(layer) {
        if (layer.__lens) return layer.__lens;
        const id = `glassLens${++filterSeq}`;
        const filter = document.createElementNS(SVG_NS, 'filter');
        filter.setAttribute('id', id);
        filter.setAttribute('filterUnits', 'userSpaceOnUse');
        filter.setAttribute('color-interpolation-filters', 'sRGB');

        const image = document.createElementNS(SVG_NS, 'feImage');
        image.setAttribute('preserveAspectRatio', 'none');
        image.setAttribute('result', 'lensmap');
        image.setAttribute('href', NEUTRAL_MAP);

        const displacement = document.createElementNS(SVG_NS, 'feDisplacementMap');
        displacement.setAttribute('in', 'SourceGraphic');
        displacement.setAttribute('in2', 'lensmap');
        displacement.setAttribute('xChannelSelector', 'R');
        displacement.setAttribute('yChannelSelector', 'G');
        displacement.setAttribute('scale', '0');

        filter.append(image, displacement);
        glassDefs.appendChild(filter);

        layer.__lens = { filter, image, displacement, width: 0, height: 0 };
        layer.style.filter = `url(#${id}) brightness(0.66) saturate(1.15) contrast(1.05)`;
        return layer.__lens;
    }

    function updateGlass(force) {
        const now = performance.now();
        if (!force && now - lensStarted < 90) return;
        lensStarted = now;

        document.querySelectorAll('.glass-refraction').forEach(layer => {
            const lens = ensureFilter(layer);
            const rect = layer.getBoundingClientRect();
            const width = Math.round(rect.width);
            const height = Math.round(rect.height);
            if (width < 16 || height < 16) return;
            if (!force && Math.abs(width - lens.width) < 2 && Math.abs(height - lens.height) < 2) return;

            const map = buildLens(layer);
            if (!map) return;
            lens.width = width;
            lens.height = height;
            lens.filter.setAttribute('x', '-1');
            lens.filter.setAttribute('y', '-1');
            lens.filter.setAttribute('width', width + 2);
            lens.filter.setAttribute('height', height + 2);
            lens.image.setAttribute('x', '0');
            lens.image.setAttribute('y', '0');
            lens.image.setAttribute('width', width);
            lens.image.setAttribute('height', height);
            lens.image.setAttribute('href', map.url);
            lens.displacement.setAttribute('scale', String(map.bend));
        });
    }

    /* ---------------------------------------------------------------- profile */

    function renderProfile(inner) {
        if (SITE.status) {
            const statusIcon = make('div', 'status-icon');
            statusIcon.title = SITE.status;
            statusIcon.appendChild(makeIcon('fa-solid fa-wifi', SITE.status));
            inner.appendChild(statusIcon);
        }

        const avatarWrap = make('div', 'avatar-container');
        const avatar = make('img', 'main-avatar');
        avatar.src = SITE.avatar || '';
        avatar.alt = `${SITE.name || 'profile'} avatar`;
        avatar.width = 56;
        avatar.height = 56;
        avatarWrap.appendChild(avatar);

        const name = make('h1', 'name', SITE.name || 'your name');

        const description = make('p', 'description', SITE.role || '');
        if (Array.isArray(SITE.skills) && SITE.skills.length) {
            description.appendChild(make('span', '', `skills: ${SITE.skills.join(', ')}`));
        }

        const socials = make('div', 'socials');
        (SITE.socials || []).forEach(social => {
            const link = make('a');
            link.href = social.href;
            link.target = '_blank';
            link.rel = 'noopener';
            link.setAttribute('aria-label', social.label || social.href);
            link.appendChild(makeIcon(social.icon || 'fa-solid fa-link', social.label));
            socials.appendChild(link);
        });

        inner.append(avatarWrap, name, description, socials);
    }

    /* ---------------------------------------------------------------- music */

    function renderMusic(inner) {
        const track = SITE.nowPlaying || {};
        const audio = make('audio');
        audio.id = 'bgAudio';
        audio.loop = true;
        audio.preload = 'auto';
        audio.src = track.src || '';
        audio.volume = Math.min(1, Math.max(0, (track.volume ?? 50) / 100));
        document.body.appendChild(audio);

        const header = make('div', 'music-header');
        const logo = make('div', 'music-logo');
        logo.appendChild(makeIcon(track.icon || 'fa-brands fa-spotify'));
        const info = make('div', 'music-info');
        const statusLine = make('span', 'music-status', track.status || 'now playing');
        const trackName = make('span', 'music-track', track.track || 'no track');
        const artist = make('span', 'music-artist', track.artist || '');
        info.append(statusLine, trackName, artist);
        header.append(logo, info);

        const controls = make('div', 'music-controls');
        const rewind = make('button');
        rewind.type = 'button';
        rewind.setAttribute('aria-label', 'Rewind 5 seconds');
        rewind.appendChild(makeIcon('fa-solid fa-backward-step'));

        const playPause = make('button');
        playPause.type = 'button';
        playPause.id = 'playPauseBtn';
        playPause.setAttribute('aria-label', 'Play');
        playPause.appendChild(makeIcon('fa-solid fa-play'));

        const forward = make('button');
        forward.type = 'button';
        forward.setAttribute('aria-label', 'Forward 5 seconds');
        forward.appendChild(makeIcon('fa-solid fa-forward-step'));

        controls.append(rewind, playPause, forward);

        const volumeControl = make('label', 'volume-control');
        volumeControl.htmlFor = 'volumeSlider';
        const volumeLabel = make('span', '', 'Volume');
        const volumeSlider = make('input');
        volumeSlider.type = 'range';
        volumeSlider.id = 'volumeSlider';
        volumeSlider.min = '0';
        volumeSlider.max = '100';
        volumeSlider.value = String(track.volume ?? 50);
        volumeSlider.setAttribute('aria-label', 'Music volume');
        volumeSlider.setAttribute('aria-valuetext', `${volumeSlider.value}%`);
        const volumeValue = make('output', '', `${volumeSlider.value}%`);
        volumeValue.htmlFor = 'volumeSlider';
        volumeControl.append(volumeLabel, volumeSlider, volumeValue);

        inner.append(header, controls, volumeControl);

        let usable = false;
        const setUsable = (value, note) => {
            usable = value;
            playPause.disabled = !value;
            rewind.disabled = !value;
            forward.disabled = !value;
            statusLine.textContent = value ? (track.status || 'now playing') : 'no audio file';
            if (note) artist.textContent = note;
        };

        audio.addEventListener('loadedmetadata', () => setUsable(true));
        audio.addEventListener('error', () => setUsable(false, `add ${track.src || 'a track'}`));
        if (!track.src) setUsable(false, 'add a track in content.js');

        const paint = () => {
            playPause.querySelector('i').className = audio.paused ? 'fa-solid fa-play' : 'fa-solid fa-pause';
            playPause.setAttribute('aria-label', audio.paused ? 'Play' : 'Pause');
        };

        playPause.addEventListener('click', () => {
            if (!usable) return;
            if (audio.paused) audio.play().then(paint).catch(() => {});
            else { audio.pause(); paint(); }
        });

        rewind.addEventListener('click', () => { if (usable) audio.currentTime = Math.max(0, audio.currentTime - 5); });
        forward.addEventListener('click', () => { if (usable) audio.currentTime = Math.min(audio.duration || 0, audio.currentTime + 5); });

        volumeSlider.addEventListener('input', () => {
            audio.volume = Number(volumeSlider.value) / 100;
            volumeSlider.setAttribute('aria-valuetext', `${volumeSlider.value}%`);
            volumeValue.value = `${volumeSlider.value}%`;
        });

        audio.addEventListener('play', paint);
        audio.addEventListener('pause', paint);
        return { audio, usable: () => usable };
    }

    /* ---------------------------------------------------------------- projects */

    function renderProjects(inner) {
        const gridNode = inner.querySelector('.work-grid');
        gridNode.textContent = '';

        (SITE.projects || []).forEach(project => {
            const link = make('a', 'work-item');
            link.href = project.href || '#';
            if ((project.href || '#') !== '#') {
                link.target = '_blank';
                link.rel = 'noopener';
            }

            const icon = make('div', 'work-icon');
            icon.appendChild(makeIcon(project.icon || 'fa-solid fa-folder'));

            const info = make('div', 'work-info');
            info.appendChild(make('span', 'work-name', project.name || 'project'));
            const desc = make('span', 'work-desc', project.desc || '');
            desc.title = project.desc || '';
            info.appendChild(desc);

            link.append(icon, info);
            gridNode.appendChild(link);
        });

        countLabel.textContent = String((SITE.projects || []).length);
    }

    /* ---------------------------------------------------------------- paging */

    function showPage() {
        const start = page * pageSize;
        const end = Math.min(start + pageSize, projects.length);
        const lastRowSize = (end - start) % columnCount || columnCount;
        const lastRowStart = end - lastRowSize;

        projects.forEach((project, index) => {
            project.hidden = index < start || index >= end;
            // Twelve tracks let an incomplete last row share the full width.
            project.style.gridColumn = `span ${12 / (index >= lastRowStart && index < end ? lastRowSize : columnCount)}`;
            const description = project.querySelector('.work-desc');
            if (description) description.title = description.textContent.trim();
        });

        const visibleRows = Math.ceil((end - start) / columnCount);
        if (visibleRows) {
            grid.style.setProperty('--project-row-height', `${Math.min(140,
                (gridHeight - (visibleRows - 1) * rowGap) / visibleRows)}px`);
        }

        pagination.hidden = projects.length <= pageSize;
        previous.disabled = page === 0;
        next.disabled = end >= projects.length;
        status.textContent = projects.length ? `${start + 1}\u2013${end} of ${projects.length}` : '';
    }

    function fitProjects() {
        pendingFrame = 0;
        const firstVisible = page * pageSize;
        const count = projects.length;
        const width = Math.min(window.innerWidth, window.visualViewport?.width || window.innerWidth);
        const height = Math.min(window.innerHeight, window.visualViewport?.height || window.innerHeight);
        const compact = height < 620;
        const wide = (count > 2 && width >= 820) || (width >= 640 && height < 500);
        wrapper.dataset.layout = wide ? 'wide' : 'stacked';
        wrapper.dataset.compact = String(compact);

        const bodyStyle = getComputedStyle(document.body);
        const availableWidth = width - pixels(bodyStyle.paddingLeft) - pixels(bodyStyle.paddingRight);
        const availableHeight = height - pixels(bodyStyle.paddingTop) - pixels(bodyStyle.paddingBottom);
        const gap = pixels(getComputedStyle(wrapper).gap);
        const workStyle = getComputedStyle(inner());
        // The card's own border lives on .card, its padding on .card-inner.
        const cardStyle = getComputedStyle(workCard);
        const horizontalEdges = pixels(workStyle.paddingLeft) + pixels(workStyle.paddingRight)
            + pixels(cardStyle.borderLeftWidth) + pixels(cardStyle.borderRightWidth);
        const verticalEdges = pixels(workStyle.paddingTop) + pixels(workStyle.paddingBottom)
            + pixels(cardStyle.borderTopWidth) + pixels(cardStyle.borderBottomWidth);
        const gridGap = pixels(getComputedStyle(grid).rowGap);
        const minCardWidth = wide ? (compact ? 170 : 200) : (width < 360 ? 220 : 140);
        const minRowHeight = compact ? 76 : 92;
        let desiredColumns = 3;

        if (wide) {
            const profileWidth = compact ? 220 : 260;
            const maxColumns = Math.max(1, Math.min(4, Math.floor(
                (availableWidth - profileWidth - gap - horizontalEdges + gridGap) / (minCardWidth + gridGap)
            )));
            desiredColumns = Math.min(maxColumns, Math.max(1, Math.ceil(Math.sqrt(count / 1.5))));
            wrapper.style.setProperty('--profile-width', `${profileWidth}px`);
            wrapper.style.width = `${profileWidth + gap + horizontalEdges
                + desiredColumns * minCardWidth + (desiredColumns - 1) * gridGap}px`;
        } else {
            wrapper.style.width = `${Math.min(availableWidth, count > 2 ? 620 : 420)}px`;
            wrapper.style.height = '';
        }

        const workWidth = workCard.getBoundingClientRect().width;
        const gridWidth = workWidth - horizontalEdges;
        const columns = Math.max(1, Math.min(count || 1, desiredColumns,
            Math.floor((gridWidth + gridGap + 0.5) / (minCardWidth + gridGap))));
        columnCount = columns;
        rowGap = gridGap;
        grid.style.gridTemplateColumns = 'repeat(12, minmax(0, 1fr))';

        const chrome = verticalEdges
            + outerHeight(workCard.querySelector('.card-header'))
            + outerHeight(workCard.querySelector('.divider'));
        const maxHeight = wide
            ? Math.min(availableHeight, 620)
            : availableHeight - outerHeight(profileCard) - outerHeight(musicCard) - 2 * gap;
        const pagerStyle = getComputedStyle(pagination);
        const pagerHeight = pixels(pagerStyle.height) + pixels(pagerStyle.marginTop);
        let rows = Math.max(1, Math.floor((maxHeight - chrome + gridGap) / (minRowHeight + gridGap)));
        const needsPages = count > rows * columns;
        if (needsPages) {
            rows = Math.max(1, Math.floor((maxHeight - chrome - pagerHeight + gridGap) / (minRowHeight + gridGap)));
        }
        pageSize = rows * columns;
        page = Math.min(Math.floor(firstVisible / pageSize), Math.max(0, Math.ceil(count / pageSize) - 1));

        const visibleRows = Math.ceil(Math.min(count, pageSize) / columns);
        let workHeight = chrome + (visibleRows ? visibleRows * minRowHeight + (visibleRows - 1) * gridGap : 80)
            + (needsPages ? pagerHeight : 0);
        if (wide) workHeight = Math.max(Math.min(compact ? 264 : 352, maxHeight), workHeight);

        workCard.style.height = `${workHeight}px`;
        if (wide) wrapper.style.height = `${workHeight}px`;

        gridHeight = workHeight - chrome - (needsPages ? pagerHeight : 0);
        showPage();
        alignGlass();
        updateGlass();
    }

    function scheduleFit() {
        if (!pendingFrame) pendingFrame = requestAnimationFrame(fitProjects);
    }

    function inner() {
        return workCard.querySelector('.card-inner') || workCard;
    }

    function readProjects() {
        projects = Array.from(grid.children).filter(element => element.classList.contains('work-item'));
        page = 0;
        grid.hidden = projects.length === 0;
        empty.hidden = projects.length !== 0;
        countLabel.textContent = String(projects.length);
        scheduleFit();
    }

    previous.addEventListener('click', () => { if (page > 0) { page--; showPage(); } });
    next.addEventListener('click', () => {
        if ((page + 1) * pageSize < projects.length) { page++; showPage(); }
    });

    /* ---------------------------------------------------------------- copy handle */

    if (SITE.contact && SITE.contact.handle) {
        const buttonLabel = SITE.contact.button || `copy ${SITE.contact.handle}`;
        const paintButton = (label, iconClass) => {
            copyBtn.textContent = label;
            copyBtn.appendChild(makeIcon(iconClass));
        };
        paintButton(buttonLabel, 'fa-solid fa-arrow-right');
        copyBtn.addEventListener('click', () => {
            const done = () => {
                paintButton(SITE.contact.copied || 'Copied!', 'fa-solid fa-check');
                window.setTimeout(() => paintButton(buttonLabel, 'fa-solid fa-arrow-right'), 1800);
            };
            if (navigator.clipboard?.writeText) {
                navigator.clipboard.writeText(SITE.contact.handle).then(done).catch(done);
            } else {
                done();
            }
        });
    } else {
        copyBtn.hidden = true;
    }

    /* ---------------------------------------------------------------- boot */

    const profileInner = glassify(profileCard);
    const musicInner = glassify(musicCard);
    glassify(workCard);
    renderProjects(workCard.querySelector('.card-inner'));

    renderProfile(profileInner);
    const music = renderMusic(musicInner);

    if (SITE.name) document.title = SITE.name;

    /* enter overlay */
    const overlay = document.getElementById('overlay');
    let entered = false;

    function enterSite() {
        if (entered) return;
        entered = true;
        if (music.usable()) {
            music.audio.play().then(() => {
                const button = document.getElementById('playPauseBtn');
                const icon = button && button.querySelector('i');
                if (icon) icon.className = 'fa-solid fa-pause';
                if (button) button.setAttribute('aria-label', 'Pause');
            }).catch(() => {});
        }
        overlay.classList.add('fade-out');
        window.setTimeout(() => { overlay.style.display = 'none'; }, 800);
    }

    overlay.addEventListener('click', enterSite);
    overlay.addEventListener('keydown', event => {
        if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            enterSite();
        }
    });

    /* keep the glass and the layout in sync */
    window.addEventListener('resize', scheduleFit);
    window.visualViewport?.addEventListener('resize', scheduleFit);
    window.addEventListener('scroll', alignGlass, { passive: true });
    scene?.addEventListener('load', () => { alignGlass(); scheduleFit(); });
    document.fonts.ready.then(() => { scheduleFit(); alignGlass(); });

    new ResizeObserver(scheduleFit).observe(profileCard);
    new ResizeObserver(scheduleFit).observe(musicCard);
    new MutationObserver(readProjects).observe(grid, { childList: true });

    document.body.classList.add('layout-ready');
    readProjects();
    // Lay out immediately, then again once styles and fonts have settled, so a
    // tab that opens in the background is already sized when it is first painted.
    fitProjects();
    window.setTimeout(fitProjects, 0);
    alignGlass();
    updateGlass(true);
    window.setTimeout(() => { alignGlass(); updateGlass(true); }, 120);
    window.setTimeout(() => updateGlass(true), 600);
})();
