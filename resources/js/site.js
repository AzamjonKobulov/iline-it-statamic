import Alpine from "alpinejs";
import "swiper/css/bundle";
import Swiper from "swiper";

/**
 * Reusable “filter tabs” state for pill tablists (e.g. blog categories).
 * Usage:
 *   <section x-data="filterTabs" data-filter-all-id="all" data-filter-initial="all">
 *   <button type="button" @click="tab = 'news'" :aria-selected="tab === 'news'">…</button>
 *   <div x-show="matches('news featured')">…</div>
 * Optional data attributes on the same element as x-data:
 *   data-filter-all-id — id for the “show everything” tab (default: all)
 *   data-filter-initial — starting tab id (default: same as all id)
 *
 * Pagination (no filters): x-data="pagination" on a wrapper with x-ref="itemGrid" (or
 * data-paginate-item-grid) on the list container; each direct child: data-list-tags="" (or omit)
 * and x-show="rowVisibleAt(0)" … rowVisibleAt(n) (preferred) or x-show="rowVisible($el)".
 *   data-pagination-per-page — items per page (default 8)
 *   data-pagination-total-pages — optional fixed page count (use when not all items are in DOM)
 *   data-pagination-sibling-count — pages beside current (default 1)
 *   data-pagination-sibling-count-md / -sm — fewer on smaller viewports
 *   data-pagination-boundary-count — always-visible pages at start/end (default 1)
 *   Legacy: data-pagination-sibling-radius*, data-pagination-compact-after* still supported.
 *
 * Tabs + pagination: x-data="filterTabsPaginated"; same grid/ref/tags; tab change resets page.
 * Blog listing: x-data="blogFilterTabsPaginated" — scrollable filter tabs + pagination.
 *
 * Scrollable pill tablist (overflow + arrow): x-data="certificateFilters" or
 * x-data="outsourcingFaqTabs". Optional data-certificate-initial / data-certificate-labels
 * (JSON array) on the same element as certificateFilters.
 */
/**
 * Sliding-window pagination (Ant Design / MUI style).
 * @returns {Array<{type:'page',page:number}|{type:'ellipsis',id:string}>}
 */
function buildPaginationRange(
  total,
  current,
  { siblingCount = 1, boundaryCount = 1 } = {},
) {
  if (total <= 0) return [];
  if (total === 1) return [{ type: "page", page: 1 }];

  const showAllUpTo = siblingCount * 2 + boundaryCount * 2 + 3;
  if (total <= showAllUpTo) {
    return Array.from({ length: total }, (_, i) => ({
      type: "page",
      page: i + 1,
    }));
  }

  const range = (start, end) => {
    const result = [];
    for (let i = start; i <= end; i += 1) {
      if (i >= 1 && i <= total) result.push(i);
    }
    return result;
  };

  const items = [];
  const seen = new Set();
  const pushPage = (page) => {
    if (seen.has(page)) return;
    seen.add(page);
    items.push({ type: "page", page });
  };
  const pushEllipsis = (id) => {
    if (items.length && items[items.length - 1].type === "ellipsis") return;
    items.push({ type: "ellipsis", id });
  };

  const leftSiblingIndex = Math.max(current - siblingCount, boundaryCount + 1);
  const rightSiblingIndex = Math.min(
    current + siblingCount,
    total - boundaryCount,
  );
  const shouldShowLeftEllipsis = leftSiblingIndex > boundaryCount + 1;
  const shouldShowRightEllipsis = rightSiblingIndex < total - boundaryCount;

  range(1, boundaryCount).forEach(pushPage);

  if (shouldShowLeftEllipsis) {
    pushEllipsis("start");
  } else {
    range(boundaryCount + 1, leftSiblingIndex - 1).forEach(pushPage);
  }

  range(leftSiblingIndex, rightSiblingIndex).forEach(pushPage);

  if (shouldShowRightEllipsis) {
    pushEllipsis("end");
  } else {
    range(rightSiblingIndex + 1, total - boundaryCount).forEach(pushPage);
  }

  range(Math.max(total - boundaryCount + 1, boundaryCount + 1), total).forEach(
    pushPage,
  );

  return items;
}

