
/* ================================================
   GT ESPORTS INDIA
   COMPLETE WEBSITE ANIMATION ENGINE
   BLACK + PURPLE THEME
   FINAL FIXED VERSION
================================================ */

(() => {

    "use strict";

    const body = document.body;


    /* ==========================================
       1. ANIMATION STYLES
    ========================================== */

    const animationCSS = document.createElement("style");

    animationCSS.textContent = `

        /* MORE MENU ANIMATION */

        #moreMenu.more-menu {
            opacity: 0;
            visibility: hidden;
            pointer-events: none;
            transform: translateY(15px) scale(.96);
            transform-origin: bottom right;

            transition:
                opacity .28s ease,
                transform .28s ease,
                visibility .28s ease;
        }

        #moreMenu.more-menu.is-open {
            opacity: 1;
            visibility: visible;
            pointer-events: auto;
            transform: translateY(0) scale(1);
        }


        /* SCROLL REVEAL */

        .js-reveal {
            opacity: 0;
            transform: translateY(28px);

            transition:
                opacity .7s ease,
                transform .7s cubic-bezier(.2,.7,.2,1);
        }

        .js-reveal.revealed {
            opacity: 1;
            transform: translateY(0);
        }

        .js-reveal-left {
            opacity: 0;
            transform: translateX(-30px);
            transition: .7s ease;
        }

        .js-reveal-left.revealed {
            opacity: 1;
            transform: translateX(0);
        }

        .js-reveal-right {
            opacity: 0;
            transform: translateX(30px);
            transition: .7s ease;
        }

        .js-reveal-right.revealed {
            opacity: 1;
            transform: translateX(0);
        }


        /* BUTTON RIPPLE */

        .js-ripple {
            position: absolute;
            border-radius: 50%;
            pointer-events: none;
            background: rgba(255,255,255,.25);
            transform: scale(0);
            animation: gtRipple .6s ease-out forwards;
        }

        @keyframes gtRipple {
            to {
                transform: scale(4);
                opacity: 0;
            }
        }


        /* PAGE TRANSITION */

        body.page-ready {
            animation: gtPageIn .45s ease both;
        }

        @keyframes gtPageIn {
            from {
                opacity: 0;
            }

            to {
                opacity: 1;
            }
        }


        /* STAGGER */

        .js-stagger > .js-reveal {
            transition-delay: var(--reveal-delay, 0ms);
        }


        /* IMAGE LOAD */

        img.image-loaded {
            opacity: 1;
        }


        /* REDUCED MOTION */

        @media (prefers-reduced-motion: reduce) {

            *,
            *::before,
            *::after {
                animation-duration: .01ms !important;
                transition-duration: .01ms !important;
                scroll-behavior: auto !important;
            }

            .js-reveal,
            .js-reveal-left,
            .js-reveal-right {
                opacity: 1 !important;
                transform: none !important;
            }

        }

    `;

    document.head.appendChild(animationCSS);


    /* ==========================================
       2. PAGE LOAD ANIMATION
    ========================================== */

    const pageLoaded = () => {

        body.classList.add("page-ready");

        const loader = document.querySelector(".loader");

        if (loader) {
            loader.classList.add("done");
        }

    };

    if (document.readyState === "complete") {

        pageLoaded();

    } else {

        window.addEventListener("load", pageLoaded, {
            once: true
        });

    }


    /* ==========================================
       3. MORE POPUP OPEN / CLOSE
    ========================================== */

    const moreMenu = document.getElementById("moreMenu");

    /*
       IMPORTANT:
       Profile button is NOT included here.
       Profile is controlled by main.js.
    */

    const moreTriggers = document.querySelectorAll(
        '[data-more-toggle], #moreToggle, .more-toggle, [aria-controls="moreMenu"], [onclick="toggleMenu()"]'
    );

    let menuOpen =
        moreMenu?.classList.contains("is-open") || false;


    const openMoreMenu = () => {

        if (!moreMenu) return;

        menuOpen = true;

        moreMenu.classList.add("is-open");

        moreMenu.setAttribute("aria-hidden", "false");

        moreTriggers.forEach(trigger => {

            trigger.setAttribute("aria-expanded", "true");

        });

    };


    const closeMoreMenu = () => {

        if (!moreMenu) return;

        menuOpen = false;

        moreMenu.classList.remove("is-open");

        moreMenu.setAttribute("aria-hidden", "true");

        moreTriggers.forEach(trigger => {

            trigger.setAttribute("aria-expanded", "false");

        });

    };


    const toggleMoreMenu = () => {

        if (menuOpen) {

            closeMoreMenu();

        } else {

            openMoreMenu();

        }

    };


    /* MORE MENU TRIGGER */

    moreTriggers.forEach(trigger => {

        trigger.addEventListener("click", event => {

            event.preventDefault();

            event.stopPropagation();

            toggleMoreMenu();

        });

    });


    /* CLOSE BUTTON */

    document.querySelectorAll("[data-more-close]").forEach(button => {

        button.addEventListener("click", event => {

            event.stopPropagation();

            closeMoreMenu();

        });

    });


    /* CLICK OUTSIDE */

    document.addEventListener("click", event => {

        if (!menuOpen || !moreMenu) return;

        const clickedInsideMenu =
            moreMenu.contains(event.target);

        const clickedTrigger =
            [...moreTriggers].some(trigger =>
                trigger.contains(event.target)
            );

        if (!clickedInsideMenu && !clickedTrigger) {

            closeMoreMenu();

        }

    });


    /* ESCAPE KEY */

    document.addEventListener("keydown", event => {

        if (event.key === "Escape" && menuOpen) {

            closeMoreMenu();

        }

    });


    /* CLOSE AFTER MENU LINK CLICK */

    if (moreMenu) {

        moreMenu.querySelectorAll("a").forEach(link => {

            link.addEventListener("click", () => {

                closeMoreMenu();

            });

        });

    }


    /* ==========================================
       4. SCROLL REVEAL ANIMATION
    ========================================== */

    const revealSelectors = [

        ".service-card",
        ".content",
        ".stat-card",
        ".achievement-card",
        ".news-card",
        ".event-card",
        ".team-card",
        ".partner-card",
        ".product-card",
        ".section-heading",
        ".footer-social"

    ];

    const revealElements = document.querySelectorAll(
        revealSelectors.join(",")
    );


    const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    ).matches;


    if ("IntersectionObserver" in window && !reducedMotion) {

        const revealObserver = new IntersectionObserver(entries => {

            entries.forEach(entry => {

                if (entry.isIntersecting) {

                    entry.target.classList.add("revealed");

                    revealObserver.unobserve(entry.target);

                }

            });

        }, {

            threshold: 0.12,

            rootMargin: "0px 0px -35px 0px"

        });


        revealElements.forEach(element => {

            element.classList.add("js-reveal");

            revealObserver.observe(element);

        });

    } else {

        revealElements.forEach(element => {

            element.classList.add("revealed");

        });

    }


    /* ==========================================
       5. STAGGER CARD ANIMATION
    ========================================== */

    document.querySelectorAll(

        ".services-grid, .stats-grid, .products-grid, .team-grid"

    ).forEach(grid => {

        grid.classList.add("js-stagger");

        [...grid.children].forEach((card, index) => {

            card.style.setProperty(

                "--reveal-delay",

                `${Math.min(index * 90, 450)}ms`

            );

        });

    });


    /* ==========================================
       6. BUTTON RIPPLE EFFECT
    ========================================== */

    document.addEventListener("click", event => {

        const button = event.target.closest(
            "button, .btn, .button"
        );

        if (!button || button.disabled) return;

        if (reducedMotion) return;

        const rect = button.getBoundingClientRect();

        const ripple = document.createElement("span");

        const size = Math.max(rect.width, rect.height);

        ripple.className = "js-ripple";

        ripple.style.width = size + "px";

        ripple.style.height = size + "px";

        ripple.style.left =
            (event.clientX - rect.left - size / 2) + "px";

        ripple.style.top =
            (event.clientY - rect.top - size / 2) + "px";


        const previousPosition =
            getComputedStyle(button).position;


        if (previousPosition === "static") {

            button.style.position = "relative";

        }

        button.style.overflow = "hidden";

        button.appendChild(ripple);


        ripple.addEventListener("animationend", () => {

            ripple.remove();

        }, { once: true });

    });


    /* ==========================================
       7. SMOOTH ANCHOR SCROLL
    ========================================== */

    document.addEventListener("click", event => {

        const link = event.target.closest('a[href^="#"]');

        if (!link) return;

        const href = link.getAttribute("href");

        if (!href || href === "#") return;

        let target;

        try {

            target = document.querySelector(href);

        } catch (error) {

            return;

        }

        if (!target) return;

        event.preventDefault();

        target.scrollIntoView({

            behavior: reducedMotion ? "auto" : "smooth",

            block: "start"

        });

    });


    /* ==========================================
       8. NAVBAR SCROLL EFFECT
    ========================================== */

    const navbar = document.querySelector(
        ".navbar, .main-navbar, header"
    );

    let ticking = false;

    window.addEventListener("scroll", () => {

        if (ticking) return;

        ticking = true;

        requestAnimationFrame(() => {

            const currentScroll = window.scrollY;

            if (navbar) {

                navbar.classList.toggle(
                    "scrolled",
                    currentScroll > 30
                );

            }

            ticking = false;

        });

    }, { passive: true });


    /* ==========================================
       9. IMAGE LOAD EFFECT
    ========================================== */

    document.querySelectorAll("img").forEach(img => {

        if (img.complete && img.naturalWidth > 0) {

            img.classList.add("image-loaded");

        } else {

            img.addEventListener("load", () => {

                img.classList.add("image-loaded");

            }, { once: true });

        }

    });


    /* ==========================================
       10. PAGE VISIBILITY
    ========================================== */

    document.addEventListener("visibilitychange", () => {

        if (document.hidden && menuOpen) {

            closeMoreMenu();

        }

    });


    /* ==========================================
       11. PUBLIC MENU CONTROLS
    ========================================== */

    window.GTAnimations = {

        openMenu: openMoreMenu,

        closeMenu: closeMoreMenu,

        toggleMenu: toggleMoreMenu

    };


    /* GLOBAL HTML ONCLICK SUPPORT */

    window.toggleMenu = toggleMoreMenu;

})();


