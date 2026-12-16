const membersLeadership = document.querySelector("#members-leadership");
const membersRoster = document.querySelector("#members-roster");

const memberFlagIcons = {
  russia: "https://cdn.discordapp.com/emojis/1219913852993409084.webp?size=44",
  belarus: "https://cdn.discordapp.com/emojis/1219913919393566761.webp?size=44",
  jenya: "https://cdn.discordapp.com/emojis/1187233508926689420.webp?size=44",
  ukraine: "https://cdn.discordapp.com/emojis/1219913897860141056.webp?size=44",
  imperial_russian: "https://cdn.discordapp.com/emojis/1219915623392608297.webp?size=44",
  poland: "https://cdn.discordapp.com/emojis/1267839004632678410.webp?size=44",
  germany: "https://cdn.discordapp.com/emojis/1221546459464339637.webp?size=44",
  newconfederate: "https://cdn.discordapp.com/emojis/1252609974383673446.webp?size=44",
  kz_flag: "https://cdn.discordapp.com/emojis/1252609123196076163.webp?size=44",
  italy: "https://cdn.discordapp.com/emojis/1547986877452390400.webp?size=44"
};
const silverCrossIcon = "https://cdn.discordapp.com/emojis/1219951474214305802.webp?size=44";

const hierarchyGroupDetails = [
  {
    key: "president",
    title: "PRESIDENT",
    description: "Нынешний президент мотоклуба и глава состава.",
    single: true
  },
  {
    key: "officers",
    title: "OFFICERS",
    description: "Офицеры, заместители, ответственные непосредственно за управление мотоклубом."
  },
  {
    key: "founders",
    title: "FOUNDERS (FIRST 6)",
    description: "Основатели мотоклуба, могут занимать должности в клубе, а могут и остаться на ролях пожизненных членов клуба."
  },
  {
    key: "chaplains",
    title: "CHAPLAINS (Капеллан)",
    description: "Инициативно сформированная группа офицеров-капелланов, отвечающая за обеспечение скриптами и безопасностью."
  }
];

const rosterGroupDetails = [
  {
    key: "lifetimeMembers",
    title: "LIFETIME MEMBERS",
    description: "Пожизненные члены мотоклуба, заслужившие нашивки своим вкладом в деятельность клуба на всю жизнь."
  },
  {
    key: "fullpatchMembers",
    title: "FULLPATCH MEMBERS",
    description: "Члены мотоклуба, заслужившие право быть бледным всадником, основной боевой состав."
  }
];

function createMemberElement(tag, className, text) {
  const element = document.createElement(tag);
  element.className = className;
  element.textContent = text;
  return element;
}

function loadMemberConfig(path) {
  return fetch(path).then((response) => {
    if (!response.ok) {
      throw new Error(`Не удалось загрузить ${path}: HTTP ${response.status}`);
    }
    return response.json();
  });
}

function createMemberItem(member) {
  const iconUrl = memberFlagIcons[member.flag];
  if (!iconUrl) {
    throw new Error(`Неизвестный флаг для участника «${member.nickname}»: ${member.flag}`);
  }

  const item = document.createElement("li");
  item.className = "member-item";

  const flag = document.createElement("img");
  flag.className = "member-flag";
  flag.src = iconUrl;
  flag.alt = "";
  flag.loading = "lazy";
  flag.decoding = "async";

  item.append(flag, createMemberElement("span", "member-nickname", member.nickname));
  if (member.position) {
    item.append(createMemberElement("span", "member-position", `(${member.position})`));
  }
  if (member.note) {
    item.append(createMemberElement("span", "member-note", `[${member.note}]`));
  }

  return item;
}

function createMemberGroup(title, description, members) {
  if (!Array.isArray(members)) {
    throw new TypeError(`Список участников «${title}» должен быть массивом.`);
  }

  const group = document.createElement("article");
  group.className = "member-group";

  const heading = document.createElement("h4");
  heading.className = "member-group-heading";
  const emblem = document.createElement("img");
  emblem.className = "member-emblem";
  emblem.src = silverCrossIcon;
  emblem.alt = "";
  emblem.loading = "lazy";
  emblem.decoding = "async";
  heading.append(emblem, createMemberElement("span", "member-group-title", title));

  const summary = createMemberElement("p", "member-group-description", description);
  const list = document.createElement("ul");
  list.className = "member-list";
  members.forEach((member) => list.append(createMemberItem(member)));

  group.append(heading, summary, list);
  return group;
}

function renderMemberGroups(container, details, data) {
  const fragment = document.createDocumentFragment();
  details.forEach((group) => {
    const members = group.single ? [data[group.key]] : data[group.key];
    if (members.some((member) => !member || !member.nickname)) {
      throw new TypeError(`В списке «${group.title}» есть запись без ника.`);
    }
    fragment.append(createMemberGroup(group.title, group.description, members));
  });
  container.replaceChildren(fragment);
}

function renderFinalMember(container, member) {
  if (!member || !member.nickname) {
    throw new TypeError("Не задан участник для отдельного отображения.");
  }

  const list = document.createElement("ul");
  list.className = "member-list member-final-list";
  list.append(createMemberItem(member));
  container.append(list);
}

Promise.all([loadMemberConfig("data/hierarchy.json"), loadMemberConfig("data/members.json")])
  .then(([hierarchy, roster]) => {
    renderMemberGroups(membersLeadership, hierarchyGroupDetails, hierarchy);
    renderMemberGroups(membersRoster, rosterGroupDetails, roster);
    renderFinalMember(membersRoster, roster.specialMember);
  })
  .catch((error) => {
    console.error("Не удалось отобразить состав мотоклуба.", error);
    const status = "Не удалось загрузить список состава.";
    membersLeadership.replaceChildren(createMemberElement("p", "members-status", status));
    membersRoster.replaceChildren(createMemberElement("p", "members-status", status));
  });
