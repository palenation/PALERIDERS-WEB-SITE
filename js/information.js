const currentLeaders = document.querySelector("#current-leaders");
const restCard = document.querySelector("#rest-card");
const restList = document.querySelector("#rest-list");
const projectServerRows = Array.from(document.querySelectorAll(".information-project-server"));

let leaderDataLoaded = false;
let leaderDataFailed = false;
let hasActiveLeader = false;
let restConfig = null;
let restConfigLoaded = false;
let restConfigFailed = false;

function createInformationElement(tag, className, text) {
  const element = document.createElement(tag);
  element.className = className;
  element.textContent = text;
  return element;
}

function formatLeaderPeriod(period) {
  const normalizedPeriod = period.trim();
  if (normalizedPeriod.includes("по н.в.")) {
    return normalizedPeriod.replace("по н.в.", "по настоящее время");
  }
  if (normalizedPeriod.toLocaleLowerCase("ru").includes("настоящее время")) {
    return normalizedPeriod;
  }
  return `${normalizedPeriod} — по настоящее время`;
}

function updateProjectStatuses(activeServers, unavailable = false) {
  projectServerRows.forEach((row) => {
    const status = row.querySelector(".project-server-state");
    status.classList.remove("is-active", "is-inactive", "is-unavailable");

    if (unavailable) {
      status.classList.add("is-unavailable");
      status.textContent = "НЕТ ДАННЫХ";
      return;
    }

    const isActive = activeServers.has(row.dataset.server);
    status.classList.add(isActive ? "is-active" : "is-inactive");
    status.textContent = isActive ? "АКТИВНО" : "НЕАКТИВНО";
  });
}

function renderCurrentLeader(entries) {
  if (!Array.isArray(entries)) {
    throw new TypeError("Список лидерок должен быть массивом.");
  }

  const activeEntries = entries.filter((entry) => Array.isArray(entry.badges) && entry.badges.includes("ACTIVE"));
  updateProjectStatuses(new Set(activeEntries.map((entry) => entry.server).filter(Boolean)));
  if (!activeEntries.length) {
    currentLeaders.replaceChildren(createInformationElement("p", "information-status", "Активный лидер не указан."));
    return false;
  }

  const fragment = document.createDocumentFragment();
  activeEntries.forEach((entry) => {
    if (!entry.name || !entry.period || !entry.server || !Number.isFinite(entry.number)) {
      throw new TypeError("В записи ACTIVE отсутствуют ник, номер, сервер или период лидерства.");
    }

    const item = document.createElement("article");
    item.className = "current-leader-entry";
    item.append(
      createInformationElement(
        "p",
        "current-leader-name",
        `${entry.name} (#${String(entry.number).padStart(2, "0")})`
      ),
      createInformationElement(
        "p",
        "current-leader-details",
        `${entry.server} · ${formatLeaderPeriod(entry.period)}`
      )
    );
    fragment.append(item);
  });
  currentLeaders.replaceChildren(fragment);
  return true;
}

function renderRestInformation(config) {
  if (!config || typeof config.message !== "string" || !Array.isArray(config.members)) {
    throw new TypeError("Конфиг отдыха должен содержать message и массив members.");
  }

  const fragment = document.createDocumentFragment();
  fragment.append(createInformationElement("p", "information-status", config.message));

  config.members.forEach((member) => {
    if (!member.nickname) {
      throw new TypeError("В записи отдыха отсутствует ник.");
    }

    const item = document.createElement("article");
    item.className = "rest-member";
    const details = [];
    if (member.startDate) {
      details.push(`с ${member.startDate}`);
    }
    if (member.returnDate) {
      details.push(`по ${member.returnDate}`);
    }

    item.append(createInformationElement("strong", "rest-member-name", member.nickname));
    if (details.length) {
      item.append(createInformationElement("span", "rest-member-period", details.join(" — ")));
    }
    if (member.note) {
      item.append(createInformationElement("span", "rest-member-note", member.note));
    }
    fragment.append(item);
  });
  restList.replaceChildren(fragment);
}

function updateRestCard() {
  if (!leaderDataLoaded || leaderDataFailed || hasActiveLeader) {
    restCard.hidden = true;
    return;
  }

  restCard.hidden = false;
  if (!restConfigLoaded) {
    restList.replaceChildren(createInformationElement("p", "information-status", "Загрузка информации об отдыхе…"));
    return;
  }
  if (restConfigFailed) {
    restList.replaceChildren(
      createInformationElement("p", "information-status", "Не удалось загрузить информацию об отдыхе.")
    );
    return;
  }

  try {
    renderRestInformation(restConfig);
  } catch (error) {
    console.error("Не удалось отобразить информацию об отдыхе.", error);
    restList.replaceChildren(
      createInformationElement("p", "information-status", "Не удалось загрузить информацию об отдыхе.")
    );
  }
}

document.addEventListener("site-leaders-loaded", (event) => {
  leaderDataLoaded = true;
  try {
    hasActiveLeader = renderCurrentLeader(event.detail);
  } catch (error) {
    console.error("Не удалось обновить информацию об активных лидерках.", error);
    leaderDataFailed = true;
    currentLeaders.replaceChildren(
      createInformationElement("p", "information-status", "Не удалось загрузить данные о лидерках.")
    );
    updateProjectStatuses(new Set(), true);
  }
  updateRestCard();
});

document.addEventListener("site-leaders-error", () => {
  leaderDataLoaded = true;
  leaderDataFailed = true;
  currentLeaders.replaceChildren(
    createInformationElement("p", "information-status", "Не удалось загрузить данные о лидерках.")
  );
  updateProjectStatuses(new Set(), true);
  updateRestCard();
});

fetch("data/rest.json")
  .then((response) => {
    if (!response.ok) {
      throw new Error(`Не удалось загрузить data/rest.json: HTTP ${response.status}`);
    }
    return response.json();
  })
  .then((config) => {
    restConfig = config;
    restConfigLoaded = true;
    updateRestCard();
  })
  .catch((error) => {
    console.error("Не удалось загрузить информацию об отдыхе.", error);
    restConfigFailed = true;
    restConfigLoaded = true;
    updateRestCard();
  });
