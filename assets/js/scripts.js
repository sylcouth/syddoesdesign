/* Grunge Folio: theme scripts (no dependencies) */
(function () {
    'use strict';

    var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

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
    var fit = function () {
        var small = window.matchMedia('(max-width: 640px)').matches;
        fitEls.forEach(function (span) {
            var title = span.parentElement;
            if (small) { title.style.fontSize = ''; return; } /* CSS wraps it onto two lines */
            /* With the Adobe fonts on a laptop/desktop, CSS uses the exact Figma size instead */
            if (exact()) { title.style.fontSize = ''; return; }
            var box = title.parentElement;
            var style = getComputedStyle(box);
            var available = box.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
            title.style.fontSize = '100px';
            var width = span.getBoundingClientRect().width;
            if (width > 0) {
                title.style.fontSize = Math.floor((100 * available / width) * 100) / 100 + 'px';
            }
        });
    };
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
    var work = document.querySelector('.work');
    var workScreen = work && work.querySelector('.stage__screen');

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

    /* The paragraph's last line ends on the baseline of the second heading line ("CONNECTS") */
    var fitIntro = function () {
        if (!introText || !boldMark || !textMark) { return; }
        introText.style.fontSize = '';
        if (!window.matchMedia('(min-width: 901px)').matches) { return; } /* stacked layout on small screens */
        var target = boldMark.getBoundingClientRect().top;
        var full = parseFloat(getComputedStyle(introText).fontSize);
        var ends = function (size) {
            introText.style.fontSize = size + 'px';
            return textMark.getBoundingClientRect().top;
        };
        if (ends(full) <= target + 1) { introText.style.fontSize = ''; return; }
        var lo = full * .55, hi = full;
        for (var i = 0; i < 14; i++) {
            var mid = (lo + hi) / 2;
            if (ends(mid) <= target + 1) { lo = mid; } else { hi = mid; }
        }
        introText.style.fontSize = (Math.floor(lo * 100) / 100) + 'px';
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

    /* Featured work: title, preview screen and the 4 buttons fit on one screen below the top bar */
    var fitWork = function () {
        if (header) { root.style.setProperty('--header-h', header.offsetHeight + 'px'); }
        if (!work || !workScreen) { return; }
        workScreen.style.height = '';
        if (!window.matchMedia('(min-width: 901px)').matches) { return; }
        var natural = workScreen.offsetHeight;
        var stageTop = work.querySelector('.section-title') || workScreen;
        var cards = work.querySelector('.cards--home');
        var bottomEl = cards && cards.offsetHeight ? cards : workScreen;
        var used = bottomEl.getBoundingClientRect().bottom - stageTop.getBoundingClientRect().top;
        var available = window.innerHeight - (header ? header.offsetHeight : 0) - 24;
        var height = natural - Math.max(0, used - available);
        workScreen.style.height = Math.max(natural * .45, Math.min(natural, height)) + 'px';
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

    /* ---------- Video player (YouTube, Vimeo or a direct file) ---------- */
    var embedFor = function (url) {
        var m = url.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{6,})/i);
        if (m) {
            return 'https://www.youtube-nocookie.com/embed/' + m[1] + '?autoplay=1&rel=0&playsinline=1';
        }
        m = url.match(/vimeo\.com\/(?:video\/)?(\d+)(?:\/(\w+))?/i);
        if (m) {
            return 'https://player.vimeo.com/video/' + m[1] + '?autoplay=1' + (m[2] ? '&h=' + m[2] : '');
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
    if (!reduceMotion && window.matchMedia('(hover: hover)').matches) {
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

    /* ---------- Scrolling rows (marquee): repeat the content so it loops seamlessly ---------- */
    document.querySelectorAll('.entry .marquee').forEach(function (row) {
        if (row.querySelector('.marquee__track')) { return; }
        var group = document.createElement('span');
        group.className = 'marquee__group';
        while (row.firstChild) { group.appendChild(row.firstChild); }
        group.querySelectorAll('br').forEach(function (br) { br.remove(); });
        var track = document.createElement('span');
        track.className = 'marquee__track';
        track.appendChild(group);
        row.appendChild(track);
        // Repeat until one half of the track is wider than the screen
        var copies = 1;
        while (group.offsetWidth * copies < window.innerWidth * 1.2 && copies < 12) {
            track.appendChild(group.cloneNode(true));
            copies++;
        }
        // Duplicate the whole set once, then slide by half for a seamless loop
        Array.prototype.slice.call(track.children).forEach(function (g) {
            var clone = g.cloneNode(true);
            clone.setAttribute('aria-hidden', 'true');
            track.appendChild(clone);
        });
        var speed = Math.max(12, Math.round(track.scrollWidth / 2 / 60));
        track.style.setProperty('--marquee-speed', speed + 's');
    });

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
