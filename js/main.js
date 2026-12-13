$(document).ready(function() {

  // Scroll to top button ----------------------------------------------------------
  // When the user scrolls down 20px from the top of the document, show the button
  window.onscroll = function() {
    scrollFunction()
  };

  function scrollFunction() {
    if (document.body.scrollTop > 350 || document.documentElement.scrollTop > 350) {
      document.getElementById("topper").style.display = "block";
    } else {
      document.getElementById("topper").style.display = "none";
    }
  }

  // When the user clicks on the button, scroll to the top of the document
  function topFunction() {
    document.body.scrollTop = 0; // For Safari
    document.documentElement.scrollTop = 0; // For Chrome, Firefox, IE and Opera
  }

  $("#topper").on("click", function() {
    $("html").animate({
      scrollTop: 0
    }, 400);
  });

  // tooltips function
  $(function() {
    $('[data-toggle="tooltip"]').tooltip()
  })

  // Initally hide the read more div
     $("#read-more").css("display", "none");

     // Show more on click
     $("#badge-more").on("click", function() {

        // Show/hide the div
        $("#read-more").fadeToggle("fast");

        // Change the button
        if ($("#badge-more").text() == "more") {
           $("#badge-more").text("less");
        } else {
           $("#badge-more").text("more");
        }

     });

     // popover function
     $('[data-toggle="popover"]').popover();

     // open all accordion panels for possible rinting
     $(".expander").on("click", function() {

        // Change the button
        if ($(".expander").text() == "show all") {
           $(".expander").text("hide all");
           $(".panel-collapse").addClass("in");
           $(".panel-default a").attr("aria-expanded", "true").removeClass("collapsed");
        } else {
           $(".expander").text("show all");
           $(".panel-collapse").removeClass("in");
           $(".panel-default a").attr("aria-expanded", "false").addClass("collapsed");
        }

     });

     $(".accordion-toggle").on("click", function() {

        $(".panel-collapse").removeClass("in");
        $(".panel-default a").attr("aria-expanded", "false").addClass("collapsed");
        $(".expander").text("show all");

     });

     // Project +/- toggle for descriptions
     $(document).on("click", ".project-toggle", function() {
        var $item = $(this).closest(".news-item");
        var $details = $item.find(".project-details");
        $details.slideToggle(200);
        $(this).text($(this).text() === "+" ? "\u2212" : "+");
     });

     // Dark mode toggle
     function updateThemeIcon() {
        var isDark = document.documentElement.getAttribute('data-theme') === 'dark';
        $("#theme-toggle i").attr("class", isDark ? "fas fa-sun" : "fas fa-moon");
     }

     // Periodic check to update icon because navbar is loaded asynchronously
     var checkNavbar = setInterval(function() {
        if ($("#theme-toggle i").length) {
           updateThemeIcon();
           clearInterval(checkNavbar);
        }
     }, 50);

     // Event delegation to handle dynamically loaded navbar
     $(document).on("click", "#theme-toggle", function(e) {
        e.preventDefault();
        var isDark = document.documentElement.getAttribute('data-theme') !== 'dark';
        document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
        localStorage.setItem('theme', isDark ? 'dark' : 'light');
        updateThemeIcon();
     });


});

/* ===== Immersive layer ====================================================
   Scroll progress bar and IntersectionObserver-driven section reveals.
   Lives outside the jQuery ready block so it can use
   native APIs and feature-detect cleanly. */
(function() {
  var prefersReduced =
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 1. Scroll progress strip at the very top of the viewport.
  if (!prefersReduced) {
    var bar = document.createElement('div');
    bar.id = 'scroll-progress';
    document.body.appendChild(bar);
    var rafProgress = false;
    function updateProgress() {
      var doc = document.documentElement;
      var max = doc.scrollHeight - doc.clientHeight;
      var pct = max > 0 ? (doc.scrollTop / max) : 0;
      bar.style.width = (Math.min(1, Math.max(0, pct)) * 100) + '%';
      rafProgress = false;
    }
    window.addEventListener('scroll', function() {
      if (!rafProgress) { requestAnimationFrame(updateProgress); rafProgress = true; }
    }, { passive: true });
    updateProgress();
  }

  // 2. Section reveal-on-scroll. The reveal class is added by JS only on
  //    below-the-fold elements — above-the-fold content stays static so
  //    there's no flash if JS executes after first paint.
  function setupReveal() {
    if (prefersReduced || !('IntersectionObserver' in window)) return;

    var io = new IntersectionObserver(function(entries) {
      entries.forEach(function(entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

    function tag(el, className) {
      var rect = el.getBoundingClientRect();
      var inView = rect.top < window.innerHeight * 0.9;
      if (inView) return; // leave above-fold elements alone
      el.classList.add(className);
      io.observe(el);
    }

    document.querySelectorAll('main .section-card').forEach(function(el) {
      tag(el, 'reveal');
    });
    document.querySelectorAll(
      '.priority-cards, .news-cards, .news-images'
    ).forEach(function(el) {
      tag(el, 'reveal-stagger');
    });
  }

  // The static banner needs no polling or scroll listener.
  if (document.readyState !== 'loading') {
    setupReveal();
  } else {
    document.addEventListener('DOMContentLoaded', setupReveal);
  }
})();

// Keep each mobile gallery aligned with its current title and position marker.
document.querySelectorAll('.priority-cards').forEach(row => {
  const group = row.parentElement;
  const items = Array.from(row.children);
  const label = row.classList.contains('hardware') ? 'hardware photo' : 'research method';
  const dots = document.createElement('div');
  dots.className = 'priority-dots';
  dots.setAttribute('aria-hidden', 'true');
  items.forEach(() => dots.append(document.createElement('span')));
  group.append(dots);

  const current = () => Math.round(row.scrollLeft / row.clientWidth);
  function update() {
    const index = current();
    Array.from(dots.children).forEach((dot, i) => dot.classList.toggle('is-current', i === index));
  }
  row.addEventListener('scroll', update, { passive: true });
  update();

  for (const direction of [-1, 1]) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'priority-step ' + (direction === 1 ? 'next' : 'prev');
    button.setAttribute('aria-label', (direction === 1 ? 'Next ' : 'Previous ') + label);
    button.addEventListener('click', () => {
      const index = (current() + direction + items.length) % items.length;
      row.scrollTo({ left: index * row.clientWidth });
    });
    group.append(button);
  }
});