function scrollableTabStripCore(refName = "tabsStrip") {
  return {
    tabStripOverflow: false,
    tabStripAtEnd: false,
    _tabStripRef: refName,
    _tabStripDrag: null,
    _tabStripSuppressClick: false,

    tabStripEl() {
      return this.$refs[this._tabStripRef];
    },

    onTabStripPointerDown(e) {
      if (e.button !== 0) return;
      const el = this.tabStripEl();
      if (!el) return;
      this._tabStripDrag = {
        pointerId: e.pointerId,
        startX: e.clientX,
        scrollLeft: el.scrollLeft,
        moved: false,
      };
    },

    onTabStripPointerMove(e) {
      if (!this._tabStripDrag || e.pointerId !== this._tabStripDrag.pointerId) {
        return;
      }
      const el = this.tabStripEl();
      if (!el) return;
      const dx = e.clientX - this._tabStripDrag.startX;
      if (!this._tabStripDrag.moved) {
        if (Math.abs(dx) < 5) return;
        this._tabStripDrag.moved = true;
        el.setPointerCapture(e.pointerId);
        el.classList.add("cursor-grabbing");
        el.classList.remove("cursor-grab");
      }
      e.preventDefault();
      el.scrollLeft = this._tabStripDrag.scrollLeft - dx;
      this.updateTabStripOverflow();
    },

    onTabStripPointerUp(e) {
      if (!this._tabStripDrag || e.pointerId !== this._tabStripDrag.pointerId) {
        return;
      }
      const el = this.tabStripEl();
      const moved = this._tabStripDrag.moved;
      this._tabStripDrag = null;
      if (el) {
        if (el.hasPointerCapture?.(e.pointerId)) {
          el.releasePointerCapture(e.pointerId);
        }
        el.classList.remove("cursor-grabbing");
        if (this.tabStripOverflow) el.classList.add("cursor-grab");
      }
      if (moved) {
        this._tabStripSuppressClick = true;
        requestAnimationFrame(() => {
          this._tabStripSuppressClick = false;
        });
      }
    },

    scrollTabsStrip() {
      const el = this.tabStripEl();
      if (!el) return;
      const maxScroll = el.scrollWidth - el.clientWidth;
      const atEnd = maxScroll > 2 && el.scrollLeft >= maxScroll - 2;
      if (atEnd) {
        el.scrollTo({ left: 0, behavior: "smooth" });
      } else {
        const step = Math.min(320, Math.max(160, el.clientWidth * 0.45));
        el.scrollBy({ left: step, behavior: "smooth" });
      }
    },

    updateTabStripOverflow() {
      const el = this.tabStripEl();
      if (!el) return;
      const maxScroll = el.scrollWidth - el.clientWidth;
      this.tabStripOverflow = maxScroll > 2;
      this.tabStripAtEnd = maxScroll > 2 && el.scrollLeft >= maxScroll - 2;
    },

    scrollTabIntoView(index) {
      this.$nextTick(() => {
        const strip = this.tabStripEl();
        if (!strip) return;
        const buttons = strip.querySelectorAll("button[data-no-busy]");
        const btn = buttons[index];
        if (btn) {
          btn.scrollIntoView({
            behavior: "smooth",
            block: "nearest",
            inline: "center",
          });
        }
      });
    },
  };
}

