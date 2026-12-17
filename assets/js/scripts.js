/* Grunge Folio: theme scripts (no dependencies) */
(function () {
    'use strict';

    var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* ---------- Files linked from the computer ----------
       Publii only rewrites images from a post's own folder (media/posts/<id>/). An image or link
       pasted from Tools & Plugins > File Manager (…/input/media/files/name.png) keeps a file:///
       path that only works on your computer; point it at the website's copy (/media/files/name.png). */
    (function () {
        var css = document.querySelector('link[href*="assets/css/style.css"]');
        var root = css ? css.href.replace(/assets\/css\/style\.css.*$/, '').replace(/\/$/, '') : '';
        var fix = function (el, attr) {
            var raw = el.getAttribute(attr) || '';
            var local = raw.match(/^file:.*?\/input(\/media\/.+)$/i);
            if (!local || /^file:/i.test(location.href)) { return; }
            el.setAttribute(attr, root + local[1].replace(/ /g, '%20'));
            if (el.tagName === 'IMG') { el.removeAttribute('srcset'); }
        };
        document.querySelectorAll('img[src^="file:" i]').forEach(function (img) { fix(img, 'src'); });
        document.querySelectorAll('a[href^="file:" i]').forEach(function (a) { fix(a, 'href'); });
    })();

    /* ---------- Keep image layouts together ----------
       Publii's editor saves an image inserted with its image button as a <figure>. A <figure> can't sit
       inside a paragraph, so the browser splits a "Collage" / "Side by side" / "Scrolling row" paragraph
       apart and each image ends up on its own line. This puts the images back into their layout. */
    var layoutOf = function (el) { var m = el.className.match(/\b(collage|columns|marquee)\b/); return m ? m[1] : ''; };
    var mediaOnly = function (el) {
        var clone = el.cloneNode(true);
        clone.querySelectorAll('img, video, picture, source, br, figcaption').forEach(function (n) { n.remove(); });
        return !clone.textContent.trim();
    };
    /* Belongs to the layout before it: an image figure, an empty leftover paragraph,
       or the rest of the same layout paragraph after a split */
    var joins = function (el, kind) {
        if (!el) { return false; }
        if (/^(IMG|VIDEO|PICTURE)$/.test(el.tagName)) { return true; }
        if (el.tagName === 'A') { return !!el.querySelector('img, video') && mediaOnly(el); }
        if (el.tagName === 'FIGURE') { return !!el.querySelector('img, video') && mediaOnly(el); }
        if (el.tagName !== 'P') { return false; }
        if (layoutOf(el) === kind) { return mediaOnly(el); }
        return !el.className && !el.textContent.trim() && !el.querySelector('img, video');
    };
    var moveMedia = function (from, into, before) {
        if (/^(IMG|VIDEO|PICTURE|A)$/.test(from.tagName)) { into.insertBefore(from, before || null); return; }
        from.querySelectorAll('img, video').forEach(function (media) {
            var unit = media;
            if (unit.parentElement && /^(A|PICTURE)$/.test(unit.parentElement.tagName)) { unit = unit.parentElement; }
            into.insertBefore(unit, before || null);
        });
    };
    document.querySelectorAll('.entry p.collage, .entry p.columns, .entry p.marquee').forEach(function (layout) {
        if (!layout.isConnected) { return; }
        var kind = layoutOf(layout);
        layout.querySelectorAll(':scope > figure').forEach(function (fig) { moveMedia(fig, layout, fig); fig.remove(); });
        var next = layout.nextElementSibling;
        while (joins(next, kind)) {
            var after = next.nextElementSibling;
            moveMedia(next, layout);
            if (next.parentNode && next.parentNode !== layout) { next.remove(); }
            next = after;
        }
    });

    /* ---------- Mobile navigation ---------- */
    var toggle = document.querySelector('.js-nav-toggle');
    if (toggle) {
        var setOpen = function (open) {
            document.body.classList.toggle('nav-open', open);
            toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
        };
        toggle.addEventListener('click', function () {
            setOpen(!document.body.classList.contains('nav-open'));
        });
        document.querySelectorAll('.site-nav a').forEach(function (link) {
            link.addEventListener('click', function () { setOpen(false); });
        });
        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape') { setOpen(false); }
        });
    }

    /* ---------- Fit the hero title to the container width ---------- */
    var fitEls = document.querySelectorAll('.js-fit-text');
    var exact = function () {
        return document.body.classList.contains('has-adobe-fonts') && window.matchMedia('(min-width: 1024px)').matches;
    };
    /* Width of a line of text in the title's font at 100px */
    var widthAt100 = function (title, text) {
        var probe = document.createElement('span');
        probe.setAttribute('aria-hidden', 'true');
        probe.style.cssText = 'position:absolute;visibility:hidden;white-space:pre;font-size:100px;left:-9999px;top:0;';
        probe.textContent = text;
        title.appendChild(probe);
        var w = probe.getBoundingClientRect().width;
        title.removeChild(probe);
        return w;
    };
    var fit = function () {
        var small = window.matchMedia('(max-width: 640px)').matches;
        fitEls.forEach(function (span) {
            var title = span.parentElement;
            var lines = title._scrambleLines;
            title.style.fontSize = '';
            /* Small screens: CSS wraps a still title onto two lines. A scrambling title stays on one line and shrinks to fit. */
            if (small && !lines) { return; }
            var box = title.parentElement;
            var style = getComputedStyle(box);
            var available = box.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
            if (lines) {
                /* Scrambling titles: the longest line fits the width, so the type size never jumps */
                var widest = 0;
                lines.forEach(function (line) { widest = Math.max(widest, widthAt100(title, line)); });
                if (!widest) { return; }
                var size = 92 * available / widest; /* headroom for the wider scramble characters */
                if (exact()) { size = Math.min(size, parseFloat(getComputedStyle(title).fontSize)); }
                title.style.fontSize = Math.floor(size * 100) / 100 + 'px';
                return;
            }
            /* With the Adobe fonts on a laptop/desktop, CSS uses the exact Figma size instead */
            if (small || exact()) { return; }
            title.style.fontSize = '100px';
            var width = span.getBoundingClientRect().width;
            if (width > 0) {
                title.style.fontSize = Math.floor((100 * available / width) * 100) / 100 + 'px';
            }
        });
    };

    /* ---------- Hero title scramble ---------- */
    /* Rebuilds the "Sydney Jordan" scramble video in live type: each title holds, then a wave of
       random grey characters sweeps left to right and settles into the next title. */
    var scramble = function (scrambleTitle, defaults) {
        var scrambleSpan = scrambleTitle.querySelector('.js-fit-text') || scrambleTitle;
        var nameText = scrambleSpan.textContent.trim();
        var words = (scrambleTitle.getAttribute('data-words') || '').split(/\r?\n/)
            .map(function (w) { return w.trim(); }).filter(Boolean);
        var upper = function (t) { return getComputedStyle(scrambleTitle).textTransform === 'uppercase' ? t.toUpperCase() : t; };
        var sequence = [nameText].concat(words).map(upper);
        scrambleTitle._scrambleLines = sequence;
        /* Optional colour for the name itself (the homepage hero shows SYDNEY JORDAN in yellow, the other words white) */
        var nameCls = defaults.nameClass || '';
        var paint = function (txt, isName) {
            var h = txt.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
            return isName && nameCls ? '<span class="' + nameCls + '">' + h + '</span>' : h;
        };
        if (nameCls) { scrambleSpan.innerHTML = paint(scrambleSpan.textContent, true); }
        if (words.length) {
            /* Screen readers and search engines get the plain title */
            scrambleTitle.setAttribute('aria-label', nameText);
            scrambleSpan.setAttribute('aria-hidden', 'true');
        }
        if (words.length && !reduceMotion) {
            var nameHold = (parseFloat(scrambleTitle.getAttribute('data-name-hold')) || defaults.nameHold) * 1000;
            var hold = (parseFloat(scrambleTitle.getAttribute('data-hold')) || defaults.hold) * 1000;
            var CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!?&@%/#';
            var randomChar = function () { return CHARS.charAt(Math.floor(Math.random() * CHARS.length)); };
            var esc = function (c) { return c === '&' ? '&amp;' : c === '<' ? '&lt;' : c === '>' ? '&gt;' : c; };
            var index = 0, phase = 'hold', phaseStart = 0, holdFor = defaults.firstHold, last = 0;
            var from = '', to = '', slots = [];
            var startScramble = function (now) {
                from = sequence[index];
                index = (index + 1) % sequence.length;
                to = sequence[index];
                slots = [];
                for (var i = 0; i < Math.max(from.length, to.length); i++) {
                    /* Timing measured from the video: a ~1s wave that resolves left to right */
                    slots.push({ start: i * 35, end: 300 + i * 45, ch: randomChar(), next: 0 });
                }
                phase = 'scramble';
                phaseStart = now;
            };
            var render = function (now) {
                var t = now - phaseStart, html = '', done = true;
                var fromName = from === sequence[0], toName = to === sequence[0];
                slots.forEach(function (s, i) {
                    if (t < s.start) { html += paint(from.charAt(i), fromName); done = false; }
                    else if (t < s.end) {
                        if (now >= s.next) { s.ch = randomChar(); s.next = now + 45 + Math.random() * 40; }
                        html += '<span class="hero__dud">' + esc(s.ch) + '</span>';
                        done = false;
                    } else { html += paint(to.charAt(i), toName); }
                });
                scrambleSpan.innerHTML = html;
                return done;
            };
            var visible = true;
            if ('IntersectionObserver' in window) {
                new IntersectionObserver(function (entries) { visible = entries[0].isIntersecting; })
                    .observe(scrambleTitle);
            }
            var tick = function (now) {
                /* After a hidden tab or a long pause, pick up where it left off */
                if (last && now - last > 400) { phaseStart += now - last; }
                last = now;
                if (!phaseStart) { phaseStart = now; }
                if (phase === 'hold') {
                    if (visible && now - phaseStart >= holdFor) { startScramble(now); }
                } else if (render(now)) {
                    scrambleSpan.innerHTML = paint(to, index === 0);
                    phase = 'hold';
                    phaseStart = now;
                    holdFor = index === 0 ? nameHold : hold;
                }
                requestAnimationFrame(tick);
            };
            requestAnimationFrame(tick);
        }
    };
    var heroScramble = document.querySelector('.hero__title.js-scramble');
    if (heroScramble) { scramble(heroScramble, { nameHold: 3.9, hold: 1.2, firstHold: 2200, nameClass: 'hero__name' }); }
    /* Projects page title: PROJECTS → WORKS → DESIGNS */
    document.querySelectorAll('.page-title.js-scramble').forEach(function (t) {
        scramble(t, { nameHold: 2.5, hold: 1.5, firstHold: 1800 });
    });
    if (fitEls.length) {
        fit();
        if (document.fonts && document.fonts.ready) { document.fonts.ready.then(fit); }
        var resizeTimer;
        window.addEventListener('resize', function () {
            clearTimeout(resizeTimer);
            resizeTimer = setTimeout(fit, 100);
        });
    }

    /* ---------- Layout fits (re-run when fonts load and on resize) ---------- */
    var root = document.documentElement;
    var header = document.querySelector('.site-header');
    var introText = document.querySelector('.intro__text');
    var introBold = document.querySelector('.intro__title-bold');

    /* A zero-height inline box sits on the text baseline: used to line up baselines */
    var marker = function (parent) {
        var m = document.createElement('span');
        m.setAttribute('aria-hidden', 'true');
        m.style.cssText = 'display:inline-block;width:0;height:0;vertical-align:baseline;';
        parent.appendChild(m);
        return m;
    };
    var boldMark = introBold ? marker(introBold) : null;
    var textMark = null;
    if (introText) {
        var lastBlock = introText.lastElementChild || introText;
        while (lastBlock.lastElementChild && !/^(BR|IMG)$/.test(lastBlock.lastElementChild.tagName)) {
            lastBlock = lastBlock.lastElementChild;
        }
        textMark = marker(lastBlock);
    }

    /* The tops of the letters in "DESIGN THAT" and in the paragraph's first line line up exactly.
       Measured from the real font in the browser (canvas ink height above each baseline). */
    var introLight = document.querySelector('.intro__title-light');
    var lightMark = introLight ? marker(introLight) : null;
    var firstBlock = introText ? (introText.querySelector('p') || introText) : null;
    var firstMark = null;
    if (firstBlock) {
        firstMark = document.createElement('span');
        firstMark.setAttribute('aria-hidden', 'true');
        firstMark.style.cssText = 'display:inline-block;width:0;height:0;vertical-align:baseline;';
        firstBlock.insertBefore(firstMark, firstBlock.firstChild);
    }
    var inkCanvas = document.createElement('canvas').getContext('2d');
    var inkAscent = function (el, text) {
        var c = getComputedStyle(el);
        inkCanvas.font = c.fontWeight + ' ' + c.fontSize + ' ' + c.fontFamily;
        if (c.textTransform === 'uppercase') { text = text.toUpperCase(); }
        return inkCanvas.measureText(text).actualBoundingBoxAscent || 0;
    };
    var alignIntroTop = function () {
        if (!introText || !lightMark || !firstMark) { return; }
        introText.style.position = 'relative';
        introText.style.top = '0px';
        var titleTop = lightMark.getBoundingClientRect().top - inkAscent(introLight, introLight.textContent.trim());
        var textTop = firstMark.getBoundingClientRect().top - inkAscent(firstBlock, firstBlock.textContent.trim().slice(0, 60));
        introText.style.top = (titleTop - textTop) + 'px';
    };

    /* The paragraph's last line ends on the baseline of the second heading line ("CONNECTS") */
    var fitIntro = function () {
        if (!introText || !boldMark || !textMark) { return; }
        introText.style.fontSize = '';
        introText.style.top = '';
        if (!window.matchMedia('(min-width: 901px)').matches) { return; } /* stacked layout on small screens */
        var target = boldMark.getBoundingClientRect().top;
        var full = parseFloat(getComputedStyle(introText).fontSize);
        var ends = function (size) {
            introText.style.fontSize = size + 'px';
            alignIntroTop();
            return textMark.getBoundingClientRect().top;
        };
        if (ends(full) <= target + 1) { introText.style.fontSize = ''; alignIntroTop(); return; }
        var lo = full * .55, hi = full;
        for (var i = 0; i < 14; i++) {
            var mid = (lo + hi) / 2;
            if (ends(mid) <= target + 1) { lo = mid; } else { hi = mid; }
        }
        introText.style.fontSize = (Math.floor(lo * 100) / 100) + 'px';
        alignIntroTop();
    };

    /* Dot grid: centred so both sides match; the 2nd dot in from each side is exposed as --dot-inset */
    var fitDots = function () {
        if (!document.body.classList.contains('has-dot-grid')) { return; }
        var tile = 3.0625 * parseFloat(getComputedStyle(root).fontSize);
        var width = root.clientWidth;
        var first = (width % tile) / 2;
        if (first < tile / 4) { first += tile / 2; }
        /* The dot sits in the middle of its tile */
        document.body.style.backgroundPosition = (first - tile / 2) + 'px 0';
        root.style.setProperty('--dot-inset', (first + tile) + 'px');
    };

    /* The fixed top bar's height, used so links to #sections land below it */
    var fitWork = function () {
        if (header) { root.style.setProperty('--header-h', header.offsetHeight + 'px'); }
    };

    var fitLayout = function () { fitDots(); fitIntro(); fitWork(); };
    fitLayout();
    if (document.fonts && document.fonts.ready) { document.fonts.ready.then(fitLayout); }
    window.addEventListener('load', fitLayout);
    var layoutTimer;
    window.addEventListener('resize', function () {
        clearTimeout(layoutTimer);
        layoutTimer = setTimeout(fitLayout, 100);
    });

    /* ---------- No widows (single-word last lines) anywhere on the site ---------- */
    /* Joins the last two words of each paragraph with a non-breaking space */
    document.querySelectorAll('.intro__text p, .about-hero__intro p, .project-hero__intro p, .entry p:not(.columns):not(.collage):not(.marquee):not(.is-center), ' +
        '.entry li, .resume-note, .caption, .cv-row__title, .cv-row__org, .page__header p, .listing__header p, main dd, .project-row__tags').forEach(function (p) {
        var walker = document.createTreeWalker(p, NodeFilter.SHOW_TEXT, null), node, last = null;
        while ((node = walker.nextNode())) { if (/\S/.test(node.nodeValue)) { last = node; } }
        if (!last) { return; }
        var text = last.nodeValue.replace(/\s+$/, '');
        var i = text.lastIndexOf(' ');
        if (i > 0) {
            last.nodeValue = text.slice(0, i) + ' ' + text.slice(i + 1) + last.nodeValue.slice(text.length);
        } else if (i === -1 && last.previousSibling === null && last.parentNode !== p) {
            /* The last word is alone inside a highlight: glue it to the text before the highlight */
            var prev = last.parentNode.previousSibling;
            if (prev && prev.nodeType === 3) { prev.nodeValue = prev.nodeValue.replace(/\s+$/, ' '); }
        }
    });

    /* ---------- Rotating image ring on project pages ---------- */
    /* Turns slowly clockwise. Drag an image around the ring to spin it at your own speed
       (or backwards); let go and it glides, then eases back to the slow turn. */
    document.querySelectorAll('.orbit').forEach(function (orbit) {
        var ring = orbit.querySelector('.orbit__ring');
        if (!ring) { return; }
        /* Phones and tablets show the images as one horizontal line that scrolls by on a loop
           (hidden on wider screens by CSS). Two identical halves make the loop seamless. */
        var ringImgs = [].slice.call(ring.querySelectorAll('.orbit__item'));
        if (ringImgs.length) {
            var strip = document.createElement('div'), track = document.createElement('div'), half = [];
            strip.className = 'orbit__strip';
            track.className = 'orbit__track';
            var reps = Math.max(1, Math.ceil(8 / ringImgs.length));   /* enough images to fill a tablet */
            for (var r = 0; r < reps; r++) {
                ringImgs.forEach(function (img) {
                    var chip = document.createElement('img');
                    chip.className = 'orbit__chip';
                    chip.src = img.getAttribute('src');
                    chip.alt = '';
                    chip.loading = 'lazy';
                    chip.draggable = false;
                    half.push(chip);
                });
            }
            half.forEach(function (chip) { track.appendChild(chip); });
            half.forEach(function (chip) { track.appendChild(chip.cloneNode(true)); });
            track.style.setProperty('--strip-dur', (half.length * 3.5) + 's');
            strip.appendChild(track);
            orbit.appendChild(strip);
        }
        var BASE = reduceMotion ? 0 : 6;          /* degrees per second: one turn a minute */
        var spin = 0, velocity = BASE, dragging = false, lastAngle = 0, lastTime = 0, prev = 0;
        var visible = true;
        var angleOf = function (e, el) {
            var r = (el || ring).getBoundingClientRect();
            return Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180 / Math.PI;
        };
        var diff = function (a, b) { var d = a - b; while (d > 180) { d -= 360; } while (d < -180) { d += 360; } return d; };
        var setSpin = function () { orbit.style.setProperty('--spin', spin.toFixed(2) + 'deg'); };
        orbit.querySelectorAll('.orbit__item').forEach(function (img) {
            var own = img.parentNode, sign = 1;
            img.setAttribute('draggable', 'false');
            img.addEventListener('pointerdown', function (e) {
                if (e.button !== 0) { return; }
                dragging = true;
                lastAngle = angleOf(e, own);
                lastTime = performance.now();
                velocity = 0;
                orbit.classList.add('is-dragging');
                try { img.setPointerCapture(e.pointerId); } catch (err) { /* older browsers */ }
                e.preventDefault();
            });
            img.addEventListener('pointermove', function (e) {
                if (!dragging) { return; }
                var now = performance.now(), angle = angleOf(e, own), d = sign * diff(angle, lastAngle);
                spin += d;
                var dt = Math.max(16, now - lastTime);
                /* Smoothed speed of the drag, in degrees per second */
                velocity = velocity * .6 + (d / dt * 1000) * .4;
                lastAngle = angle; lastTime = now;
                setSpin();
            });
            var release = function () {
                if (!dragging) { return; }
                dragging = false;
                orbit.classList.remove('is-dragging');
                if (performance.now() - lastTime > 120) { velocity = 0; } /* held still before letting go */
                velocity = Math.max(-720, Math.min(720, velocity));
            };
            img.addEventListener('pointerup', release);
            img.addEventListener('pointercancel', release);
            img.addEventListener('lostpointercapture', release);
        });
        if ('IntersectionObserver' in window) {
            new IntersectionObserver(function (entries) { visible = entries[0].isIntersecting; }).observe(orbit);
        }
        var frame = function (now) {
            var dt = prev ? Math.min(.05, (now - prev) / 1000) : 0;
            prev = now;
            if (!dragging && visible) {
                /* Glide, easing back toward the slow base speed */
                velocity += (BASE - velocity) * Math.min(1, dt * 1.2);
                spin += velocity * dt;
                setSpin();
            }
            requestAnimationFrame(frame);
        };
        requestAnimationFrame(frame);
    });

    /* ---------- Video player (YouTube, Vimeo or a direct file) ---------- */
    var embedFor = function (url) {
        var m = url.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{6,})/i);
        if (m) {
            return 'https://www.youtube-nocookie.com/embed/' + m[1] + '?autoplay=1&rel=0&playsinline=1';
        }
        /* Any Vimeo link: vimeo.com/123, vimeo.com/123/abc (unlisted), player.vimeo.com/video/123?h=abc,
           vimeo.com/manage/videos/123, vimeo.com/channels/x/123, or the whole embed code */
        if (/vimeo\.com/i.test(url)) {
            m = url.match(/vimeo\.com\/(?:[\w-]+\/)*?(?:video\/|videos\/)?(\d{5,})(?:\/([0-9a-f]{6,}))?/i);
            if (m) {
                var h = m[2] || (url.match(/[?&](?:amp;)?h=([0-9a-f]+)/i) || [])[1];
                return 'https://player.vimeo.com/video/' + m[1] + '?autoplay=1' + (h ? '&h=' + h : '');
            }
        }
        return null;
    };

    document.querySelectorAll('.js-showcase').forEach(function (box) {
        var btn = box.querySelector('.js-showcase-play');
        var media = box.querySelector('.js-showcase-media');
        var url = box.getAttribute('data-video');
        if (!btn || !media || !url) { return; }

        btn.addEventListener('click', function () {
            var embed = embedFor(url);
            var el;
            if (embed) {
                el = document.createElement('iframe');
                el.src = embed;
                el.title = btn.getAttribute('aria-label') || 'Video';
                el.allow = 'autoplay; fullscreen; picture-in-picture; encrypted-media';
                el.allowFullscreen = true;
            } else {
                el = document.createElement('video');
                el.src = url;
                el.controls = true;
                el.autoplay = true;
                el.playsInline = true;
            }
            if (!media.hasAttribute('data-original')) { media.setAttribute('data-original', media.innerHTML); }
            media.innerHTML = '';
            media.appendChild(el);
            box.classList.add('is-playing');
            if (el.tagName === 'VIDEO') {
                var p = el.play();
                if (p && p.catch) { p.catch(function () {}); }
            }
            el.focus();
        });
    });

    /* ---------- Homepage "Featured work" stage ----------
       Clicking a project button shows its preview on the big screen above. Clicking the same button
       again, or the screen, opens the project page. */
    var stopShowcase = function (box) {
        var media = box.querySelector('.js-showcase-media');
        if (box.classList.contains('is-playing') && media && media.hasAttribute('data-original')) {
            media.innerHTML = media.getAttribute('data-original');
            box.classList.remove('is-playing');
        }
    };
    document.querySelectorAll('.js-stage').forEach(function (stage) {
        var items = stage.querySelectorAll('.js-stage-item');
        var cards = stage.querySelectorAll('.js-stage-card');
        var visible = !('IntersectionObserver' in window);
        var current = null;

        var playPreview = function (item, on) {
            var video = item.querySelector('.js-stage-video');
            if (!video) { return; }
            if (!on || reduceMotion || !visible) { video.pause(); return; }
            if (!video.src) {
                video.src = video.getAttribute('data-src');
                video.addEventListener('playing', function () { video.classList.add('is-ready'); }, { once: true });
            }
            var p = video.play();
            if (p && p.catch) { p.catch(function () {}); }
        };

        var show = function (index) {
            current = String(index);
            items.forEach(function (item) {
                var on = item.getAttribute('data-index') === current;
                item.classList.toggle('is-active', on);
                if (item.tagName === 'A') {
                    if (on) { item.removeAttribute('tabindex'); item.removeAttribute('aria-hidden'); }
                    else { item.setAttribute('tabindex', '-1'); item.setAttribute('aria-hidden', 'true'); }
                } else if (!on) {
                    stopShowcase(item);
                }
                playPreview(item, on);
            });
            cards.forEach(function (card) {
                var on = card.getAttribute('data-index') === current;
                card.classList.toggle('is-active', on);
                if (on) { card.setAttribute('aria-current', 'true'); } else { card.removeAttribute('aria-current'); }
            });
        };

        cards.forEach(function (card) {
            card.addEventListener('click', function (e) {
                // Second click on the selected project (or opening in a new tab): follow the link
                if (card.classList.contains('is-active') || e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) { return; }
                e.preventDefault();
                show(card.getAttribute('data-index'));
            });
        });

        var first = stage.querySelector('.js-stage-item.is-active');
        show(first ? first.getAttribute('data-index') : (items[0] ? items[0].getAttribute('data-index') : ''));

        // Only play previews while the screen is on-screen
        if ('IntersectionObserver' in window) {
            new IntersectionObserver(function (entries) {
                visible = entries[0].isIntersecting;
                items.forEach(function (item) { playPreview(item, item.getAttribute('data-index') === current); });
            }).observe(stage.querySelector('.stage__screen'));
        }
    });

    /* ---------- Card hover previews (.mp4 loops) ---------- */
    /* "Play by themselves": every preview loops silently while its card is on screen */
    var loadPreview = function (video) {
        if (!video.src) {
            video.src = video.getAttribute('data-src');
            video.addEventListener('playing', function () { video.classList.add('is-ready'); }, { once: true });
        }
        var p = video.play();
        if (p && p.catch) { p.catch(function () {}); }
    };
    var autoPreviews = document.body.classList.contains('previews-always') && !reduceMotion && 'IntersectionObserver' in window;
    if (autoPreviews) {
        var seen = new IntersectionObserver(function (entries) {
            entries.forEach(function (e) {
                var video = e.target.querySelector('.js-card-preview');
                if (!video) { return; }
                if (e.isIntersecting) { video.preload = 'auto'; loadPreview(video); } else { video.pause(); }
            });
        }, { threshold: .35 });
        document.querySelectorAll('.js-card').forEach(function (card) {
            var video = card.querySelector('.js-card-preview');
            if (video) { video.muted = true; seen.observe(card); }
        });
    }
    if (!autoPreviews && !reduceMotion && window.matchMedia('(hover: hover)').matches) {
        document.querySelectorAll('.js-card').forEach(function (card) {
            var video = card.querySelector('.js-card-preview');
            if (!video) { return; }
            card.addEventListener('mouseenter', function () {
                if (!video.src) {
                    video.src = video.getAttribute('data-src');
                    video.addEventListener('playing', function () { video.classList.add('is-ready'); }, { once: true });
                }
                var p = video.play();
                if (p && p.catch) { p.catch(function () {}); }
            });
            card.addEventListener('mouseleave', function () { video.pause(); });
        });
    }

    /* ---------- Copy to clipboard ---------- */
    document.querySelectorAll('.js-copy').forEach(function (btn) {
        var original = btn.textContent;
        btn.addEventListener('click', function () {
            var text = btn.getAttribute('data-copy');
            var done = function () {
                btn.textContent = btn.getAttribute('data-copied') || 'Copied!';
                btn.classList.add('is-done');
                setTimeout(function () {
                    btn.textContent = original;
                    btn.classList.remove('is-done');
                }, 1800);
            };
            if (navigator.clipboard && window.isSecureContext) {
                navigator.clipboard.writeText(text).then(done, function () { fallbackCopy(text); done(); });
            } else {
                fallbackCopy(text);
                done();
            }
        });
    });
    function fallbackCopy(text) {
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand('copy'); } catch (e) { /* ignore */ }
        document.body.removeChild(ta);
    }

    /* ---------- Show URLs without "https://" ---------- */
    document.querySelectorAll('.js-pretty-url').forEach(function (a) {
        a.textContent = a.textContent.trim().replace(/^https?:\/\//i, '').replace(/\/$/, '');
    });

    /* ---------- Automatic footer year ---------- */
    document.querySelectorAll('.js-year').forEach(function (el) {
        el.textContent = new Date().getFullYear();
    });

    /* ---------- Scrolling rows (marquee): repeat the content so it loops seamlessly ----------
       The images load straight away (lazy loading would leave the copies off-screen blank), and the
       copies are counted only once the real images have loaded, so the row never runs out and leaves a gap. */
    document.querySelectorAll('.entry .marquee').forEach(function (row) {
        if (row.querySelector('.marquee__track')) { return; }
        var group = document.createElement('span');
        group.className = 'marquee__group';
        while (row.firstChild) { group.appendChild(row.firstChild); }
        group.querySelectorAll('br').forEach(function (br) { br.remove(); });
        group.querySelectorAll('img').forEach(function (img) {
            img.loading = 'eager';
            img.decoding = 'sync';
            /* The real picture decides the shape, not the width/height typed into the post */
            img.removeAttribute('width'); img.removeAttribute('height');
        });
        var track = document.createElement('span');
        track.className = 'marquee__track';
        track.appendChild(group);
        row.appendChild(track);
        var lastWidth = 0;
        var fill = function () {
            var w = group.offsetWidth;
            if (!w) { return; }
            if (Math.abs(w - lastWidth) < 2 && track.children.length > 1 && lastWidth) { return; }
            lastWidth = w;
            while (track.children.length > 1) { track.removeChild(track.lastChild); }
            /* Repeat until one half of the track is wider than the screen, then duplicate that half */
            var copies = 1;
            while (w * copies < window.innerWidth * 1.2 && copies < 40) {
                track.appendChild(group.cloneNode(true));
                copies++;
            }
            Array.prototype.slice.call(track.children).forEach(function (g) {
                var clone = g.cloneNode(true);
                clone.setAttribute('aria-hidden', 'true');
                track.appendChild(clone);
            });
            var speed = Math.max(12, Math.round(track.scrollWidth / 2 / 60));
            track.style.setProperty('--marquee-speed', speed + 's');
        };
        fill();
        group.querySelectorAll('img').forEach(function (img) {
            if (!img.complete) { img.addEventListener('load', function () { lastWidth = 0; fill(); }); }
        });
        var marqueeTimer;
        window.addEventListener('resize', function () {
            clearTimeout(marqueeTimer);
            marqueeTimer = setTimeout(function () { lastWidth = 0; fill(); }, 200);
        });
    });

    /* ---------- MP4s in a post → silent looping videos ----------
       Two ways work in the post editor:
       1. Put the .mp4 straight in an image's address (Source code view: <img src="…/clip.mp4">).
       2. Link an image to the .mp4: the image becomes the poster shown while the video loads.
       Paths copied from the computer (…/input/media/files/clip.mp4) are pointed at the site's own copy. */
    var VIDEO_FILE = /\.(mp4|webm|mov|m4v)(\?|#|$)/i;
    var siteRoot = (function () {
        var css = document.querySelector('link[href*="assets/css/style.css"]');
        return css ? css.href.replace(/assets\/css\/style\.css.*$/, '').replace(/\/$/, '') : '';
    })();
    var videoSrc = function (raw, resolved) {
        var local = raw.match(/\/input(\/media\/.+)$/i);
        if (local && !/^https?:/i.test(raw)) { return siteRoot + local[1].replace(/ /g, '%20'); }
        return resolved;
    };
    /* Looping clips only download once they're about a screen away, and pause while off screen */
    var nearby = 'IntersectionObserver' in window ? new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
            var v = e.target;
            if (e.isIntersecting) {
                if (v.dataset.src) { v.src = v.dataset.src; v.removeAttribute('data-src'); }
                v.preload = 'auto';
                if (!reduceMotion) { var pr = v.play(); if (pr && pr.catch) { pr.catch(function () {}); } }
            } else if (!v.paused) { v.pause(); }
        });
    }, { rootMargin: '100% 0px' }) : null;
    var makeLoop = function (src, from, poster) {
        var v = document.createElement('video');
        if (nearby) { v.dataset.src = src; } else { v.src = src; }
        if (poster) { v.poster = poster; }
        v.muted = true; v.loop = true; v.playsInline = true;
        v.setAttribute('muted', ''); v.setAttribute('playsinline', '');
        v.autoplay = !reduceMotion && !nearby;
        if (reduceMotion) { v.controls = true; }
        v.preload = nearby ? 'none' : 'metadata';
        v.className = from.className;
        if (from.alt) { v.setAttribute('aria-label', from.alt); }
        if (from.getAttribute('width')) { v.setAttribute('width', from.getAttribute('width')); }
        if (from.getAttribute('height')) { v.setAttribute('height', from.getAttribute('height')); }
        return v;
    };
    var startLoop = function (v) { if (nearby) { nearby.observe(v); return; } if (!reduceMotion) { var pr = v.play(); if (pr && pr.catch) { pr.catch(function () {}); } } };
    /* 1. An image whose address is a video file */
    document.querySelectorAll('.entry img').forEach(function (img) {
        var raw = img.getAttribute('src') || img.getAttribute('data-src') || '';
        if (!VIDEO_FILE.test(raw)) { return; }
        var v = makeLoop(videoSrc(raw, img.src), img, '');
        img.removeAttribute('srcset');
        img.parentNode.replaceChild(v, img);
        startLoop(v);
    });
    /* 2. An image linked to a video file */
    document.querySelectorAll('.entry a[href]').forEach(function (a) {
        var img = a.querySelector('img');
        var raw = a.getAttribute('href');
        if (!img || !VIDEO_FILE.test(raw)) { return; }
        var v = makeLoop(videoSrc(raw, a.href), img, img.currentSrc || img.src);
        a.parentNode.replaceChild(v, a);
        startLoop(v);
    });

    /* 3. Clips the theme already turned into videos when the page was built */
    document.querySelectorAll('.entry video[data-loop]').forEach(function (v) {
        v.muted = true;
        if (reduceMotion) { v.controls = true; return; }
        startLoop(v);
    });

    /* ---------- Looping videos (e.g. the flash warning) start even where autoplay is strict ---------- */
    document.querySelectorAll('.project-warning video').forEach(function (v) {
        v.muted = true;
        if (reduceMotion) { v.removeAttribute('autoplay'); v.pause(); v.controls = true; return; }
        var pr = v.play(); if (pr && pr.catch) { pr.catch(function () {}); }
    });

    /* ---------- Titles that animate in when scrolled to (timings measured from Sydney's reference videos) ----------
       About: "Work experience" / "Sponsored projects": each word slides in from the right out of a blur,
       the second word following ~0.3s later and settling slowly.
       Homepage: "connects" rises into place, fading and sharpening, without crossing anything below it.
       Homepage: "Contact me" fades in from a blur over 2 seconds. */
    var revealTitles = document.querySelectorAll('.cv .section-title, .contact:not(.contact--page) .contact__title, .intro__title-bold');
    if (revealTitles.length && !reduceMotion && 'IntersectionObserver' in window) {
        var revealSeen = new IntersectionObserver(function (entries) {
            entries.forEach(function (e) {
                if (!e.isIntersecting) { return; }
                e.target.classList.add('is-revealed');
                revealSeen.unobserve(e.target);
            });
        }, { threshold: 0.6 });
        var escHtml = function (t) { return t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); };
        revealTitles.forEach(function (title) {
            var text = title.textContent.trim();
            if (!text) { return; }
            if (title.classList.contains('contact__title')) {
                title.classList.add('js-fade');
            } else if (title.classList.contains('intro__title-bold')) {
                /* Only the words move; the invisible marker the intro uses for alignment stays put */
                var rise = document.createElement('span');
                rise.className = 'rise__in';
                Array.prototype.slice.call(title.childNodes).forEach(function (node) {
                    if (node.nodeType === 3) { rise.appendChild(node); }
                });
                title.insertBefore(rise, title.firstChild);
                title.classList.add('js-rise');
            } else {
                title.setAttribute('aria-label', text);
                title.innerHTML = text.split(/\s+/).map(function (word, i) {
                    return '<span class="reveal__word" aria-hidden="true" style="--i:' + i + '">' + escHtml(word) + '</span>';
                }).join(' ');
                title.classList.add('js-words');
            }
            revealSeen.observe(title);
        });
    }

    /* ---------- Return to top ---------- */
    document.querySelectorAll('.js-back-to-top').forEach(function (a) {
        a.addEventListener('click', function (e) {
            e.preventDefault();
            window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
            var target = document.getElementById('top');
            if (target) {
                target.setAttribute('tabindex', '-1');
                target.focus({ preventScroll: true });
            }
        });
    });
})();
