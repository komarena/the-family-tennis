/*
 * Cookie consent for The Family Tennis.
 * Google Analytics and the Google Maps embed set cookies, so neither is
 * requested until the visitor allows it. The choice is kept in localStorage.
 */
(function () {
    'use strict';

    var GA_ID = 'G-SXMNCR709S';
    var STORAGE_KEY = 'tft_consent';
    var MAX_AGE_MS = 180 * 24 * 60 * 60 * 1000; // ask again after about 6 months

    var gaLoaded = false;
    var banner = null;
    var opener = null;

    window.dataLayer = window.dataLayer || [];
    function gtag() { window.dataLayer.push(arguments); }
    window.gtag = gtag;

    gtag('consent', 'default', {
        ad_storage: 'denied',
        ad_user_data: 'denied',
        ad_personalization: 'denied',
        analytics_storage: 'denied'
    });

    function readChoice() {
        try {
            var saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
            if (saved && Date.now() - saved.ts < MAX_AGE_MS) return saved;
        } catch (e) { /* storage blocked or value corrupted: treat as no choice */ }
        return null;
    }

    function saveChoice(choice) {
        choice.ts = Date.now();
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(choice));
        } catch (e) { /* storage blocked: the choice lasts for this page view only */ }
    }

    function enableAnalytics() {
        window['ga-disable-' + GA_ID] = false;
        gtag('consent', 'update', { analytics_storage: 'granted' });
        if (gaLoaded) return;
        gaLoaded = true;
        gtag('js', new Date());
        gtag('config', GA_ID);
        var script = document.createElement('script');
        script.async = true;
        script.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID;
        document.head.appendChild(script);
    }

    function disableAnalytics() {
        window['ga-disable-' + GA_ID] = true;
        if (gaLoaded) gtag('consent', 'update', { analytics_storage: 'denied' });
        clearAnalyticsCookies();
    }

    function clearAnalyticsCookies() {
        var names = document.cookie.split(';').map(function (pair) {
            return pair.split('=')[0].trim();
        }).filter(function (name) {
            return /^_ga(_|$)/.test(name);
        });
        if (!names.length) return;

        // The cookie may sit on the host or on any parent domain, so expire it on each.
        var parts = location.hostname.split('.');
        var domains = [''];
        for (var i = 0; i < parts.length - 1; i++) {
            domains.push('; domain=.' + parts.slice(i).join('.'));
        }
        names.forEach(function (name) {
            domains.forEach(function (domain) {
                document.cookie = name + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/' + domain;
            });
        });
    }

    function setMaps(allowed) {
        document.querySelectorAll('[data-map]').forEach(function (holder) {
            var frame = holder.querySelector('iframe');
            var placeholder = holder.querySelector('[data-map-placeholder]');
            if (!frame) return;
            if (allowed) {
                if (!frame.getAttribute('src')) frame.src = frame.getAttribute('data-src');
            } else {
                frame.removeAttribute('src');
            }
            frame.hidden = !allowed;
            if (placeholder) placeholder.hidden = allowed;
        });
    }

    function apply(choice) {
        if (choice.analytics) enableAnalytics(); else disableAnalytics();
        setMaps(!!choice.maps);
    }

    function decide(choice) {
        saveChoice(choice);
        apply(choice);
        hideBanner();
    }

    function buildBanner() {
        var el = document.createElement('section');
        el.className = 'cookie-banner';
        el.setAttribute('aria-label', 'Cookie consent');
        el.innerHTML =
            '<div class="cookie-banner-text">' +
                '<p class="cookie-banner-title">Cookies — your call.</p>' +
                '<p>We’d like to use Google Analytics to see how this site is used, and Google Maps ' +
                'to show where we train. Both set cookies, so neither loads unless you say yes. ' +
                '<a href="/privacy.html">Privacy Policy</a></p>' +
            '</div>' +
            '<div class="cookie-banner-actions">' +
                '<button type="button" class="btn cookie-btn-decline" data-consent="deny">Decline</button>' +
                '<button type="button" class="btn" data-consent="allow">Accept</button>' +
            '</div>';
        el.addEventListener('click', function (event) {
            var button = event.target.closest('[data-consent]');
            if (!button) return;
            var allowed = button.getAttribute('data-consent') === 'allow';
            decide({ analytics: allowed, maps: allowed });
        });
        // First in the document so keyboard users reach it before the rest of the page.
        document.body.insertBefore(el, document.body.firstChild);
        return el;
    }

    function showBanner(focus) {
        if (!banner) banner = buildBanner();
        banner.hidden = false;
        if (focus) banner.querySelector('[data-consent="allow"]').focus();
    }

    function hideBanner() {
        if (!banner) return;
        banner.hidden = true;
        if (opener) opener.focus();
        opener = null;
    }

    document.addEventListener('click', function (event) {
        var settings = event.target.closest('[data-cookie-settings]');
        if (settings) {
            opener = settings;
            showBanner(true);
            return;
        }
        if (event.target.closest('[data-map-load]')) {
            // Showing the map answers only the map question; analytics stays undecided.
            var current = readChoice() || { analytics: null };
            current.maps = true;
            saveChoice(current);
            setMaps(true);
        }
    });

    var choice = readChoice();
    if (choice) apply(choice);

    // A Global Privacy Control signal already answers the question: nothing loads, nothing asks.
    var undecided = !choice || choice.analytics === null;
    if (undecided && !navigator.globalPrivacyControl) showBanner(false);
})();