document.addEventListener("alpine:init", () => {
  const paginationCore = {
    page: 1,
    perPage: 8,
    _totalPagesOverride: null,
    paginationSiblingCount: 1,
    paginationSiblingCountMd: null,
    paginationSiblingCountSm: 0,
    paginationBoundaryCount: 1,
    paginationBoundaryCountMd: null,
    paginationBoundaryCountSm: null,
    _paginationViewport: "lg",

    readPaginationDataset(el) {
      if (el.dataset.paginationPerPage) {
        const n = parseInt(el.dataset.paginationPerPage, 10);
        if (!Number.isNaN(n) && n > 0) this.perPage = n;
      }
      if (el.dataset.paginationTotalPages) {
        const t = parseInt(el.dataset.paginationTotalPages, 10);
        if (!Number.isNaN(t) && t > 0) this._totalPagesOverride = t;
      }
      const readInt = (value) => {
        const n = parseInt(value, 10);
        return !Number.isNaN(n) && n >= 0 ? n : null;
      };
      const sibling = readInt(el.dataset.paginationSiblingCount);
      if (sibling != null) this.paginationSiblingCount = sibling;
      const siblingMd = readInt(el.dataset.paginationSiblingCountMd);
      if (siblingMd != null) this.paginationSiblingCountMd = siblingMd;
      const siblingSm = readInt(el.dataset.paginationSiblingCountSm);
      if (siblingSm != null) this.paginationSiblingCountSm = siblingSm;
      const boundary = readInt(el.dataset.paginationBoundaryCount);
      if (boundary != null && boundary >= 1)
        this.paginationBoundaryCount = boundary;
      const boundaryMd = readInt(el.dataset.paginationBoundaryCountMd);
      if (boundaryMd != null && boundaryMd >= 1) {
        this.paginationBoundaryCountMd = boundaryMd;
      }
      const boundarySm = readInt(el.dataset.paginationBoundaryCountSm);
      if (boundarySm != null && boundarySm >= 1) {
        this.paginationBoundaryCountSm = boundarySm;
      }
      // Legacy dataset names
      const radius = readInt(el.dataset.paginationSiblingRadius);
      if (radius != null) this.paginationSiblingCount = radius;
      const radiusMd = readInt(el.dataset.paginationSiblingRadiusMd);
      if (radiusMd != null) this.paginationSiblingCountMd = radiusMd;
      const radiusSm = readInt(el.dataset.paginationSiblingRadiusSm);
      if (radiusSm != null) this.paginationSiblingCountSm = radiusSm;
    },

    updatePaginationViewport() {
      const w = window.innerWidth;
      this._paginationViewport = w < 640 ? "sm" : w < 1024 ? "md" : "lg";
    },

    initPaginationViewport() {
      this.updatePaginationViewport();
    },

    effectiveSiblingCount() {
      const v = this._paginationViewport;
      if (v === "sm") return this.paginationSiblingCountSm ?? 0;
      if (v === "md") {
        return (
          this.paginationSiblingCountMd ?? this.paginationSiblingCount ?? 1
        );
      }
      return this.paginationSiblingCount ?? 1;
    },

    effectiveBoundaryCount() {
      const v = this._paginationViewport;
      if (v === "sm") {
        return (
          this.paginationBoundaryCountSm ?? this.paginationBoundaryCount ?? 1
        );
      }
      if (v === "md") {
        return (
          this.paginationBoundaryCountMd ?? this.paginationBoundaryCount ?? 1
        );
      }
      return this.paginationBoundaryCount ?? 1;
    },

    itemGridEl() {
      return (
        this.$refs.itemGrid ??
        this.$el.querySelector("[data-paginate-item-grid]")
      );
    },

    tagsForEl(el) {
      return el?.dataset?.listTags ?? "";
    },

    filteredCount() {
      const grid = this.itemGridEl();
      if (!grid) return 0;
      let n = 0;
      for (const child of grid.children) {
        if (this.matches(this.tagsForEl(child))) n++;
      }
      return n;
    },

    pageCount() {
      if (this._totalPagesOverride != null && this._totalPagesOverride > 0) {
        return this._totalPagesOverride;
      }
      const total = this.filteredCount();
      return Math.max(1, Math.ceil(total / this.perPage));
    },

    rowVisible(el) {
      const grid = this.itemGridEl();
      if (!grid || !el) return false;
      const i = [...grid.children].indexOf(el);
      if (i < 0) return false;
      return this.rowVisibleAt(i);
    },

    /** Prefer this for static grids: `x-show="rowVisibleAt(0)"` (reliable; `$el` in x-show can be the component root). */
    rowVisibleAt(index) {
      const grid = this.itemGridEl();
      if (!grid) return false;
      const el = grid.children[index];
      if (!el) return false;
      const tags = this.tagsForEl(el);
      if (!this.matches(tags)) return false;
      const children = [...grid.children];
      const i = Number(index);
      if (i < 0 || i >= children.length) return false;
      let rank = 0;
      for (let j = 0; j <= i; j++) {
        const t = this.tagsForEl(children[j]);
        if (!this.matches(t)) continue;
        if (j === i) {
          const start = (this.page - 1) * this.perPage;
          return rank >= start && rank < start + this.perPage;
        }
        rank++;
      }
      return false;
    },

    scrollActivePaginationItemIntoView() {
      if (this._paginationViewport !== "sm") return;
      this.$nextTick(() => {
        const nav = this.$el?.querySelector?.("[data-pagination-nav]");
        if (!nav) return;
        const active = nav.querySelector('[aria-current="page"]');
        active?.scrollIntoView({
          inline: "center",
          block: "nearest",
          behavior: "smooth",
        });
      });
    },

    goToPage(p) {
      const max = this.pageCount();
      this.page = Math.min(max, Math.max(1, Math.round(Number(p))));
      this.scrollActivePaginationItemIntoView();
    },

    nextPage() {
      this.goToPage(this.page + 1);
    },

    prevPage() {
      this.goToPage(this.page - 1);
    },

    paginationItems() {
      return buildPaginationRange(this.pageCount(), this.page, {
        siblingCount: this.effectiveSiblingCount(),
        boundaryCount: this.effectiveBoundaryCount(),
      });
    },

    /** @deprecated Use paginationItems() — kept for older templates. */
    paginationPages() {
      return this.paginationItems().map((item) =>
        item.type === "ellipsis" ? "ellipsis" : item.page,
      );
    },
  };

  Alpine.data("filterTabs", () => ({
    allId: "all",
    tab: "all",
    init() {
      const el = this.$el;
      if (el.dataset.filterAllId) {
        this.allId = el.dataset.filterAllId;
      }
      if (el.dataset.filterInitial !== undefined) {
        this.tab = el.dataset.filterInitial;
      } else {
        this.tab = this.allId;
      }
    },
    matches(slug) {
      if (this.tab === this.allId) return true;
      return String(slug).split(/\s+/).filter(Boolean).includes(this.tab);
    },
  }));

  Alpine.data("pagination", () => ({
    allId: "all",
    tab: "all",
    ...paginationCore,
    init() {
      this.readPaginationDataset(this.$el);
      this.initPaginationViewport();
    },
    matches() {
      return true;
    },
  }));

  Alpine.data("filterTabsPaginated", () => ({
    allId: "all",
    tab: "all",
    ...paginationCore,
    init() {
      const el = this.$el;
      if (el.dataset.filterAllId) {
        this.allId = el.dataset.filterAllId;
      }
      if (el.dataset.filterInitial !== undefined) {
        this.tab = el.dataset.filterInitial;
      } else {
        this.tab = this.allId;
      }
      this.readPaginationDataset(el);
      this.initPaginationViewport();
      this.$watch("tab", () => {
        this.page = 1;
        this.$nextTick(() => {
          if (this.page > this.pageCount()) {
            this.page = Math.max(1, this.pageCount());
          }
        });
      });
    },
    matches(slug) {
      if (this.tab === this.allId) return true;
      return String(slug).split(/\s+/).filter(Boolean).includes(this.tab);
    },
  }));

  Alpine.data("blogFilterTabsPaginated", () => ({
    ...scrollableTabStripCore("filterTabsStrip"),
    allId: "all",
    tab: "all",
    ...paginationCore,
    filterTabItems: [
      { id: "all", label: "Все статьи" },
      { id: "outsource", label: "ИТ-аутсорсинг" },
      { id: "before-after", label: "До и после" },
      { id: "external", label: "Статьи на внешних ресурсах" },
    ],
    init() {
      const el = this.$el;
      if (el.dataset.filterTabItems) {
        try {
          const items = JSON.parse(el.dataset.filterTabItems);
          if (Array.isArray(items) && items.length) {
            this.filterTabItems = items.map((t) => ({
              id: t.id,
              label: t.label,
            }));
          }
        } catch (_) {
          /* keep defaults */
        }
      }
      if (el.dataset.filterAllId) {
        this.allId = el.dataset.filterAllId;
      }
      if (el.dataset.filterInitial !== undefined) {
        this.tab = el.dataset.filterInitial;
      } else {
        this.tab = this.allId;
      }
      this.readPaginationDataset(el);
      this.initPaginationViewport();
      this.$watch("tab", () => {
        this.page = 1;
        this.$nextTick(() => {
          if (this.page > this.pageCount()) {
            this.page = Math.max(1, this.pageCount());
          }
          this.updateTabStripOverflow();
        });
      });
      this.$nextTick(() => this.updateTabStripOverflow());
    },
    matches(slug) {
      if (this.tab === this.allId) return true;
      return String(slug).split(/\s+/).filter(Boolean).includes(this.tab);
    },
    selectFilterTab(id) {
      if (this._tabStripSuppressClick) return;
      this.tab = id;
      const idx = this.filterTabItems.findIndex((t) => t.id === id);
      if (idx >= 0) this.scrollTabIntoView(idx);
    },
    scrollFilterTabs() {
      this.scrollTabsStrip();
    },
  }));

  Alpine.data("certificateFilters", () => ({
    ...scrollableTabStripCore("certificateTabsStrip"),
    activeCertificateFilter: 1,
    certificateFilterLabels: [
      "Все направления",
      "1С",
      "Microsoft",
      "VMware",
      "Инфобез",
    ],
    init() {
      const el = this.$el;
      if (el.dataset.certificateLabels) {
        try {
          this.certificateFilterLabels = JSON.parse(
            el.dataset.certificateLabels,
          );
        } catch (_) {
          /* keep defaults */
        }
      }
      if (el.dataset.certificateInitial !== undefined) {
        const n = parseInt(el.dataset.certificateInitial, 10);
        if (!Number.isNaN(n)) this.activeCertificateFilter = n;
      }
      this.$nextTick(() => this.updateTabStripOverflow());
    },
    selectCertificateFilter(id) {
      if (this._tabStripSuppressClick) return;
      this.activeCertificateFilter = id;
      this.scrollTabIntoView(id - 1);
    },
    scrollCertificateTabs() {
      this.scrollTabsStrip();
    },
  }));

  Alpine.data("outsourcingFaqTabs", () => ({
    ...scrollableTabStripCore("faqTabsStrip"),
    activeTab: 0,
    outsourcingTabContents: [
      "ИТ-аутсорсинг – это комплексная услуга, входящая в поддержку информационной структуры компании. Сюда включены проектирование, монтаж, отладка коммуникационных систем, от которых зависит информационная безопасность бизнеса, ведение отчетной, бухгалтерской документации, работа с клиентами, развитие компании.",
      "Подключая аутсорсинг, вы передаёте ИТ-процессы специализированной команде и фокусируетесь на ключевых задачах бизнеса. Это снижает нагрузку на штат и даёт доступ к экспертизе без найма отдельных специалистов под каждое направление.",
      "Мы обслуживаем рабочие станции и серверы, сетевое оборудование, оргтехнику, АТС и IP-телефонию, а также сопровождаем облачные и виртуализованные среды — в рамках единого договора и регламентов SLA.",
      "Экономия на штате, предсказуемые затраты, масштабирование поддержки под нагрузку, единая точка ответственности и быстрее внедрение изменений за счёт отработанных процессов и накопленной практики.",
    ],
    outsourcingTabLabels: [
      "Что такое айти-аутсорсинг",
      "Что такое айти-аутсорсинг",
      "ИТ-поддержку какой техники мы выполняем",
      "Преимущества IT-аутсорсинга",
    ],
    selectOutsourcingTab(index) {
      if (this._tabStripSuppressClick) return;
      this.activeTab = index;
      this.scrollTabIntoView(index);
    },
    scrollFaqTabs() {
      this.scrollTabsStrip();
    },
  }));
});

