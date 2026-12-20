const pluginList = document.querySelector("#plugin-list");
const pluginGalleries = [];

function createPluginStatus(message) {
  const status = document.createElement("p");
  status.className = "plugin-status";
  status.textContent = message;
  return status;
}

function getPluginText(value, fieldName, allowEmpty = false) {
  if (typeof value !== "string" || (!allowEmpty && !value.trim())) {
    throw new TypeError(`В конфиге плагинов некорректно заполнено поле «${fieldName}».`);
  }
  return value.trim();
}

function getPluginImageUrl(value, fieldName) {
  const text = getPluginText(value, fieldName);
  const imageUrl = window.PaleRidersMedia.safeImageUrl(text);
  if (!imageUrl) {
    throw new TypeError(`В конфиге плагинов указан неверный путь к изображению в поле «${fieldName}».`);
  }
  return imageUrl;
}

function getPluginExternalUrl(value, fieldName) {
  if (typeof value !== "string" || !value.trim()) {
    throw new TypeError(`В конфиге плагинов отсутствует ссылка в поле «${fieldName}».`);
  }

  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password) {
      throw new TypeError();
    }
    return url.href;
  } catch {
    throw new TypeError(`В конфиге плагинов указана неверная ссылка в поле «${fieldName}».`);
  }
}

function normalizePluginResources(resources, pluginIndex) {
  if (resources === undefined) {
    return [];
  }
  if (!Array.isArray(resources)) {
    throw new TypeError(`Ссылки плагина №${pluginIndex + 1} должны быть массивом.`);
  }

  return resources.map((resource, index) => {
    const fieldPrefix = `plugins[${pluginIndex}].resources[${index}]`;
    if (!resource || typeof resource !== "object" || Array.isArray(resource)) {
      throw new TypeError(`Ссылка плагина №${pluginIndex + 1} имеет неверный формат.`);
    }
    if (resource.type !== "download" && resource.type !== "dependency") {
      throw new TypeError(`У ссылки плагина №${pluginIndex + 1} неизвестный тип.`);
    }
    return {
      type: resource.type,
      label: getPluginText(resource.label, `${fieldPrefix}.label`),
      url: getPluginExternalUrl(resource.url, `${fieldPrefix}.url`)
    };
  });
}

function normalizePluginData(plugin, index, allowScreenshotPlaceholders = false) {
  if (!plugin || typeof plugin !== "object" || Array.isArray(plugin)) {
    throw new TypeError(`Запись плагина №${index + 1} имеет неверный формат.`);
  }

  const fieldPrefix = `plugins[${index}]`;
  if (!Array.isArray(plugin.screenshots)) {
    throw new TypeError(`У плагина №${index + 1} список скриншотов должен быть массивом.`);
  }
  const commands = plugin.commands === undefined ? [] : plugin.commands;
  if (!Array.isArray(commands)) {
    throw new TypeError(`Список команд плагина №${index + 1} должен быть массивом.`);
  }
  const installation = plugin.installation === undefined ? [] : plugin.installation;
  if (!Array.isArray(installation)) {
    throw new TypeError(`Инструкция по установке плагина №${index + 1} должна быть массивом.`);
  }
  if (!Array.isArray(plugin.authors) || !plugin.authors.length) {
    throw new TypeError(`У плагина №${index + 1} должен быть указан хотя бы один автор.`);
  }

  return {
    title: getPluginText(plugin.title, `${fieldPrefix}.title`),
    description: getPluginText(plugin.description, `${fieldPrefix}.description`, true),
    authors: plugin.authors.map((author, authorIndex) =>
      getPluginText(author, `${fieldPrefix}.authors[${authorIndex}]`)),
    screenshots: plugin.screenshots.map((screenshot, screenshotIndex) => {
      const screenshotData = typeof screenshot === "string"
        ? { src: screenshot, alt: "" }
        : screenshot;
      if (!screenshotData || typeof screenshotData !== "object" || Array.isArray(screenshotData)) {
        throw new TypeError(`Скриншот №${screenshotIndex + 1} плагина №${index + 1} имеет неверный формат.`);
      }
      if (allowScreenshotPlaceholders && typeof screenshotData.placeholder === "string") {
        return {
          placeholder: getPluginText(
            screenshotData.placeholder,
            `${fieldPrefix}.screenshots[${screenshotIndex}].placeholder`
          ),
          alt: typeof screenshotData.alt === "string" ? screenshotData.alt.trim() : ""
        };
      }
      return {
        src: getPluginImageUrl(
          screenshotData.src,
          `${fieldPrefix}.screenshots[${screenshotIndex}].src`
        ),
        alt: typeof screenshotData.alt === "string" ? screenshotData.alt.trim() : ""
      };
    }),
    commands: commands.map((command, commandIndex) =>
      getPluginText(command, `${fieldPrefix}.commands[${commandIndex}]`)),
    commandsTitle: typeof plugin.commandsTitle === "string" && plugin.commandsTitle.trim()
      ? plugin.commandsTitle.trim()
      : "Команды",
    installation: installation.map((step, stepIndex) =>
      getPluginText(step, `${fieldPrefix}.installation[${stepIndex}]`)),
    installationTitle: typeof plugin.installationTitle === "string" && plugin.installationTitle.trim()
      ? plugin.installationTitle.trim()
      : "Инструкция по установке",
    resources: normalizePluginResources(plugin.resources, index)
  };
}

