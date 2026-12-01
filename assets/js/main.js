(function () {
    'use strict';

    var M = window.LevMotion || {
        HEADER_OFFSET: -96,
        prefersReducedMotion: function () {
            return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        },
        hasFinePointer: function () {
            return window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
        },
        onIntroDone: function (cb) { if (typeof cb === 'function') cb(); },
        notifyIntroDone: function () {},
        initSmoothScroll: function () { return null; },
        scrollToTarget: function () { return false; },
        getLenis: function () { return null; },
        getGsap: function () { return window.gsap || null; },
        getScrollTrigger: function () { return window.ScrollTrigger || null; }
    };

    var reduce = M.prefersReducedMotion();
    var gsap = M.getGsap();
    var ScrollTrigger = M.getScrollTrigger();
    var lenis = M.initSmoothScroll();

    /* ── 1. FLOATING GLASS HEADER ("Liquid Drop" Pattern A from SKILL.md) ── */
    var header = document.querySelector('.site-header');
    var burger = document.getElementById('burgerBtn');
    var mobileDrawer = document.getElementById('mobileNav');
    var menuOpen = false;
    var caseModalOpen = false;
    var projectModalOpen = false;
    var scrolled = false;
    var dropControls = null;

    function syncScrollLock() {
        var locked = menuOpen || caseModalOpen || projectModalOpen;
        document.body.style.overflow = locked ? 'hidden' : '';
        document.body.classList.toggle('has-modal-open', caseModalOpen || projectModalOpen);
        if (lenis) {
            if (locked) lenis.stop();
            else lenis.start();
        }
    }

    function setDrawerState(nextOpen) {
        menuOpen = !!nextOpen;
        document.body.classList.toggle('has-menu-open', menuOpen);
        if (burger) {
            burger.setAttribute('aria-expanded', menuOpen ? 'true' : 'false');
            burger.setAttribute('aria-label', menuOpen ? 'Закрыть меню' : 'Открыть меню');
        }
        if (mobileDrawer) {
            mobileDrawer.classList.toggle('is-open', menuOpen);
            mobileDrawer.setAttribute('aria-hidden', menuOpen ? 'false' : 'true');
            if ('inert' in mobileDrawer) {
                mobileDrawer.inert = !menuOpen;
            }
        }
        syncScrollLock();
        syncHeaderDetached();
    }

    var wasDetached = false;
    function syncHeaderDetached() {
        var detached = scrolled || menuOpen;
        if (header) {
            header.classList.toggle('is-scrolled', detached);
        }
        if (!dropControls || detached === wasDetached) return;
        wasDetached = detached;
        if (detached) dropControls.detach();
        else dropControls.attach();
    }

    if (header) {
        var onScrollHeader = function () {
            scrolled = window.scrollY > 28;
            syncHeaderDetached();
        };

        if (gsap) {
            var neck = header.querySelector('.header__neck');
            var calcWidth = function () {
                var vw = document.documentElement.clientWidth;
                return Math.min(1240, vw - (vw < 720 ? 16 : 32));
            };

            gsap.set(header, { xPercent: -50, x: 0 });
            var attachTween = null;

            var tl = gsap.timeline({ paused: true })
                .to(header, { width: calcWidth, top: 12, borderRadius: 24, duration: 0.42, ease: 'power3.inOut' }, 0);

            if (neck) {
                tl.fromTo(neck, { width: '24%', height: 0, autoAlpha: 1 }, { height: 11, duration: 0.36, ease: 'power3.inOut' }, 0)
                  .to(neck, { width: 0, height: 0, autoAlpha: 0, duration: 0.24, ease: 'power2.in' }, 0.32);
            }

            tl.to(header, { scaleY: 0.93, scaleX: 1.01, duration: 0.12, ease: 'power2.out' }, 0.36)
              .to(header, { scaleY: 1, scaleX: 1, duration: 0.72, ease: 'elastic.out(1, 0.38)' }, 0.48);

            var detach = function () {
                if (attachTween) attachTween.kill();
                if (reduce) {
                    gsap.set(header, { width: calcWidth, top: 12, borderRadius: 24 });
                    return;
                }
                tl.invalidate().restart();
            };

            var attach = function () {
                tl.pause();
                if (attachTween) attachTween.kill();
                if (neck) gsap.set(neck, { autoAlpha: 0, width: 0, height: 0 });
                attachTween = gsap.to(header, {
                    width: '100%',
                    top: 0,
                    borderRadius: 0,
                    scaleX: 1,
                    scaleY: 1,
                    duration: reduce ? 0 : 0.48,
                    ease: 'power3.out'
                });
            };

            dropControls = { attach: attach, detach: detach };

            window.addEventListener('resize', function () {
                if (menuOpen && window.innerWidth > 1024) {
                    setDrawerState(false);
                }
                if (header.classList.contains('is-scrolled')) {
                    tl.progress(1).pause();
                    gsap.set(header, { width: calcWidth, top: 12, borderRadius: 24, scaleX: 1, scaleY: 1 });
                } else {
                    if (attachTween) attachTween.progress(1);
                    gsap.set(header, { width: '100%', top: 0, borderRadius: 0, scaleX: 1, scaleY: 1 });
                }
            });
        }

        onScrollHeader();
        window.addEventListener('scroll', onScrollHeader, { passive: true });
    }

    if (burger && mobileDrawer) {
        if ('inert' in mobileDrawer) {
            mobileDrawer.inert = true;
        }
        burger.addEventListener('click', function (e) {
            e.stopPropagation();
            setDrawerState(!menuOpen);
        });

        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape' && menuOpen) {
                setDrawerState(false);
                burger.focus();
            }
        });

        document.addEventListener('click', function (e) {
            if (menuOpen && header && !header.contains(e.target)) {
                setDrawerState(false);
            }
        });

        mobileDrawer.querySelectorAll('a').forEach(function (link) {
            link.addEventListener('click', function () {
                setDrawerState(false);
            });
        });

        if (window.matchMedia) {
            var desktopMq = window.matchMedia('(min-width: 1025px)');
            var onDesktopMq = function (e) {
                if (e.matches && menuOpen) setDrawerState(false);
            };
            if (desktopMq.addEventListener) desktopMq.addEventListener('change', onDesktopMq);
        }
    }

    /* Desktop Services Dropdown A11y & Touch Toggle */
    document.querySelectorAll('.nav-dropdown').forEach(function (dropdown) {
        var trigger = dropdown.querySelector('.nav__link');
        if (!trigger) return;
        trigger.setAttribute('aria-haspopup', 'true');
        trigger.setAttribute('aria-expanded', 'false');

        var setExpanded = function (open) {
            dropdown.classList.toggle('is-open', open);
            trigger.setAttribute('aria-expanded', open ? 'true' : 'false');
        };

        dropdown.addEventListener('mouseenter', function () {
            if (M.hasFinePointer()) setExpanded(true);
        });
        dropdown.addEventListener('mouseleave', function () {
            if (M.hasFinePointer()) setExpanded(false);
        });
        dropdown.addEventListener('focusin', function () {
            setExpanded(true);
        });
        dropdown.addEventListener('focusout', function (e) {
            if (!dropdown.contains(e.relatedTarget)) {
                setExpanded(false);
            }
        });

        trigger.addEventListener('click', function (e) {
            if (!M.hasFinePointer() && !dropdown.classList.contains('is-open')) {
                e.preventDefault();
                setExpanded(true);
            }
        });

        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape' && dropdown.classList.contains('is-open')) {
                setExpanded(false);
                trigger.focus();
            }
        });
        document.addEventListener('click', function (e) {
            if (dropdown.classList.contains('is-open') && !dropdown.contains(e.target)) {
                setExpanded(false);
            }
        });
    });

    /* ── 3. SMOOTH ANCHOR SCROLLING (LENIS SYNCED) ───────────────────────── */
    document.querySelectorAll('a[href^="#"]').forEach(function (anchor) {
        anchor.addEventListener('click', function (e) {
            var href = anchor.getAttribute('href');
            if (!href || href === '#' || href === '#modal' || href === '#projectModal' || href === '#caseModal') return;
            var targetEl = null;
            try {
                targetEl = document.querySelector(href);
            } catch (err) {
                targetEl = null;
            }
            if (targetEl) {
                e.preventDefault();
                if (menuOpen) setDrawerState(false);
                M.scrollToTarget(href);
            }
        });
    });

    if (window.location.hash && window.location.hash !== '#modal' && window.location.hash !== '#projectModal') {
        setTimeout(function () {
            M.scrollToTarget(window.location.hash);
            if (ScrollTrigger) ScrollTrigger.refresh();
        }, 120);
    }

    /* ── 4. INTRO STAGGER & HERO ROTATING WORD ───────────────────────────── */
    if (!reduce && gsap) {
        var headerIntroItems = gsap.utils.toArray('header [data-intro]').filter(function (el) {
            return window.getComputedStyle(el).display !== 'none';
        });
        if (headerIntroItems.length) {
            gsap.set(headerIntroItems, { yPercent: -120, opacity: 0 });
            M.onIntroDone(function () {
                gsap.to(headerIntroItems, {
                    yPercent: 0,
                    opacity: 1,
                    duration: 0.85,
                    stagger: 0.06,
                    ease: 'expo.out',
                    delay: 0.1,
                    clearProps: 'transform,opacity'
                });
            });
        }

        var heroIntroItems = gsap.utils.toArray('[data-intro-hero]');
        if (heroIntroItems.length) {
            gsap.set(heroIntroItems, { y: 26, opacity: 0 });
            M.onIntroDone(function () {
                gsap.to(heroIntroItems, {
                    y: 0,
                    opacity: 1,
                    duration: 0.9,
                    stagger: 0.08,
                    ease: 'expo.out',
                    delay: 0.16,
                    clearProps: 'transform,opacity'
                });
            });
        }
    }

    var words = ['продают', 'работают 24/7', 'приводят клиентов', 'увеличивают прибыль'];
    var wordIndex = 0;
    var rotateEl = document.getElementById('rotateWord');
    if (rotateEl) {
        rotateEl.style.transition = 'opacity .24s ease, top .24s ease';
        if (!reduce) {
            setInterval(function () {
                wordIndex = (wordIndex + 1) % words.length;
                rotateEl.style.opacity = '0';
                rotateEl.style.top = '7px';
                setTimeout(function () {
                    rotateEl.textContent = words[wordIndex];
                    rotateEl.style.top = '-7px';
                    requestAnimationFrame(function () {
                        rotateEl.style.opacity = '1';
                        rotateEl.style.top = '0';
                    });
                }, 240);
            }, 2400);
        }
    }

    /* ── 5. SCROLL-TRIGGERED SECTION REVEALS ─────────────────────────────── */
    if (!reduce && gsap && ScrollTrigger) {
        var revealTweens = [];

        gsap.utils.toArray('[data-reveal]').forEach(function (el) {
            var tw = gsap.from(el, {
                y: 34,
                opacity: 0,
                duration: 0.65,
                ease: 'power3.out',
                clearProps: 'transform,opacity',
                scrollTrigger: {
                    trigger: el,
                    start: 'top 90%',
                    toggleActions: 'play none none none'
                }
            });
            revealTweens.push({ el: el, tween: tw });
        });

        gsap.utils.toArray('[data-reveal-group]').forEach(function (group) {
            var items = gsap.utils.toArray('[data-reveal-item]', group);
            if (!items.length) return;
            var tw = gsap.from(items, {
                y: 32,
                opacity: 0,
                duration: 0.65,
                stagger: 0.06,
                ease: 'power3.out',
                clearProps: 'transform,opacity',
                scrollTrigger: {
                    trigger: group,
                    start: 'top 88%',
                    toggleActions: 'play none none none'
                }
            });
            revealTweens.push({ el: group, tween: tw });
        });

        document.addEventListener('focusin', function (e) {
            for (var i = 0; i < revealTweens.length; i++) {
                if (revealTweens[i].el.contains(e.target) && revealTweens[i].tween.progress() < 1) {
                    revealTweens[i].tween.progress(1);
                }
            }
        });
    }

    /* ── 8. INTERACTIVE SERVICES FORMAT QUIZ CARD (06) ───────────────────── */
    var quizChips = document.querySelectorAll('.quiz-chip');
    var quizTitleEl = document.getElementById('quizRecTitle');
    var quizMetaEl = document.getElementById('quizRecMeta');
    var quizCtaBtn = document.getElementById('quizRecCta');

    if (quizChips.length && quizTitleEl && quizMetaEl && quizCtaBtn) {
        var quizMap = {
            landing: {
                title: 'Рекомендуем: Продающий лендинг',
                meta: 'от 7500 ₽ · 5–10 рабочих дней',
                budget: '7500-15000',
                desc: 'Подобрано через калькулятор: лендинг под запуск рекламы и сбор заявок.'
            },
            multipage: {
                title: 'Рекомендуем: Многостраничный сайт',
                meta: 'от 13000 ₽ · 14–25 рабочих дней',
                budget: '15000-30000',
                desc: 'Подобрано через калькулятор: корпоративный сайт с каталогом и SEO-структурой.'
            },
            'business-card': {
                title: 'Рекомендуем: Сайт-визитка',
                meta: 'от 5000 ₽ · 3–5 рабочих дней',
                budget: '7500',
                desc: 'Подобрано через калькулятор: компактный сайт-визитка с услугами и контактами.'
            },
            redesign: {
                title: 'Рекомендуем: Редизайн сайта',
                meta: 'от 12000 ₽ · 5–14 рабочих дней',
                budget: '7500-15000',
                desc: 'Подобрано через калькулятор: обновление UX/UI и рост конверсии существующего сайта.'
            },
            markup: {
                title: 'Рекомендуем: Вёрстка с макета Figma',
                meta: 'от 9000 ₽ · 3–9 рабочих дней',
                budget: '7500-15000',
                desc: 'Подобрано через калькулятор: чистая адаптивная вёрстка по готовому дизайн-макету.'
            }
        };

        var applyQuizOption = function (key) {
            var info = quizMap[key];
            if (!info) return;
            quizChips.forEach(function (c) {
                var active = c.getAttribute('data-quiz') === key;
                c.classList.toggle('is-active', active);
                c.setAttribute('aria-pressed', active ? 'true' : 'false');
            });
            quizTitleEl.textContent = info.title;
            quizMetaEl.textContent = info.meta;
            quizCtaBtn.setAttribute('data-type', key);
            quizCtaBtn.setAttribute('data-budget', info.budget);
            quizCtaBtn.setAttribute('data-desc', info.desc);
        };

        quizChips.forEach(function (chip) {
            chip.addEventListener('click', function () {
                applyQuizOption(chip.getAttribute('data-quiz'));
            });
        });
    }

    /* ── 10. INTERACTIVE COLLABORATION STAGES (#stages) ──────────────────── */
    var stageCards = document.querySelectorAll('.stage-card');
    var progressFill = document.getElementById('stagesProgressFill');
    var nodes = document.querySelectorAll('.progress-node');

    function updateStageProgress(index) {
        if (isNaN(index) || index < 0 || index >= stageCards.length) return;

        if (progressFill && stageCards.length > 1) {
            var percentage = (index / (stageCards.length - 1)) * 100;
            progressFill.style.width = percentage + '%';
        }

        stageCards.forEach(function (card, i) {
            var active = i === index;
            card.classList.toggle('is-active', active);
            card.setAttribute('aria-pressed', active ? 'true' : 'false');
        });

        nodes.forEach(function (node, i) {
            node.classList.toggle('active', i <= index);
        });
    }

    if (stageCards.length > 0) {
        stageCards[0].classList.add('expanded');
        updateStageProgress(0);

        var activateStage = function (card, index, toggleExpand) {
            var idx = parseInt(card.getAttribute('data-index'), 10);
            var activeIdx = !isNaN(idx) ? idx : index;
            updateStageProgress(activeIdx);

            if (toggleExpand) {
                var isExpanded = card.classList.contains('expanded');
                stageCards.forEach(function (c) { c.classList.remove('expanded'); });
                if (!isExpanded) {
                    card.classList.add('expanded');
                }
            }
        };

        stageCards.forEach(function (card, index) {
            card.addEventListener('mouseenter', function () {
                activateStage(card, index, false);
            });

            card.addEventListener('click', function () {
                activateStage(card, index, true);
            });

            card.addEventListener('keydown', function (e) {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    activateStage(card, index, true);
                }
            });
        });

        nodes.forEach(function (node, nodeIdx) {
            node.addEventListener('click', function () {
                updateStageProgress(nodeIdx);
                stageCards.forEach(function (c, cIdx) {
                    c.classList.toggle('expanded', cIdx === nodeIdx);
                });
            });
        });
    }

    /* ── 11. FAQ ACCORDION ───────────────────────────────────────────────── */
    var faqItems = document.querySelectorAll('.faq-item');
    if (faqItems.length > 0) {
        faqItems.forEach(function (item) {
            var btn = item.querySelector('.faq-q');
            if (!btn) return;
            btn.addEventListener('click', function () {
                var isOpen = item.classList.contains('open');

                faqItems.forEach(function (other) {
                    other.classList.remove('open');
                    var otherBtn = other.querySelector('.faq-q');
                    if (otherBtn) otherBtn.setAttribute('aria-expanded', 'false');
                });

                if (!isOpen) {
                    item.classList.add('open');
                    btn.setAttribute('aria-expanded', 'true');
                }
            });
        });
    }

    /* ── 12. MODAL FOCUS TRAP HELPER & CASE LIGHTBOX MODAL (#caseModal) ──── */
    function trapModalFocus(modalEl, e) {
        if (e.key !== 'Tab') return;
        var focusables = Array.prototype.slice.call(
            modalEl.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')
        ).filter(function (el) {
            return el.offsetParent !== null || window.getComputedStyle(el).position === 'fixed';
        });
        if (!focusables.length) return;
        var first = focusables[0];
        var last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
            e.preventDefault();
            last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
            e.preventDefault();
            first.focus();
        }
    }

    var caseModal = document.getElementById('caseModal');
    var lastCaseTrigger = null;

    if (caseModal) {
        caseModal.setAttribute('aria-hidden', 'true');
        var caseTitle = document.getElementById('caseModalTitle');
        var caseCategory = document.getElementById('caseModalCategory');
        var caseImg = document.getElementById('caseModalImg');
        var caseDesc = document.getElementById('caseModalDesc');
        var caseCta = document.getElementById('caseModalCta');
        var caseClose = caseModal.querySelector('.modal-close');

        var openCaseModal = function (data, triggerEl) {
            lastCaseTrigger = triggerEl || document.activeElement;
            if (caseCategory) caseCategory.textContent = data.category || 'Кейс';
            if (caseTitle) caseTitle.textContent = data.title || '';
            if (caseImg) {
                caseImg.src = data.img || '';
                caseImg.alt = data.title || '';
            }
            if (caseDesc) caseDesc.textContent = data.desc || '';
            if (caseCta) {
                caseCta.setAttribute('data-type', data.type || 'landing');
                caseCta.setAttribute('data-desc', 'Понравился кейс «' + (data.title || '') + '». Хочу обсудить похожий проект.');
            }
            caseModalOpen = true;
            caseModal.classList.add('is-open');
            caseModal.setAttribute('aria-hidden', 'false');
            syncScrollLock();
            if (caseClose) {
                setTimeout(function () { caseClose.focus(); }, 80);
            }
        };

        var closeCaseModal = function (skipFocusRestore) {
            caseModalOpen = false;
            caseModal.classList.remove('is-open');
            caseModal.setAttribute('aria-hidden', 'true');
            syncScrollLock();
            if (!skipFocusRestore && lastCaseTrigger && typeof lastCaseTrigger.focus === 'function') {
                lastCaseTrigger.focus();
            }
        };

        document.querySelectorAll('.js-open-case').forEach(function (trigger) {
            trigger.addEventListener('click', function (e) {
                e.preventDefault();
                openCaseModal({
                    title: trigger.getAttribute('data-case-title'),
                    category: trigger.getAttribute('data-case-category'),
                    img: trigger.getAttribute('data-case-img'),
                    desc: trigger.getAttribute('data-case-desc'),
                    type: trigger.getAttribute('data-case-type')
                }, trigger);
            });
        });

        if (caseClose) {
            caseClose.addEventListener('click', function () {
                closeCaseModal(false);
            });
        }

        caseModal.addEventListener('click', function (e) {
            if (e.target === caseModal) closeCaseModal(false);
        });

        if (caseCta) {
            caseCta.addEventListener('click', function () {
                closeCaseModal(true);
            });
        }

        document.addEventListener('keydown', function (e) {
            if (!caseModalOpen) return;
            if (e.key === 'Escape') {
                closeCaseModal(false);
            } else {
                trapModalFocus(caseModal, e);
            }
        });
    }

    /* ── 13. PROJECT LEAD MODAL & FORM SUBMISSION ────────────────────────── */
    var modal = document.getElementById('projectModal');
    var modalClose = modal ? modal.querySelector('.modal-close') : null;
    var typeSelectEl = modal ? modal.querySelector('#f-type') : null;
    var budgetSelectEl = modal ? modal.querySelector('#f-budget') : null;
    var descInputEl = modal ? modal.querySelector('#f-desc') : null;
    var defaultTypeVal = typeSelectEl ? typeSelectEl.value : '';
    var defaultBudgetVal = budgetSelectEl ? budgetSelectEl.value : '';
    var descUserEdited = false;
    var lastProjectTrigger = null;

    var openModal = function () {};
    var closeModal = function () {};

    if (descInputEl) {
        descInputEl.addEventListener('input', function () {
            descUserEdited = descInputEl.value.trim().length > 0;
        });
    }

    if (modal) {
        modal.setAttribute('aria-hidden', 'true');

        openModal = function (triggerEl) {
            if (menuOpen) setDrawerState(false);
            lastProjectTrigger = triggerEl || document.activeElement;
            if (lastProjectTrigger === (document.getElementById('caseModalCta')) && lastCaseTrigger) {
                lastProjectTrigger = lastCaseTrigger;
            }
            projectModalOpen = true;
            modal.classList.add('is-open');
            modal.setAttribute('aria-hidden', 'false');
            syncScrollLock();
            var firstInput = modal.querySelector('input, select, textarea');
            if (firstInput) {
                setTimeout(function () { firstInput.focus(); }, 120);
            }
        };

        closeModal = function () {
            projectModalOpen = false;
            modal.classList.remove('is-open');
            modal.setAttribute('aria-hidden', 'true');
            syncScrollLock();
            if (window.location.hash === '#modal' || window.location.hash === '#projectModal') {
                history.replaceState(null, '', window.location.pathname + window.location.search);
            }
            if (lastProjectTrigger && typeof lastProjectTrigger.focus === 'function') {
                lastProjectTrigger.focus();
            }
        };

        document.addEventListener('click', function (e) {
            var trigger = e.target.closest('.js-open-modal, a[href="#modal"], a[href="#projectModal"]');
            if (trigger) {
                e.preventDefault();
                var type = trigger.getAttribute('data-type');
                if (typeSelectEl) {
                    typeSelectEl.value = type || defaultTypeVal;
                }
                var budget = trigger.getAttribute('data-budget');
                if (budgetSelectEl) {
                    budgetSelectEl.value = budget || defaultBudgetVal;
                }
                var desc = trigger.getAttribute('data-desc');
                if (descInputEl && !descUserEdited) {
                    descInputEl.value = desc || '';
                }
                openModal(trigger);
            }
        });

        if (modalClose) {
            modalClose.addEventListener('click', function (e) {
                e.preventDefault();
                closeModal();
            });
        }

        modal.addEventListener('click', function (e) {
            if (e.target === modal) closeModal();
        });

        document.addEventListener('keydown', function (e) {
            if (!projectModalOpen) return;
            if (e.key === 'Escape') {
                closeModal();
            } else {
                trapModalFocus(modal, e);
            }
        });

        var checkHashModal = function () {
            if (window.location.hash === '#modal' || window.location.hash === '#projectModal') {
                openModal(null);
            }
        };
        checkHashModal();
        window.addEventListener('hashchange', checkHashModal);

        window.openProjectModal = openModal;
        window.closeProjectModal = closeModal;
    }

    var form = document.getElementById('projectForm');
    if (form) {
        form.addEventListener('submit', async function (e) {
            e.preventDefault();

            var submitBtn = form.querySelector('.btn-submit');
            var originalText = submitBtn ? submitBtn.textContent : 'Отправить';
            if (submitBtn) {
                submitBtn.textContent = 'Отправка...';
                submitBtn.style.pointerEvents = 'none';
            }

            var nameEl = document.getElementById('f-name');
            var contactEl = document.getElementById('f-contact');
            var typeEl = document.getElementById('f-type');
            var budgetEl = document.getElementById('f-budget');
            var descEl = document.getElementById('f-desc');

            var payload = {
                name: nameEl && nameEl.value ? nameEl.value.trim() : '',
                contact: contactEl && contactEl.value ? contactEl.value.trim() : '',
                type: typeEl ? typeEl.value : '',
                budget: budgetEl ? budgetEl.value : '',
                description: descEl && descEl.value ? descEl.value.trim() : ''
            };

            var isSuccess = false;

            try {
                var response = await fetch('/api/send-lead.php', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });
                var result = await response.json().catch(function () { return {}; });
                if (response.ok && result.success) {
                    isSuccess = true;
                }
            } catch (err) {
                isSuccess = false;
            }

            if (!isSuccess) {
                try {
                    var fallbackRes = await fetch('https://vqyzzctjymrnymhwwtry.supabase.co/rest/v1/leads', {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                            'apikey': 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZxeXp6Y3RqeW1ybnltaHd3dHJ5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODYzNjYxNDQsImV4cCI6MjEwMTk0MjE0NH0.ItuTXt1OIJSyIm5qLMzUmAxTJCsgwvubaZKx17-n2dE',
                            'Authorization': 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZxeXp6Y3RqeW1ybnltaHd3dHJ5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODYzNjYxNDQsImV4cCI6MjEwMTk0MjE0NH0.ItuTXt1OIJSyIm5qLMzUmAxTJCsgwvubaZKx17-n2dE',
                            'Prefer': 'return=minimal'
                        },
                        body: JSON.stringify([{
                            name: payload.name,
                            contact: payload.contact,
                            type: payload.type,
                            budget: payload.budget,
                            description: payload.description,
                            stage: 'new',
                            notes: []
                        }])
                    });
                    if (fallbackRes.status >= 200 && fallbackRes.status < 300) {
                        isSuccess = true;
                    }
                } catch (fallbackErr) {
                    isSuccess = false;
                }
            }

            if (isSuccess) {
                if (typeof ym === 'function') {
                    ym(111801512, 'reachGoal', 'lead_form_success');
                }
                if (submitBtn) {
                    submitBtn.textContent = 'Отправлено!';
                    submitBtn.style.background = 'var(--ok)';
                    submitBtn.style.color = '#050810';
                }
                setTimeout(function () {
                    closeModal();
                    setTimeout(function () {
                        form.reset();
                        descUserEdited = false;
                        if (submitBtn) {
                            submitBtn.textContent = originalText;
                            submitBtn.style.background = '';
                            submitBtn.style.color = '';
                            submitBtn.style.pointerEvents = 'auto';
                        }
                    }, 320);
                }, 1500);
            } else {
                if (submitBtn) {
                    submitBtn.textContent = 'Ошибка — попробуйте ещё раз';
                    submitBtn.style.background = '#ff5e5e';
                    submitBtn.style.color = '#ffffff';
                }
                setTimeout(function () {
                    if (submitBtn) {
                        submitBtn.textContent = originalText;
                        submitBtn.style.background = '';
                        submitBtn.style.color = '';
                        submitBtn.style.pointerEvents = 'auto';
                    }
                }, 2200);
            }
        });
    }

    /* ── 14. COOKIE BANNER ───────────────────────────────────────────────── */
    (function initCookieBanner() {
        var CONSENT_KEY = 'levcode_cookie_consent';
        try {
            if (localStorage.getItem(CONSENT_KEY)) return;
        } catch (e) {}

        var path = window.location.pathname;
        var isSubfolder = path.indexOf('/landing/') !== -1 ||
            path.indexOf('/multipage/') !== -1 ||
            path.indexOf('/vizitka/') !== -1 ||
            path.indexOf('/redesign/') !== -1 ||
            path.indexOf('/verstka/') !== -1;
        var cookieUrl = isSubfolder
            ? '../cookie-policy.html'
            : (window.location.protocol === 'file:' ? 'cookie-policy.html' : '/cookie-policy.html');

        var banner = document.createElement('div');
        banner.className = 'cookie-banner';
        banner.setAttribute('role', 'region');
        banner.setAttribute('aria-label', 'Уведомление об использовании файлов cookie');
        banner.innerHTML =
            '<div class="cookie-banner-content">' +
                '<div class="cookie-icon" aria-hidden="true">' +
                    '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
                        '<path d="M12 2a10 10 0 1 0 10 10 4 4 0 0 1-5-5 4 4 0 0 1-5-5"></path>' +
                        '<circle cx="8.5" cy="8.5" r="1.5" fill="currentColor"></circle>' +
                        '<circle cx="7" cy="15" r="1.5" fill="currentColor"></circle>' +
                        '<circle cx="12" cy="18" r="1.5" fill="currentColor"></circle>' +
                        '<circle cx="16" cy="13" r="1.5" fill="currentColor"></circle>' +
                    '</svg>' +
                '</div>' +
                '<div class="cookie-text">' +
                    'Мы используем файлы cookie и аналитику для корректной работы сайта. Подробнее — в <a href="' + cookieUrl + '">Политике cookie</a>.' +
                '</div>' +
            '</div>' +
            '<div class="cookie-actions">' +
                '<button type="button" class="cookie-btn-accept">Принять</button>' +
            '</div>';

        document.body.appendChild(banner);

        setTimeout(function () {
            banner.classList.add('is-visible');
        }, 650);

        var acceptBtn = banner.querySelector('.cookie-btn-accept');
        if (acceptBtn) {
            acceptBtn.addEventListener('click', function () {
                try {
                    localStorage.setItem(CONSENT_KEY, 'accepted');
                } catch (e) {}
                banner.classList.remove('is-visible');
                setTimeout(function () {
                    banner.remove();
                }, 450);
            });
        }
    })();

    /* ── 15. NOTIFY INTRO READY & REFRESH SCROLLTRIGGER ──────────────────── */
    M.notifyIntroDone();

    if (ScrollTrigger) {
        window.addEventListener('load', function () {
            ScrollTrigger.refresh();
        });
    }
})();
