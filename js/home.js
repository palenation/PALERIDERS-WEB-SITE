const homeWelcome = document.querySelector("#home-welcome");
const homeLogo = document.querySelector("#home-logo");
const homeTagline = document.querySelector("#home-tagline");
const homeTextContent = document.querySelector("#home-text-content");
const homeContactsHeading = document.querySelector("#home-contacts-heading");
const homeOfficers = document.querySelector("#home-officers");
const homeProjectServerRows = Array.from(document.querySelectorAll(".information-project-server"));

function getHomeText(value, fieldName) {
  if (typeof value !== "string" || !value.trim()) {
    throw new TypeError(`В конфиге главной не заполнено поле «${fieldName}».`);
  }
  return value.trim();
}

function getHomeImageUrl(path, fieldName) {
  const text = getHomeText(path, fieldName);
  try {
    const url = new URL(text, document.baseURI);
    if (
      !["http:", "https:", "file:"].includes(url.protocol) ||
      url.origin !== window.location.origin
    ) {
      throw new TypeError();
    }
    return url.href;
  } catch {
    throw new TypeError(`В конфиге главной указан неверный путь в поле «${fieldName}».`);
  }
}

function getHomeProfileUrl(value, fieldName) {
  if (value === undefined || value === null || value === "") {
    return null;
  }

  if (typeof value !== "string") {
    throw new TypeError(`В конфиге главной указана неверная ссылка в поле «${fieldName}».`);
  }

  try {
    const url = new URL(value);
    if (url.protocol !== "https:") {
      throw new TypeError();
    }
    return url.href;
  } catch {
    throw new TypeError(`В конфиге главной указана неверная ссылка в поле «${fieldName}».`);
  }
}

function normalizeOfficer(officer, tierName, index) {
  if (!officer || typeof officer !== "object" || Array.isArray(officer)) {
    throw new TypeError(`Запись офицера ${tierName} №${index + 1} имеет неверный формат.`);
  }

  const fieldPrefix = `officers.${tierName}[${index}]`;
  return {
    image: getHomeImageUrl(officer.image, `${fieldPrefix}.image`),
    imageText: getHomeText(officer.imageText, `${fieldPrefix}.imageText`),
    imageAlt: typeof officer.imageAlt === "string" ? officer.imageAlt.trim() : "",
    role: typeof officer.role === "string" ? officer.role.trim() : "",
    href: getHomeProfileUrl(officer.href, `${fieldPrefix}.href`)
  };
}

function normalizeServerPriorities(priorities) {
  if (!priorities || typeof priorities !== "object" || Array.isArray(priorities)) {
    throw new TypeError("В конфиге главной serverPriorities должен быть объектом.");
  }

  const knownServers = new Set(homeProjectServerRows.map((row) => row.dataset.server));
  Object.keys(priorities).forEach((server) => {
    if (!knownServers.has(server)) {
      throw new TypeError(`В конфиге главной указан неизвестный сервер «${server}».`);
    }
  });

  return homeProjectServerRows.reduce((result, row) => {
    const server = row.dataset.server;
    const serverPriorities = priorities[server] === undefined ? [] : priorities[server];
    if (!Array.isArray(serverPriorities) || serverPriorities.length > 2) {
      throw new TypeError(`Для сервера «${server}» можно задать не более двух приоритетов-массивом.`);
    }
    result[server] = serverPriorities.map((priority, index) =>
      getHomeText(priority, `serverPriorities.${server}[${index}]`));
    return result;
  }, {});
}

function createOfficerCard(officer, tierClass) {
  const card = document.createElement(officer.href ? "a" : "article");
  card.className = `home-contact-card home-contact-card--${tierClass}`;
  if (officer.href) {
    card.href = officer.href;
    card.target = "_blank";
    card.rel = "noopener noreferrer";
  }

  const image = document.createElement("img");
  image.src = officer.image;
  image.alt = officer.imageAlt || officer.imageText;
  image.loading = "lazy";
  card.append(image);

  const name = document.createElement("span");
  name.className = "home-contact-name";
  name.textContent = officer.imageText;
  card.append(name);

  if (officer.role) {
    const role = document.createElement("span");
    role.className = "home-contact-role";
    role.textContent = officer.role;
    card.append(role);
  }

  return card;
}

function createOfficerTier(title, className, officers) {
  if (!officers.length) {
    return null;
  }

  const section = document.createElement("section");
  section.className = "home-officer-tier";
  if (title) {
    const heading = document.createElement("h4");
    heading.className = "home-contact-group-title";
    heading.textContent = title;
    section.append(heading);
  }

  const grid = document.createElement("div");
  grid.className = `home-contact-grid home-contact-grid-${className}`;
  officers.forEach((officer) => grid.append(createOfficerCard(officer, className)));
  section.append(grid);
  return section;
}