function normalizePlugins(plugins) {
  if (!Array.isArray(plugins)) {
    throw new TypeError("Файл плагинов должен содержать массив записей.");
  }

  return plugins.map((plugin, index) => {
    if (plugin && plugin.type === "template") {
      if (!plugin.example || typeof plugin.example !== "object" || Array.isArray(plugin.example)) {
        throw new TypeError(`Пример плагина №${index + 1} имеет неверный формат.`);
      }
      return {
        type: "template",
        title: getPluginText(plugin.title, `plugins[${index}].title`),
        example: normalizePluginData(plugin.example, index, true)
      };
    }
    return {
      type: "plugin",
      ...normalizePluginData(plugin, index)
    };
  });
}

function updateThumbnailControls(viewport, previous, next) {
  const canScroll = viewport.scrollWidth > viewport.clientWidth + 1;
  previous.disabled = !canScroll || viewport.scrollLeft <= 1;
  next.disabled = !canScroll ||
    viewport.scrollLeft + viewport.clientWidth >= viewport.scrollWidth - 1;
}

function createPluginGallery(plugin) {
  const gallery = document.createElement("section");
  gallery.className = "plugin-gallery";
  gallery.setAttribute("aria-label", `Скриншоты: ${plugin.title}`);

  if (!plugin.screenshots.length) {
    gallery.append(createPluginStatus("Скриншоты пока не добавлены."));
    return gallery;
  }

  const viewer = document.createElement("div");
  viewer.className = "plugin-gallery-viewer";

  const previous = document.createElement("button");
  previous.type = "button";
  previous.className = "plugin-gallery-arrow";
  previous.setAttribute("aria-label", `Предыдущий скриншот: ${plugin.title}`);
  previous.textContent = "‹";

  const frame = document.createElement("div");
  frame.className = "plugin-gallery-frame";

  const next = document.createElement("button");
  next.type = "button";
  next.className = "plugin-gallery-arrow";
  next.setAttribute("aria-label", `Следующий скриншот: ${plugin.title}`);
  next.textContent = "›";
  viewer.append(previous, frame, next);

  const counter = document.createElement("p");
  counter.className = "plugin-gallery-counter";
  counter.setAttribute("aria-live", "polite");

  const thumbnails = document.createElement("div");
  thumbnails.className = "plugin-thumbnails";
  const previousThumbnails = document.createElement("button");
  previousThumbnails.type = "button";
  previousThumbnails.className = "plugin-thumbnail-arrow";
  previousThumbnails.setAttribute("aria-label", "Прокрутить миниатюры назад");
  previousThumbnails.textContent = "‹";
  const thumbnailViewport = document.createElement("div");
  thumbnailViewport.className = "plugin-thumbnail-viewport";
  const thumbnailTrack = document.createElement("div");
  thumbnailTrack.className = "plugin-thumbnail-track";
  thumbnailViewport.append(thumbnailTrack);
  const nextThumbnails = document.createElement("button");
  nextThumbnails.type = "button";
  nextThumbnails.className = "plugin-thumbnail-arrow";
  nextThumbnails.setAttribute("aria-label", "Прокрутить миниатюры вперёд");
  nextThumbnails.textContent = "›";
  thumbnails.append(previousThumbnails, thumbnailViewport, nextThumbnails);

  let activeIndex = 0;
  const thumbnailButtons = plugin.screenshots.map((screenshot, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "plugin-thumbnail";
    button.setAttribute("aria-label", `Показать скриншот ${index + 1}: ${plugin.title}`);
    button.setAttribute("aria-pressed", "false");

    if (screenshot.src) {
      const thumbnail = document.createElement("img");
      thumbnail.src = screenshot.src;
      thumbnail.alt = screenshot.alt || "";
      thumbnail.loading = "lazy";
      button.append(thumbnail);
    } else {
      const placeholder = document.createElement("span");
      placeholder.className = "plugin-thumbnail-placeholder";
      placeholder.textContent = String(index + 1);
      button.append(placeholder);
    }
    button.addEventListener("click", () => setActive(index, true));
    thumbnailTrack.append(button);
    return button;
  });

  function refreshThumbnailControls() {
    updateThumbnailControls(thumbnailViewport, previousThumbnails, nextThumbnails);
  }

  function setActive(index, revealThumbnail = false) {
    activeIndex = (index + plugin.screenshots.length) % plugin.screenshots.length;
    const screenshot = plugin.screenshots[activeIndex];
    if (screenshot.src) {
      const image = document.createElement("img");
      image.className = "plugin-gallery-image";
      image.src = screenshot.src;
      image.alt = screenshot.alt || `${plugin.title} — скриншот ${activeIndex + 1}`;
      image.loading = "lazy";
      frame.replaceChildren(image);
    } else {
      const placeholder = document.createElement("div");
      placeholder.className = "plugin-gallery-placeholder";
      const label = document.createElement("span");
      label.textContent = screenshot.placeholder;
      const note = document.createElement("small");
      note.textContent = "Замените заглушку на путь к скриншоту в plugins.json";
      placeholder.append(label, note);
      frame.replaceChildren(placeholder);
    }
    counter.textContent = `${activeIndex + 1} / ${plugin.screenshots.length}`;

    thumbnailButtons.forEach((button, buttonIndex) => {
      const isActive = buttonIndex === activeIndex;
      button.classList.toggle("is-active", isActive);
      button.setAttribute("aria-pressed", String(isActive));
    });

    if (revealThumbnail) {
      thumbnailButtons[activeIndex].scrollIntoView({
        block: "nearest",
        inline: "nearest",
        behavior: "smooth"
      });
    }
    refreshThumbnailControls();
  }

  previous.addEventListener("click", () => setActive(activeIndex - 1, true));
  next.addEventListener("click", () => setActive(activeIndex + 1, true));
  previousThumbnails.addEventListener("click", () => {
    thumbnailViewport.scrollBy({ left: -thumbnailViewport.clientWidth * 0.8, behavior: "smooth" });
  });
  nextThumbnails.addEventListener("click", () => {
    thumbnailViewport.scrollBy({ left: thumbnailViewport.clientWidth * 0.8, behavior: "smooth" });
  });
  thumbnailViewport.addEventListener("scroll", refreshThumbnailControls);

  previous.disabled = plugin.screenshots.length < 2;
  next.disabled = plugin.screenshots.length < 2;
  gallery.append(viewer, counter, thumbnails);
  setActive(0);
  pluginGalleries.push(refreshThumbnailControls);
  return gallery;
}