document
  .querySelectorAll(
    'button[class*="button-"]:not([disabled]):not([data-no-busy])',
  )
  .forEach((btn) => {
    btn.addEventListener("click", () => {
      btn.classList.toggle("is-active");
      if (btn.classList.contains("is-active")) {
        btn.setAttribute("aria-busy", "true");
      } else {
        btn.removeAttribute("aria-busy");
      }
    });
  });

const SWIPER_SPEED = 600;

/** Certificates & articles: 1 → 2 → 3 → 4 columns. */
const SWIPER_BREAKPOINTS_GRID = {
  0: { slidesPerView: 1, spaceBetween: 8 },
  640: { slidesPerView: 2, spaceBetween: 16 },
  1024: { slidesPerView: 3 },
  1280: { slidesPerView: 4 },
};

const SWIPER_PRESETS = {
  peek: {
    slidesPerView: 1.3,
    spaceBetween: 24,
    breakpoints: {
      0: { slidesPerView: 1, spaceBetween: 8 },
      1024: { slidesPerView: 1.2 },
      1280: { slidesPerView: 1.5 },
    },
  },
  team: {
    slidesPerView: 2,
    spaceBetween: 30,
    breakpoints: {
      0: { slidesPerView: 1, spaceBetween: 8 },
      640: { slidesPerView: 2, spaceBetween: 16 },
      1024: { slidesPerView: 1.2 },
      1280: { slidesPerView: 1.5 },
    },
  },
  grid: {
    slidesPerView: 4,
    spaceBetween: 20,
    breakpoints: SWIPER_BREAKPOINTS_GRID,
  },
  simple: {
    slidesPerView: 2,
    spaceBetween: 20,
  },
};