function normalizeHomeConfig(config) {
  if (!config || typeof config !== "object" || Array.isArray(config)) {
    throw new TypeError("Файл конфигурации главной страницы имеет неверный формат.");
  }

  const officers = config.officers;
  if (!officers || typeof officers !== "object" || Array.isArray(officers)) {
    throw new TypeError("В конфиге главной отсутствует список офицеров.");
  }
  if (!config.logo || typeof config.logo !== "object" || Array.isArray(config.logo)) {
    throw new TypeError("В конфиге главной отсутствует описание логотипа.");
  }
  if (!Array.isArray(officers.leadership) || !Array.isArray(officers.otherOfficers)) {
    throw new TypeError("Списки руководства и остальных офицеров должны быть массивами.");
  }
  if (!Array.isArray(config.recruitmentParagraphs) || !Array.isArray(config.criteria)) {
    throw new TypeError("Тексты главной страницы должны быть заданы массивами.");
  }

  return {
    welcome: getHomeText(config.welcome, "welcome"),
    logo: {
      src: getHomeImageUrl(config.logo.src, "logo.src"),
      alt: getHomeText(config.logo.alt, "logo.alt")
    },
    tagline: getHomeText(config.tagline, "tagline"),
    recruitmentParagraphs: config.recruitmentParagraphs.map((text, index) =>
      getHomeText(text, `recruitmentParagraphs[${index}]`)),
    criteriaTitle: getHomeText(config.criteriaTitle, "criteriaTitle"),
    criteriaIntro: getHomeText(config.criteriaIntro, "criteriaIntro"),
    criteria: config.criteria.map((text, index) => getHomeText(text, `criteria[${index}]`)),
    contactsTitle: getHomeText(config.contactsTitle, "contactsTitle"),
    serverPriorities: normalizeServerPriorities(config.serverPriorities),
    officers: {
      president: normalizeOfficer(officers.president, "president", 0),
      leadershipTitle: getHomeText(officers.leadershipTitle, "officers.leadershipTitle"),
      leadership: officers.leadership.map((officer, index) =>
        normalizeOfficer(officer, "leadership", index)),
      officersTitle: getHomeText(officers.officersTitle, "officers.officersTitle"),
      otherOfficers: officers.otherOfficers.map((officer, index) =>
        normalizeOfficer(officer, "otherOfficers", index))
    }
  };
}

function renderServerPriorities(config) {
  homeProjectServerRows.forEach((row) => {
    const container = row.querySelector(".home-server-priorities");
    if (!container) {
      throw new Error(`В разметке отсутствует блок приоритетов сервера «${row.dataset.server}».`);
    }

    const badges = config.serverPriorities[row.dataset.server].map((priority) => {
      const badge = document.createElement("span");
      badge.className = "project-status home-server-priority";
      badge.setAttribute("role", "listitem");
      badge.textContent = priority;
      return badge;
    });
    row.classList.toggle("has-server-priorities", badges.length > 0);
    container.replaceChildren(...badges);
  });
}

function renderHomeText(config) {
  homeWelcome.textContent = config.welcome;
  homeLogo.src = config.logo.src;
  homeLogo.alt = config.logo.alt;
  homeLogo.hidden = false;
  homeTagline.textContent = config.tagline;

  const content = config.recruitmentParagraphs.map((text) => {
    const paragraph = document.createElement("p");
    paragraph.textContent = text;
    return paragraph;
  });
  const heading = document.createElement("h3");
  heading.id = "home-criteria-heading";
  heading.textContent = config.criteriaTitle;
  content.push(heading);

  const intro = document.createElement("p");
  intro.textContent = config.criteriaIntro;
  content.push(intro);

  const list = document.createElement("ul");
  list.className = "home-criteria-list";
  config.criteria.forEach((text) => {
    const item = document.createElement("li");
    item.textContent = text;
    list.append(item);
  });
  content.push(list);
  homeTextContent.replaceChildren(...content);
}

function renderHomeOfficers(config) {
  homeContactsHeading.textContent = config.contactsTitle;
  const president = createOfficerTier("", "president", [config.officers.president]);
  const leadership = createOfficerTier(
    config.officers.leadershipTitle,
    "leadership",
    config.officers.leadership
  );
  const others = createOfficerTier(
    config.officers.officersTitle,
    "officers",
    config.officers.otherOfficers
  );
  homeOfficers.replaceChildren(...[president, leadership, others].filter(Boolean));
}

fetch("content/home.json")
  .then((response) => {
    if (!response.ok) {
      throw new Error(`Не удалось загрузить конфиг главной: HTTP ${response.status}`);
    }
    return response.json();
  })
  .then(normalizeHomeConfig)
  .then((config) => {
    renderHomeText(config);
    renderServerPriorities(config);
    renderHomeOfficers(config);
  })
  .catch((error) => {
    console.error(error);
    const status = document.createElement("p");
    status.className = "information-status";
    status.textContent = "Не удалось загрузить текст главной страницы и список офицеров.";
    homeTextContent.replaceChildren(status.cloneNode(true));
    homeOfficers.replaceChildren(status);
  });