function createPluginCard(plugin, showTitle = true) {
  const card = document.createElement("article");
  card.className = "plugin-card";

  if (showTitle) {
    const title = document.createElement("h3");
    title.className = "plugin-title";
    title.textContent = plugin.title;
    card.append(title);
  }
  card.append(createPluginGallery(plugin));

  if (plugin.description) {
    const description = document.createElement("p");
    description.className = "plugin-description";
    description.textContent = plugin.description;
    card.append(description);
  }

  if (plugin.commands.length) {
    const commands = document.createElement("details");
    commands.className = "plugin-commands";
    const summary = document.createElement("summary");
    summary.textContent = plugin.commandsTitle;
    const list = document.createElement("ul");
    plugin.commands.forEach((command) => {
      const item = document.createElement("li");
      const code = document.createElement("code");
      code.textContent = command;
      item.append(code);
      list.append(item);
    });
    commands.append(summary, list);
    card.append(commands);
  }

  if (plugin.installation.length) {
    const installation = document.createElement("details");
    installation.className = "plugin-installation";
    const summary = document.createElement("summary");
    summary.textContent = plugin.installationTitle;
    const steps = document.createElement("ol");
    plugin.installation.forEach((step) => {
      const item = document.createElement("li");
      item.textContent = step;
      steps.append(item);
    });
    installation.append(summary, steps);
    card.append(installation);
  }

  if (plugin.resources.length) {
    const resources = document.createElement("section");
    resources.className = "plugin-resources";
    const heading = document.createElement("h4");
    heading.textContent = "Ссылки для скачивания";
    const list = document.createElement("ul");

    plugin.resources.forEach((resource) => {
      const item = document.createElement("li");
      const link = document.createElement("a");
      link.className = `plugin-resource-link plugin-resource-link--${resource.type}`;
      link.href = resource.url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";

      const kind = document.createElement("span");
      kind.className = "plugin-resource-kind";
      kind.textContent = resource.type === "dependency" ? "Зависимость" : "Скачать";
      const label = document.createElement("span");
      label.className = "plugin-resource-label";
      label.textContent = resource.label;
      link.append(kind, label);
      item.append(link);
      list.append(item);
    });

    resources.append(heading, list);
    card.append(resources);
  }

  const authors = document.createElement("p");
  authors.className = "plugin-authors";
  authors.textContent = `authors: ${plugin.authors.join(", ")}`;
  card.append(authors);

  return card;
}

