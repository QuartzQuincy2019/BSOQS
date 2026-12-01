// special-skins.js
// Date-gated special themes. Spring Festival data is generated from tyme.js
// by tools/build-spring-festival.js, so ordinary pages do not need to load
// the full calendar library.
(function (global) {
    'use strict';

    var SPRING_DATA = (global.BS_SPECIAL_SKIN_DATA || {}).springFestival || {};
    var DISMISS_PREFIX = 'bs.special-skin.dismissed.';
    var active = null;
    var dateFormatter = null;

    function dateKeyFor(date) {
        if (!dateFormatter) {
            dateFormatter = new Intl.DateTimeFormat('en-CA', {
                timeZone: 'Asia/Shanghai',
                year: 'numeric',
                month: '2-digit',
                day: '2-digit',
            });
        }
        var parts = dateFormatter.formatToParts(date);
        var values = {};
        parts.forEach(function (part) {
            values[part.type] = part.value;
        });
        return values.year + '-' + values.month + '-' + values.day;
    }

    function queryDateKey() {
        try {
            var params = new URLSearchParams(global.location.search);
            var forced = params.get('skin-date');
            if (forced && /^\d{4}-\d{2}-\d{2}$/.test(forced)) return forced;
        } catch (error) {
            /* URLSearchParams may be unavailable in very old browsers. */
        }
        return dateKeyFor(new Date());
    }

    function ordinal(value) {
        var mod100 = value % 100;
        if (mod100 >= 11 && mod100 <= 13) return value + 'TH';
        if (value % 10 === 1) return value + 'ST';
        if (value % 10 === 2) return value + 'ND';
        if (value % 10 === 3) return value + 'RD';
        return value + 'TH';
    }

    function springSkin(dateKey) {
        var year = Number(dateKey.slice(0, 4));
        var entry = SPRING_DATA[year];
        if (!entry) return null;
        if (dateKey < entry.eve || dateKey > entry.end) return null;
        return {
            id: 'spring-festival',
            theme: 'spring-festival',
            kind: 'spring',
            seasonKey: String(year),
            year: year,
            ganzhi: entry.ganzhi,
            phase: dateKey <= entry.start ? 'eve' : 'day',
            badgeKicker: '岁朝 · ' + entry.ganzhi + '年',
            badgeSub: 'Spring Festival Edition',
            dismissKey: DISMISS_PREFIX + 'spring-festival',
        };
    }

    function quartzTheme() {
        try {
            if (
                global.matchMedia &&
                global.matchMedia('(prefers-color-scheme: light)').matches
            ) {
                return 'quartz-anniversary-light';
            }
        } catch (error) {
            /* matchMedia can be unavailable in old browsers. */
        }
        return 'quartz-anniversary';
    }

    function quartzSkin(dateKey) {
        var year = Number(dateKey.slice(0, 4));
        if (dateKey.slice(5) !== '12-01' || year < 2019) return null;
        var anniversary = year - 2019;
        return {
            id: 'quartz-anniversary',
            theme: quartzTheme(),
            kind: 'quartz',
            seasonKey: String(year),
            year: year,
            phase: 'day',
            badgeKicker:
                'QUARTZ STUDIO · ' +
                (anniversary > 0 ? ordinal(anniversary) + ' ANNIVERSARY' : 'FOUNDING DAY'),
            badgeSub: 'DEC 01 2019 — DEC 01 ' + year,
            dismissKey: DISMISS_PREFIX + 'quartz-anniversary',
        };
    }

    function findSkin(dateKey) {
        return springSkin(dateKey) || quartzSkin(dateKey);
    }

    function isDismissed(skin) {
        try {
            return (
                global.localStorage.getItem(skin.dismissKey) === skin.seasonKey
            );
        } catch (error) {
            return false;
        }
    }

    function themeBase() {
        var controller = document.getElementById('ThemeController');
        if (!controller) return null;
        var href = controller.getAttribute('href') || '';
        return href.replace(/[^/]+\.css(?:\?.*)?$/, '');
    }

    function setTheme(theme) {
        var base = themeBase();
        var controller = document.getElementById('ThemeController');
        if (!base || !controller) return;
        controller.setAttribute('href', base + theme + '.css');
    }

    function applySkin(skin) {
        if (!skin || !document.getElementById('ThemeController')) return false;
        active = skin;
        global.BS_SPECIAL_SKIN_ACTIVE = true;
        document.documentElement.setAttribute('data-skin', skin.id);
        document.documentElement.setAttribute('data-skin-phase', skin.phase);
        setTheme(skin.theme);
        return true;
    }

    function removeBadge() {
        var badge = document.getElementById('SpecialSkinBadge');
        if (badge) badge.remove();
    }

    function removeParticles() {
        var particles = document.getElementById('SpecialSkinParticles');
        if (particles) particles.remove();
    }

    function prefersReducedMotion() {
        try {
            return (
                global.matchMedia &&
                global.matchMedia('(prefers-reduced-motion: reduce)').matches
            );
        } catch (error) {
            return false;
        }
    }

    function showParticles() {
        removeParticles();
        if (!active || !document.body || prefersReducedMotion()) return;

        var count = active.kind === 'spring' ? 10 : 26;
        var layer = document.createElement('div');
        layer.id = 'SpecialSkinParticles';
        layer.setAttribute('aria-hidden', 'true');
        layer.dataset.kind = active.kind;

        for (var i = 0; i < count; i += 1) {
            var particle = document.createElement('i');
            var isSpring = active.kind === 'spring';
            var duration = isSpring
                ? 18 + Math.random() * 10
                : 8 + Math.random() * 7;
            var size = isSpring
                ? 18 + Math.random() * 10
                : 5 + Math.random() * 6;

            particle.style.setProperty('--x', (Math.random() * 100).toFixed(2) + 'vw');
            particle.style.setProperty(
                '--drift',
                (Math.random() * 140 - 70).toFixed(1) + 'px',
            );
            particle.style.setProperty(
                '--duration',
                duration.toFixed(2) + 's',
            );
            particle.style.setProperty(
                '--delay',
                (-Math.random() * duration).toFixed(2) + 's',
            );
            particle.style.setProperty('--size', size.toFixed(1) + 'px');
            layer.appendChild(particle);
        }

        document.body.appendChild(layer);
    }

    function showBadge() {
        if (!active || document.getElementById('SpecialSkinBadge')) return;
        var badge = document.createElement('aside');
        badge.id = 'SpecialSkinBadge';
        badge.setAttribute('role', 'status');
        badge.innerHTML =
            '<span class="special-skin-kicker">' +
            active.badgeKicker +
            '</span>' +
            '<span class="special-skin-sub">' +
            active.badgeSub +
            '</span>' +
            '<button type="button">返回普通主题</button>';
        badge
            .querySelector('button')
            .addEventListener('click', function () {
                global.SpecialSkins.dismiss();
            });
        document.body.insertBefore(badge, document.body.firstChild);
        showParticles();
    }

    function dismiss() {
        if (active && !active.preview) {
            try {
                global.localStorage.setItem(
                    active.dismissKey,
                    active.seasonKey,
                );
            } catch (error) {
                /* Storage can be unavailable on file://. */
            }
        }
        active = null;
        global.BS_SPECIAL_SKIN_ACTIVE = false;
        document.documentElement.removeAttribute('data-skin');
        document.documentElement.removeAttribute('data-skin-phase');
        removeBadge();
        removeParticles();
        setTheme(
            global.matchMedia &&
                global.matchMedia('(prefers-color-scheme: dark)').matches
                ? 'dark'
                : 'bright',
        );
    }

    function preview(skin) {
        if (!skin) return false;
        removeBadge();
        if (!applySkin(skin)) return false;
        if (document.body) {
            showBadge();
        } else {
            document.addEventListener('DOMContentLoaded', showBadge);
        }
        return true;
    }

    function previewSpring(dateKey) {
        var skin = springSkin(dateKey || '2026-02-18');
        if (!skin) return false;
        skin.preview = true;
        return preview(skin);
    }

    function previewQuartz(dateKey) {
        var skin = quartzSkin(dateKey || '2026-12-01');
        if (!skin) return false;
        skin.preview = true;
        return preview(skin);
    }

    function boot() {
        var skin = findSkin(queryDateKey());
        if (!skin || isDismissed(skin) || !applySkin(skin)) {
            global.BS_SPECIAL_SKIN_ACTIVE = false;
            return;
        }
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', showBadge);
        } else {
            showBadge();
        }
    }

    global.SpecialSkins = {
        boot: boot,
        dismiss: dismiss,
        getActive: function () {
            return active;
        },
        dateKeyFor: dateKeyFor,
        findSkin: findSkin,
        findSpringFestival: springSkin,
        findQuartzSkin: quartzSkin,
        preview: preview,
        previewSpring: previewSpring,
        previewQuartz: previewQuartz,
    };

    try {
        var quartzScheme = global.matchMedia('(prefers-color-scheme: light)');
        if (quartzScheme && quartzScheme.addEventListener) {
            quartzScheme.addEventListener('change', function () {
                if (!active || active.id !== 'quartz-anniversary') return;
                active.theme = quartzTheme();
                setTheme(active.theme);
            });
        }
    } catch (error) {
        /* Optional live switching; boot still chooses the right variant. */
    }

    boot();
})(window);
