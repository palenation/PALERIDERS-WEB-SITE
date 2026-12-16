const leaderStats = document.querySelector("#leader-stats");
const leaderFilters = document.querySelector("#leader-filters");
const leaderYears = document.querySelector("#leader-years");

const leaderFilterOptions = [
  { id: "all", label: "Все" },
  { id: "erp", label: "Evolve RP" },
  { id: "srp", label: "Samp-RP" },
  { id: "special", label: "Фулки и Вары" }
];

let leaders = [];
let activeLeaderFilter = "all";
let hasSelectedLeaderFilter = false;

function createLeaderElement(tag, className, text) {
  const element = document.createElement(tag);
  element.className = className;
  element.textContent = text;
  return element;
}

function isSpecialLeader(entry) {
  return entry.badges.some((badge) => badge.includes("X2 ФУЛЛКА") || badge.startsWith("BIKERS WAR"));
}

function getLeaderCounts(entries) {
  return {
    total: entries.length,
    erp: entries.filter((entry) => entry.server.startsWith("ERP ")).length,
    srp: entries.filter((entry) => entry.server.startsWith("SRP ")).length,
    fullka: entries.filter((entry) => entry.badges.includes("X2 ФУЛЛКА")).length,
    wars: entries.filter((entry) => entry.badges.some((badge) => badge.startsWith("BIKERS WAR"))).length
  };
}

function renderLeaderStats(counts) {
  const stats = [
    { value: counts.total, label: "ЧИСЛО ЛИДЕРОК" },
    { value: counts.fullka, label: "X2 ФУЛЛКА ERP" },
    { value: counts.wars, label: "BIKERS WAR" },
    { value: `${counts.srp} / ${counts.erp}`, label: "SRP / ERP" }
  ];

  const fragment = document.createDocumentFragment();
  stats.forEach((stat) => {
    const card = document.createElement("div");
    card.className = "leader-stat";
    card.append(
      createLeaderElement("strong", "leader-stat-value", String(stat.value)),
      createLeaderElement("span", "leader-stat-label", stat.label)
    );
    fragment.append(card);
  });
  leaderStats.replaceChildren(fragment);
}

function matchesLeaderFilter(entry, filter) {
  if (filter === "erp") {
    return entry.server.startsWith("ERP ");
  }
  if (filter === "srp") {
    return entry.server.startsWith("SRP ");
  }
  if (filter === "special") {
    return isSpecialLeader(entry);
  }
  return true;
}

function renderLeaderFilters(counts) {
  const countsByFilter = {
    all: counts.total,
    erp: counts.erp,
    srp: counts.srp,
    special: counts.fullka + counts.wars
  };
  const fragment = document.createDocumentFragment();

  leaderFilterOptions.forEach((option) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `leader-filter leader-filter-${option.id}`;
    button.classList.toggle("is-active", option.id === activeLeaderFilter);
    button.classList.toggle("is-custom-active", hasSelectedLeaderFilter && option.id === activeLeaderFilter);
    button.setAttribute("aria-pressed", String(option.id === activeLeaderFilter));
    button.textContent = `${option.label} (${countsByFilter[option.id]})`;
    button.addEventListener("click", () => {
      activeLeaderFilter = option.id;
      hasSelectedLeaderFilter = true;
      renderLeaderFilters(counts);
      renderLeaderYears();
    });
    fragment.append(button);
  });

  leaderFilters.replaceChildren(fragment);
}

function getBadgeClass(badge) {
  if (badge === "ACTIVE") {
    return "leader-badge-active";
  }
  if (badge === "X2 ФУЛЛКА") {
    return "leader-badge-fullka";
  }
  if (badge.startsWith("BIKERS WAR")) {
    return "leader-badge-war";
  }
  if (badge.startsWith("GMAP")) {
    return "leader-badge-gmap";
  }
  if (badge === "ANTIFULL") {
    return "leader-badge-antifull";
  }
  if (badge.startsWith("снят")) {
    return "leader-badge-inactive";
  }
  return "leader-badge-note";
}

function createLeaderEntry(entry) {
  const item = document.createElement("article");
  item.className = "leader-entry";

  const identity = document.createElement("div");
  identity.className = "leader-entry-identity";
  identity.append(
    createLeaderElement("span", "leader-number", `#${String(entry.number).padStart(2, "0")}`),
    createLeaderElement("span", "leader-name", entry.name),
    createLeaderElement("span", "leader-separator", "•"),
    createLeaderElement("span", "leader-club", entry.club)
  );

  const details = document.createElement("div");
  details.className = "leader-entry-details";
  details.append(
    createLeaderElement("span", "leader-period", entry.period),
    createLeaderElement("span", "leader-server", entry.server)
  );

  if (entry.badges.length) {
    const badges = document.createElement("div");
    badges.className = "leader-badges";
    entry.badges.forEach((badge) => {
      badges.append(createLeaderElement("span", `leader-badge ${getBadgeClass(badge)}`, badge));
    });
    details.append(badges);
  }

  item.append(identity, details);
  return item;
}

function renderLeaderYears() {
  const filteredEntries = leaders.filter((entry) => matchesLeaderFilter(entry, activeLeaderFilter));
  const years = Array.from(new Set(filteredEntries.map((entry) => entry.year))).sort((first, second) => second - first);
  const fragment = document.createDocumentFragment();

  years.forEach((year, index) => {
    const entries = filteredEntries.filter((entry) => entry.year === year);
    const group = document.createElement("details");
    group.className = "leader-year";
    group.open = index === 0;

    const summary = document.createElement("summary");
    summary.textContent = `${year} ГОД · ${entries.length} лидерок`;
    group.append(summary);

    const list = document.createElement("div");
    list.className = "leader-entries";
    entries.forEach((entry) => list.append(createLeaderEntry(entry)));
    group.append(list);
    fragment.append(group);
  });

  leaderYears.replaceChildren(fragment);
}

fetch("data/leaders.json")
  .then((response) => {
    if (!response.ok) {
      throw new Error(`Не удалось загрузить список лидерок: HTTP ${response.status}`);
    }
    return response.json();
  })
  .then((entries) => {
    if (!Array.isArray(entries)) {
      throw new TypeError("Файл лидерок должен содержать массив записей.");
    }
    leaders = entries;
    const counts = getLeaderCounts(leaders);
    renderLeaderStats(counts);
    renderLeaderFilters(counts);
    renderLeaderYears();
    document.dispatchEvent(new CustomEvent("site-leaders-loaded", { detail: leaders }));
  })
  .catch((error) => {
    console.error(error);
    leaderYears.replaceChildren(createLeaderElement("p", "leader-status", "Не удалось загрузить список лидерок."));
    document.dispatchEvent(new CustomEvent("site-leaders-error"));
  });