function progressBarSelector(swiperSelector) {
  return `${swiperSelector}-progress__bar`;
}

function updateSwiperProgress(swiper, sliderElement, barSelector) {
  const bar = sliderElement?.parentElement?.querySelector(barSelector);
  if (!bar || !swiper?.slides?.length) return;
  const n = swiper.slides.length;
  let p = 0;
  if (typeof swiper.progress === "number" && !Number.isNaN(swiper.progress)) {
    p = Math.min(1, Math.max(0, swiper.progress));
  } else if (n > 1) {
    p = swiper.activeIndex / (n - 1);
  }
  /** Map 0→1 progress to fill so slide 1 is 1/n of track, last slide is full width. */
  const fillRatio = (p * Math.max(0, n - 1) + 1) / n;
  /** Disable CSS transition during drag / Swiper track animation so per-frame updates do not flicker. */
  const instant = Boolean(swiper.touching) || Boolean(swiper.animating);
  if (instant) {
    bar.style.transition = "none";
  } else {
    bar.style.removeProperty("transition");
  }
  bar.style.transform = `scaleX(${fillRatio})`;
}

function swiperProgressHandlers(sliderElement, barSelector) {
  const update = (swiper) =>
    updateSwiperProgress(swiper, sliderElement, barSelector);
  return {
    init: update,
    slideChange: update,
    /** Keep bar aligned while dragging on touch devices. */
    setTranslate: update,
  };
}

