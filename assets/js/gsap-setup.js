/* Central GSAP 3 + ScrollTrigger + Lenis setup (following gsap-lenis-animations stack) */
(function (global) {
    'use strict';

    var HEADER_OFFSET = -96;
    var introDone = false;
    var introQueue = [];
    var lenisInstance = null;
    var rafTick = null;

    function prefersReducedMotion() {
        return typeof window !== 'undefined' &&
            window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }

    function hasFinePointer() {
        return typeof window !== 'undefined' &&
            window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    }

    if (typeof window !== 'undefined' && typeof global.gsap !== 'undefined') {
        var plugins = [];
        if (typeof global.ScrollTrigger !== 'undefined') plugins.push(global.ScrollTrigger);
        if (plugins.length) {
            global.gsap.registerPlugin.apply(global.gsap, plugins);
        }
    }

    function onIntroDone(cb) {
        if (typeof cb !== 'function') return;
        if (introDone) return cb();
        introQueue.push(cb);
    }

    function notifyIntroDone() {
        if (introDone) return;
        introDone = true;
        var items = introQueue.splice(0);
        for (var i = 0; i < items.length; i++) {
            items[i]();
        }
    }

    function scrollToTarget(selector) {
        if (!selector || selector === '#' || selector === '#modal' || selector === '#projectModal') return false;
        var el = null;
        try {
            el = document.querySelector(selector);
        } catch (e) {
            return false;
        }
        if (!el) return false;

        if (lenisInstance) {
            lenisInstance.scrollTo(el, { offset: HEADER_OFFSET, duration: 1.35 });
        } else {
            var top = el.getBoundingClientRect().top + window.scrollY + HEADER_OFFSET;
            window.scrollTo({
                top: Math.max(0, top),
                behavior: prefersReducedMotion() ? 'auto' : 'smooth'
            });
        }
        return true;
    }

    function initSmoothScroll() {
        if (prefersReducedMotion()) {
            return null;
        }
        if (typeof global.Lenis === 'undefined') {
            return null;
        }
        if (lenisInstance) {
            return lenisInstance;
        }

        lenisInstance = new global.Lenis({
            lerp: 0.085,
            wheelMultiplier: 0.95,
            touchMultiplier: 1.2,
            anchors: false,
            autoRaf: false
        });

        if (typeof global.ScrollTrigger !== 'undefined') {
            lenisInstance.on('scroll', global.ScrollTrigger.update);
        }

        if (typeof global.gsap !== 'undefined') {
            rafTick = function (time) {
                if (lenisInstance) lenisInstance.raf(time * 1000);
            };
            global.gsap.ticker.add(rafTick);
            global.gsap.ticker.lagSmoothing(0);
        } else {
            var nativeLoop = function (time) {
                if (!lenisInstance) return;
                lenisInstance.raf(time);
                requestAnimationFrame(nativeLoop);
            };
            requestAnimationFrame(nativeLoop);
        }

        return lenisInstance;
    }

    global.LevMotion = {
        HEADER_OFFSET: HEADER_OFFSET,
        prefersReducedMotion: prefersReducedMotion,
        hasFinePointer: hasFinePointer,
        onIntroDone: onIntroDone,
        notifyIntroDone: notifyIntroDone,
        initSmoothScroll: initSmoothScroll,
        scrollToTarget: scrollToTarget,
        getLenis: function () { return lenisInstance; },
        getGsap: function () { return global.gsap || null; },
        getScrollTrigger: function () { return global.ScrollTrigger || null; }
    };
})(window);