function createPluginSpoiler(plugin, title = plugin.title) {
  const spoiler = document.createElement("details");
  spoiler.className = "plugin-spoiler";
  const summary = document.createElement("summary");
  summary.textContent = title;
  spoiler.append(summary, createPluginCard(plugin, false));
  return spoiler;
}

function createPluginTemplate(entry) {
  return createPluginSpoiler(entry.example, entry.title);
}

function renderPlugins(plugins) {
  const normalizedPlugins = normalizePlugins(plugins);
  pluginGalleries.length = 0;
  if (!normalizedPlugins.length) {
    pluginList.replaceChildren(createPluginStatus("Плагины пока не добавлены."));
    return;
  }

  const entries = normalizedPlugins.map((entry) => (
    entry.type === "template" ? createPluginTemplate(entry) : createPluginSpoiler(entry)
  ));
  if (!normalizedPlugins.some((entry) => entry.type !== "template")) {
    entries.push(createPluginStatus("Плагины пока не добавлены."));
  }
  pluginList.replaceChildren(...entries);
  window.requestAnimationFrame(() => {
    pluginGalleries.forEach((refreshControls) => refreshControls());
  });
}

document.addEventListener("site-tab-changing", (event) => {
  if (event.detail === "mods") {
    window.requestAnimationFrame(() => {
      pluginGalleries.forEach((refreshControls) => refreshControls());
    });
  }
});
window.addEventListener("resize", () => {
  pluginGalleries.forEach((refreshControls) => refreshControls());
});

fetch("content/plugins.json")
  .then((response) => {
    if (!response.ok) {
      throw new Error(`Не удалось загрузить список плагинов: HTTP ${response.status}`);
    }
    return response.json();
  })
  .then(renderPlugins)
  .catch((error) => {
    console.error(error);
    pluginList.replaceChildren(createPluginStatus("Не удалось загрузить список плагинов."));
  });
