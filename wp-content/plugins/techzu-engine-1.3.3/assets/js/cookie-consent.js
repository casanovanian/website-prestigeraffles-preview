/**
 * Techzu Engine — Cookie Consent (Singapore PDPA)
 *
 * - Shows the notice until the visitor makes a choice (or the consent version changes).
 * - Stores granular consent in a first-party cookie (JSON: version, timestamp, categories).
 * - Re-activates scripts blocked with type="text/plain" data-tz-consent="<category>".
 * - Sends Google Consent Mode v2 updates.
 * - Exposes window.tzConsent { get, has, open } and fires "tzConsentUpdated" events.
 */
(function () {
    'use strict';

    var cfg = window.tzCookieConsentConfig || {};
    var COOKIE = cfg.cookieName || 'tz_cookie_consent';
    var EXPIRY_DAYS = parseInt(cfg.expiryDays, 10) || 365;
    var VERSION = parseInt(cfg.version, 10) || 1;
    var PATH = cfg.cookiePath || '/';
    var ASK_NOTIFY = !!cfg.askNotification;
    var REOPEN_HIDE_AFTER_USE = !!cfg.reopenHideAfterUse;
    var REOPEN_USED_KEY = 'tz_cc_reopen_used';

    function reopenUsed() {
        if (!REOPEN_HIDE_AFTER_USE) {
            return false;
        }
        try {
            return window.sessionStorage && sessionStorage.getItem(REOPEN_USED_KEY) === '1';
        } catch (e) {
            return false;
        }
    }

    function markReopenUsed() {
        try {
            if (window.sessionStorage) {
                sessionStorage.setItem(REOPEN_USED_KEY, '1');
            }
        } catch (e) { /* private mode */ }
    }

    function maybeAskNotificationPermission(cats) {
        if (!ASK_NOTIFY) {
            return null;
        }
        if (!(cats.functional || cats.analytics || cats.marketing)) {
            return null; // don't prompt visitors who rejected non-essential
        }
        if (!('Notification' in window) || Notification.permission !== 'default') {
            return null;
        }
        try {
            var res = Notification.requestPermission();
            return res && typeof res.then === 'function' ? res : null;
        } catch (e) {
            return null;
        }
    }

    function readCookie(name) {
        var match = document.cookie.match(new RegExp('(?:^|; )' + name.replace(/([.$?*|{}()\[\]\\\/+^])/g, '\\$1') + '=([^;]*)'));
        return match ? decodeURIComponent(match[1]) : null;
    }

    function writeCookie(name, value, days) {
        var expires = new Date(Date.now() + days * 864e5).toUTCString();
        var secure = window.location.protocol === 'https:' ? '; Secure' : '';
        document.cookie = name + '=' + encodeURIComponent(value) + '; expires=' + expires + '; path=' + PATH + '; SameSite=Lax' + secure;
    }

    function getConsent() {
        var raw = readCookie(COOKIE);
        if (!raw) {
            return null;
        }
        try {
            var data = JSON.parse(raw);
            if (!data || parseInt(data.v, 10) !== VERSION || !data.cats) {
                return null;
            }
            return data;
        } catch (e) {
            return null;
        }
    }

    function saveConsent(cats) {
        var data = {
            v: VERSION,
            ts: new Date().toISOString(),
            cats: {
                necessary: true,
                functional: !!cats.functional,
                analytics: !!cats.analytics,
                marketing: !!cats.marketing
            }
        };
        writeCookie(COOKIE, JSON.stringify(data), EXPIRY_DAYS);
        return data;
    }

    function applyConsent(data) {
        var cats = data.cats || {};

        // Body classes for CSS/theme hooks.
        ['functional', 'analytics', 'marketing'].forEach(function (cat) {
            document.body.classList.toggle('tz-consent-' + cat, !!cats[cat]);
        });

        // Unblock scripts for granted categories.
        ['functional', 'analytics', 'marketing'].forEach(function (cat) {
            if (cats[cat]) {
                unblockScripts(cat);
            }
        });

        // Google Consent Mode v2.
        if (cfg.googleConsent && typeof window.gtag === 'function') {
            window.gtag('consent', 'update', {
                'analytics_storage': cats.analytics ? 'granted' : 'denied',
                'ad_storage': cats.marketing ? 'granted' : 'denied',
                'ad_user_data': cats.marketing ? 'granted' : 'denied',
                'ad_personalization': cats.marketing ? 'granted' : 'denied',
                'functionality_storage': cats.functional ? 'granted' : 'denied',
                'personalization_storage': cats.functional ? 'granted' : 'denied'
            });
        }

        try {
            document.dispatchEvent(new CustomEvent('tzConsentUpdated', { detail: data }));
        } catch (e) { /* older browsers */ }
    }

    function unblockScripts(category) {
        var blocked = document.querySelectorAll('script[type="text/plain"][data-tz-consent="' + category + '"]');
        Array.prototype.forEach.call(blocked, function (old) {
            var script = document.createElement('script');
            Array.prototype.forEach.call(old.attributes, function (attr) {
                if (attr.name === 'type' || attr.name === 'data-tz-consent') {
                    return;
                }
                script.setAttribute(attr.name, attr.value);
            });
            script.text = old.text || '';
            old.setAttribute('data-tz-consent-activated', category);
            old.removeAttribute('data-tz-consent');
            old.parentNode.insertBefore(script, old.nextSibling);
            old.parentNode.removeChild(old);
        });
    }

    document.addEventListener('DOMContentLoaded', function () {
        var root = document.querySelector('[data-tz-cc-root]');
        if (!root) {
            return;
        }

        var banner = root.querySelector('[data-tz-cc-banner]');
        var modal = root.querySelector('[data-tz-cc-modal]');
        var reopen = root.querySelector('[data-tz-cc-reopen]');
        var openedViaReopen = false;
        var toggles = root.querySelectorAll('[data-tz-cc-cat]');

        root.hidden = false;

        function showBanner() {
            if (banner) { banner.hidden = false; }
            if (reopen) { reopen.hidden = true; }
        }

        function hideBanner() {
            if (banner) { banner.hidden = true; }
            if (modal) { modal.hidden = true; }
            if (reopen) { reopen.hidden = reopenUsed(); }
        }

        function syncToggles(cats) {
            Array.prototype.forEach.call(toggles, function (input) {
                input.checked = !!cats[input.getAttribute('data-tz-cc-cat')];
            });
        }

        function readToggles() {
            var cats = { functional: false, analytics: false, marketing: false };
            Array.prototype.forEach.call(toggles, function (input) {
                cats[input.getAttribute('data-tz-cc-cat')] = !!input.checked;
            });
            return cats;
        }

        function commit(cats) {
            var data = saveConsent(cats);
            applyConsent(data);
            if (openedViaReopen && REOPEN_HIDE_AFTER_USE) {
                markReopenUsed();
            }
            openedViaReopen = false;
            hideBanner();
            var permission = maybeAskNotificationPermission(data.cats);
            if (cfg.reloadOnChange) {
                if (permission) {
                    // Let the browser show its prompt before navigating away.
                    permission.then(
                        function () { window.location.reload(); },
                        function () { window.location.reload(); }
                    );
                } else {
                    window.location.reload();
                }
            }
        }

        function openModal() {
            var current = getConsent();
            syncToggles(current ? current.cats : { functional: false, analytics: false, marketing: false });
            if (modal) { modal.hidden = false; }
        }

        // Wire up buttons (accept/reject may exist in both banner and modal).
        Array.prototype.forEach.call(root.querySelectorAll('[data-tz-cc-accept]'), function (btn) {
            btn.addEventListener('click', function () {
                commit({ functional: true, analytics: true, marketing: true });
            });
        });
        Array.prototype.forEach.call(root.querySelectorAll('[data-tz-cc-reject]'), function (btn) {
            btn.addEventListener('click', function () {
                commit({ functional: false, analytics: false, marketing: false });
            });
        });
        Array.prototype.forEach.call(root.querySelectorAll('[data-tz-cc-save]'), function (btn) {
            btn.addEventListener('click', function () {
                commit(readToggles());
            });
        });
        Array.prototype.forEach.call(root.querySelectorAll('[data-tz-cc-open-prefs]'), function (btn) {
            btn.addEventListener('click', openModal);
        });
        Array.prototype.forEach.call(root.querySelectorAll('[data-tz-cc-close]'), function (btn) {
            btn.addEventListener('click', function () {
                if (modal) { modal.hidden = true; }
            });
        });
        if (modal) {
            modal.addEventListener('click', function (e) {
                if (e.target === modal) {
                    modal.hidden = true;
                }
            });
        }
        if (reopen) {
            reopen.addEventListener('click', function () {
                openedViaReopen = true;
                openModal();
            });
        }
        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape' && modal && !modal.hidden) {
                modal.hidden = true;
            }
        });

        // Initial state.
        var existing = getConsent();
        if (existing) {
            applyConsent(existing);
            hideBanner();
        } else {
            showBanner();
        }

        // Public API.
        window.tzConsent = {
            get: getConsent,
            has: function (category) {
                var data = getConsent();
                return !!(data && data.cats && data.cats[category]);
            },
            open: openModal
        };
    });
})();