/**
 * @param {{ selector: string, preset?: keyof typeof SWIPER_PRESETS, progressBar?: boolean, options?: object }} config
 */
function initSwiper({ selector, preset, progressBar = false, options = {} }) {
  const el = document.querySelector(selector);
  if (!el) return null;

  const swiperOptions = {
    speed: SWIPER_SPEED,
    ...(preset ? SWIPER_PRESETS[preset] : {}),
    ...options,
  };

  const barSelector = progressBar ? progressBarSelector(selector) : null;
  if (barSelector) {
    swiperOptions.on = {
      ...swiperOptions.on,
      ...swiperProgressHandlers(el, barSelector),
    };
  }

  const swiper = new Swiper(el, swiperOptions);
  if (barSelector) {
    updateSwiperProgress(swiper, el, barSelector);
  }
  return swiper;
}

const SWIPER_CONFIGS = [
  { selector: ".clients-swiper", preset: "peek", progressBar: true },
  { selector: ".team-members-swiper", preset: "team", progressBar: true },
  {
    selector: ".our-services-swiper",
    preset: "team",
    progressBar: true,
    options: {
      breakpoints: {
        0: { slidesPerView: 1, spaceBetween: 8 },
        640: { slidesPerView: 2, spaceBetween: 16 },
        1024: { slidesPerView: 2, spaceBetween: 30 },
        1280: { slidesPerView: 2, spaceBetween: 30 },
      },
    },
  },
  { selector: ".employee-training-swiper", preset: "grid", progressBar: true },
  {
    selector: ".company-articles-swiper",
    preset: "grid",
    progressBar: true,
    options: {
      breakpoints: {
        ...SWIPER_BREAKPOINTS_GRID,
        0: { slidesPerView: 1.1, spaceBetween: 8 },
        640: { slidesPerView: 2.7, spaceBetween: 16 },
      },
    },
  },
  {
    selector: ".our-technologies-swiper",
    progressBar: true,
    options: {
      slidesPerView: 1.1,
      spaceBetween: 8,
      observer: true,
      observeParents: true,
    },
  },
];

function initAllSwipers() {
  SWIPER_CONFIGS.forEach((config) => initSwiper(config));
}

/** Client-side validation for discuss / contact forms (backend posts to form_action). */
document.addEventListener("alpine:init", () => {
  Alpine.data("discussForm", () => ({
    errors: {},
    submit() {
      this.errors = {};
      const form = this.$el;
      const name = form.querySelector('[name="name"]')?.value?.trim();
      const email = form.querySelector('[name="email"]')?.value?.trim();
      const consent = form.querySelector('[name="consent"]')?.checked;
      if (!name) this.errors.name = "Укажите имя";
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        this.errors.email = "Укажите корректный e-mail";
      }
      if (!consent) this.errors.consent = "Необходимо согласие на обработку данных";
      if (Object.keys(this.errors).length) return;
      form.submit();
    },
  }));
});

function initSite() {
  const runSwipers = () => initAllSwipers();
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", runSwipers);
  } else {
    runSwipers();
  }
}

initSite();
window.Alpine = Alpine;
Alpine.start();