document.addEventListener("DOMContentLoaded", () => {

  // =====================================
  // PAGE LOADER
  // =====================================

  const loader = document.getElementById("page-loader");

  window.addEventListener("load", () => {
    setTimeout(() => {
      if (loader) {
        loader.classList.add("hide");
      }
    }, 350);
  });

  // Fallback in case load event has already fired
  if (document.readyState === "complete" && loader) {
    loader.classList.add("hide");
  }

  // =====================================
  // SCROLL REVEAL ANIMATION
  // =====================================

  const revealElements = document.querySelectorAll(".reveal");

  if ("IntersectionObserver" in window) {

    const revealObserver = new IntersectionObserver((entries, observer) => {

      entries.forEach(entry => {

        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          observer.unobserve(entry.target);
        }

      });

    }, {
      threshold: 0.12,
      rootMargin: "0px 0px -35px 0px"
    });

    revealElements.forEach(element => {
      revealObserver.observe(element);
    });

  } else {
    revealElements.forEach(element => {
      element.classList.add("visible");
    });
  }

  // =====================================
  // EVENT CARD STAGGER ANIMATION
  // =====================================

  const eventCards = document.querySelectorAll(".event-card");

  eventCards.forEach((card, index) => {
    card.style.transitionDelay = `${index * 100}ms`;
  });

  // =====================================
  // BUTTON CLICK FEEDBACK
  // =====================================

  document.querySelectorAll(
    ".primary-button, .secondary-button, .ticket-button, .history-button"
  ).forEach(button => {

    button.addEventListener("pointerdown", () => {
      button.style.transform = "scale(0.97)";
    });

    button.addEventListener("pointerup", () => {
      button.style.transform = "";
    });

    button.addEventListener("pointerleave", () => {
      button.style.transform = "";
    });

  });

  // =====================================
  // HEADER SCROLL EFFECT
  // =====================================

  const header = document.querySelector(".header");

  function updateHeader() {
    if (!header) return;

    if (window.scrollY > 40) {
      header.classList.add("scrolled");
    } else {
      header.classList.remove("scrolled");
    }
  }

  window.addEventListener("scroll", updateHeader, { passive: true });
  updateHeader();

});
