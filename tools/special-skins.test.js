'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

function load(search, storage, prefersLight) {
    const link = {
        href: '../css/themes/bright.css',
        getAttribute() {
            return this.href;
        },
        setAttribute(key, value) {
            if (key === 'href') this.href = value;
        },
    };
    const attrs = {};
    const document = {
        readyState: 'loading',
        getElementById(id) {
            return id === 'ThemeController' ? link : null;
        },
        documentElement: {
            setAttribute(key, value) {
                attrs[key] = value;
            },
            removeAttribute(key) {
                delete attrs[key];
            },
        },
        addEventListener() {},
    };
    const localStorage =
        storage ||
        {
            values: {},
            getItem(key) {
                return this.values[key] || null;
            },
            setItem(key, value) {
                this.values[key] = value;
            },
        };
    const window = {
        location: { search: search || '' },
        localStorage,
        matchMedia() {
            return { matches: !!prefersLight };
        },
        document,
    };
    window.window = window;
    const sandbox = { window, document, Intl, URLSearchParams };
    vm.createContext(sandbox);
    vm.runInContext(
        fs.readFileSync(
            path.join(__dirname, '../js/special-skins-data.js'),
            'utf8',
        ),
        sandbox,
    );
    vm.runInContext(
        fs.readFileSync(
            path.join(__dirname, '../js/special-skins.js'),
            'utf8',
        ),
        sandbox,
    );
    return { window, link, attrs, localStorage };
}

const eve = load('?skin-date=2026-02-16');
assert.strictEqual(eve.window.BS_SPECIAL_SKIN_ACTIVE, true);
assert.strictEqual(eve.attrs['data-skin'], 'spring-festival');
assert.strictEqual(eve.attrs['data-skin-phase'], 'eve');
assert.strictEqual(eve.link.href, '../css/themes/spring-festival.css');
assert.strictEqual(eve.window.SpecialSkins.getActive().ganzhi, '丙午');

const day = load('?skin-date=2026-02-18');
assert.strictEqual(day.attrs['data-skin-phase'], 'day');

const last = load('?skin-date=2026-03-03');
assert.strictEqual(last.attrs['data-skin-phase'], 'day');

const after = load('?skin-date=2026-03-04');
assert.strictEqual(after.window.BS_SPECIAL_SKIN_ACTIVE, false);
assert.strictEqual(after.link.href, '../css/themes/bright.css');

assert.strictEqual(
    load('?skin-date=2026-02-15').window.SpecialSkins.findSpringFestival(
        '2026-02-15',
    ),
    null,
);

const quartz = load('?skin-date=2026-12-01');
assert.strictEqual(quartz.window.BS_SPECIAL_SKIN_ACTIVE, true);
assert.strictEqual(quartz.attrs['data-skin'], 'quartz-anniversary');
assert.strictEqual(quartz.attrs['data-skin-phase'], 'day');
assert.strictEqual(
    quartz.link.href,
    '../css/themes/quartz-anniversary.css',
);
assert.strictEqual(
    quartz.window.SpecialSkins.getActive().badgeKicker,
    'QUARTZ STUDIO · 7TH ANNIVERSARY',
);
const quartzLight = load('?skin-date=2026-12-01', undefined, true);
assert.strictEqual(
    quartzLight.link.href,
    '../css/themes/quartz-anniversary-light.css',
);
assert.strictEqual(
    quartzLight.window.SpecialSkins.getActive().theme,
    'quartz-anniversary-light',
);
assert.strictEqual(
    load('?skin-date=2026-11-30').window.BS_SPECIAL_SKIN_ACTIVE,
    false,
);
assert.strictEqual(
    load('?skin-date=2018-12-01').window.BS_SPECIAL_SKIN_ACTIVE,
    false,
);
assert.strictEqual(
    load('?skin-date=2027-12-01').window.SpecialSkins.getActive().badgeKicker,
    'QUARTZ STUDIO · 8TH ANNIVERSARY',
);

assert.strictEqual(
    load('?skin-date=2026-02-16').window.SpecialSkins.dateKeyFor(
        new Date('2026-02-16T16:30:00Z'),
    ),
    '2026-02-17',
);

const dismissed = load('?skin-date=2026-02-17');
dismissed.window.SpecialSkins.dismiss();
assert.strictEqual(dismissed.window.BS_SPECIAL_SKIN_ACTIVE, false);
assert.strictEqual(dismissed.attrs['data-skin'], undefined);
assert.strictEqual(dismissed.link.href, '../css/themes/bright.css');
assert.strictEqual(
    dismissed.localStorage.getItem(
        'bs.special-skin.dismissed.spring-festival',
    ),
    '2026',
);

const dismissedReload = load(
    '?skin-date=2026-02-17',
    dismissed.localStorage,
);
assert.strictEqual(dismissedReload.window.BS_SPECIAL_SKIN_ACTIVE, false);
assert.strictEqual(dismissedReload.link.href, '../css/themes/bright.css');

const quartzDismiss = load('?skin-date=2026-12-01');
quartzDismiss.window.SpecialSkins.dismiss();
assert.strictEqual(
    quartzDismiss.localStorage.getItem(
        'bs.special-skin.dismissed.quartz-anniversary',
    ),
    '2026',
);
assert.strictEqual(
    quartzDismiss.link.href,
    '../css/themes/bright.css',
);

const preview = load('?skin-date=2026-12-01');
assert.strictEqual(
    preview.window.SpecialSkins.previewSpring('2026-02-18'),
    true,
);
assert.strictEqual(preview.attrs['data-skin'], 'spring-festival');
assert.strictEqual(preview.attrs['data-skin-phase'], 'day');
assert.strictEqual(preview.link.href, '../css/themes/spring-festival.css');
preview.window.SpecialSkins.dismiss();
assert.strictEqual(
    preview.localStorage.getItem(
        'bs.special-skin.dismissed.spring-festival',
    ),
    null,
);

console.log('special-skins tests: OK');
