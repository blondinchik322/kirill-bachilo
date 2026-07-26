(() => {
  const YCLIENTS_URL = "https://nXXXX.yclients.com/";
  const FALLBACK_BYN_TO_RUB = 27.1;

  document.querySelectorAll("[data-yclients]").forEach((el) => {
    el.setAttribute("href", YCLIENTS_URL);
  });

  const header = document.querySelector(".header");
  const toggle = document.querySelector(".nav-toggle");
  const sections = document.querySelectorAll("section[id], #top");
  const navLinks = document.querySelectorAll(".nav a");

  if (toggle && header) {
    toggle.addEventListener("click", () => {
      const open = header.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", String(open));
    });

    header.querySelectorAll(".nav a").forEach((link) => {
      link.addEventListener("click", () => {
        header.classList.remove("is-open");
        toggle.setAttribute("aria-expanded", "false");
      });
    });
  }

  const onScrollHeader = () => {
    if (!header) return;
    header.classList.toggle("is-scrolled", window.scrollY > 40);
  };

  const setActive = () => {
    let current = "top";
    sections.forEach((section) => {
      const top = section.getBoundingClientRect().top;
      if (top <= 120) current = section.id || "top";
    });
    navLinks.forEach((link) => {
      const href = link.getAttribute("href") || "";
      const id = href.replace("#", "") || "top";
      link.classList.toggle("active", id === current);
    });
  };

  let scrollQueued = false;
  const onScroll = () => {
    if (scrollQueued) return;
    scrollQueued = true;
    requestAnimationFrame(() => {
      scrollQueued = false;
      onScrollHeader();
      setActive();
    });
  };

  window.addEventListener("scroll", onScroll, { passive: true });
  onScrollHeader();
  setActive();

  const revealEls = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.2 }
    );
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add("is-visible"));
  }

  // Prices: BYN / RUB toggle with NBRB rate
  let bynToRub = FALLBACK_BYN_TO_RUB;
  let currency = "BYN";
  const rateEl = document.getElementById("prices-rate");
  const currencyBtns = document.querySelectorAll(".currency-btn");
  const priceItems = document.querySelectorAll(".price-item");

  const formatAmount = (value, curr) => {
    if (curr === "BYN") {
      return Number.isInteger(value)
        ? String(value)
        : value.toLocaleString("ru-RU", { maximumFractionDigits: 1 });
    }
    return value.toLocaleString("ru-RU");
  };

  const roundRub = (value) => {
    if (value < 100) return Math.round(value / 10) * 10;
    return Math.round(value / 100) * 100;
  };

  const renderPrices = () => {
    priceItems.forEach((item) => {
      const byn = Number(item.dataset.byn);
      const amountEl = item.querySelector(".price-amount");
      const currEl = item.querySelector(".price-currency");
      if (!amountEl || !currEl || Number.isNaN(byn)) return;

      if (currency === "RUB") {
        amountEl.textContent = formatAmount(roundRub(byn * bynToRub), "RUB");
        currEl.textContent = "RUB";
      } else {
        amountEl.textContent = formatAmount(byn, "BYN");
        currEl.textContent = "BYN";
      }
    });
  };

  const setCurrency = (next) => {
    currency = next;
    currencyBtns.forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.currency === next);
    });
    renderPrices();
  };

  currencyBtns.forEach((btn) => {
    btn.addEventListener("click", () => setCurrency(btn.dataset.currency));
  });

  const updateRateLabel = (rate, fromApi) => {
    if (!rateEl) return;
    const pretty = rate.toLocaleString("ru-RU", {
      minimumFractionDigits: 1,
      maximumFractionDigits: 2,
    });
    rateEl.textContent = fromApi
      ? `1 BYN ≈ ${pretty} RUB (курс НБ РБ)`
      : `1 BYN ≈ ${pretty} RUB (ориентировочный курс)`;
  };

  updateRateLabel(bynToRub, false);
  renderPrices();

  fetch("https://api.nbrb.by/exrates/rates/RUB?parammode=2")
    .then((res) => {
      if (!res.ok) throw new Error("rate fetch failed");
      return res.json();
    })
    .then((data) => {
      const scale = Number(data.Cur_Scale) || 100;
      const official = Number(data.Cur_OfficialRate);
      if (!official) throw new Error("invalid rate");
      bynToRub = scale / official;
      updateRateLabel(bynToRub, true);
      renderPrices();
    })
    .catch(() => {
      updateRateLabel(bynToRub, false);
    });
})();
