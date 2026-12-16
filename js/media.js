const mediaLibrary = document.querySelector("#media-library");

function createMediaStatus(message) {
  const status = document.createElement("p");
  status.className = "media-status";
  status.textContent = message;
  return status;
}

function safeMediaImageUrl(path) {
  if (typeof path !== "string" || !path.trim()) {
    return null;
  }

  try {
    const url = new URL(path, document.baseURI);
    if (
      (url.protocol !== "http:" && url.protocol !== "https:" && url.protocol !== "file:") ||
      url.origin !== window.location.origin
    ) {
      return null;
    }
    return url.href;
  } catch {
    return null;
  }
}

function getMediaText(value) {
  return typeof value === "string" ? value.trim() : "";
}

function createMediaImageCard(item) {
  const figure = document.createElement("figure");
  figure.className = "media-card media-image-card";

  const link = document.createElement("a");
  link.className = "media-image-link";
  link.href = item.src;
  link.target = "_blank";
  link.rel = "noopener noreferrer";

  const image = document.createElement("img");
  image.src = item.src;
  image.alt = item.alt || item.title || "Скриншот клуба";
  image.loading = "lazy";
  link.append(image);
  figure.append(link);

  if (item.title || item.caption) {
    const caption = document.createElement("figcaption");
    if (item.title) {
      const title = document.createElement("span");
      title.className = "media-card-title";
      title.textContent = item.title;
      caption.append(title);
    }
    if (item.caption) {
      const description = document.createElement("span");
      description.className = "media-card-caption";
      description.textContent = item.caption;
      caption.append(description);
    }
    figure.append(caption);
  }

  return figure;
}

function createMediaVideoCard(item) {
  const article = document.createElement("article");
  article.className = "media-card media-video-card";

  if (item.title) {
    const title = document.createElement("h4");
    title.className = "media-card-title";
    title.textContent = item.title;
    article.append(title);
  }

  article.append(window.PaleRidersYouTube.createPlayer(item.videoId, item.title));

  if (item.caption) {
    const caption = document.createElement("p");
    caption.className = "media-card-caption";
    caption.textContent = item.caption;
    article.append(caption);
  }

  return article;
}

function createMediaGroup(title, className, items, createCard) {
  if (!items.length) {
    return null;
  }

  const section = document.createElement("section");
  section.className = "media-group";
  const heading = document.createElement("h3");
  heading.className = "media-group-title";
  heading.textContent = title;

  const grid = document.createElement("div");
  grid.className = `media-grid ${className}`;
  items.forEach((item) => grid.append(createCard(item)));
  section.append(heading, grid);
  return section;
}

function normalizeMediaItems(items) {
  if (!Array.isArray(items)) {
    throw new TypeError("Файл медиатеки должен содержать массив записей.");
  }

  return items.map((item, index) => {
    if (!item || typeof item !== "object") {
      throw new TypeError(`Запись медиатеки №${index + 1} имеет неверный формат.`);
    }

    const title = getMediaText(item.title);
    const caption = getMediaText(item.caption);
    if (item.type === "image") {
      const src = safeMediaImageUrl(item.src);
      if (!src) {
        throw new TypeError(`У записи медиатеки №${index + 1} указан неверный путь к изображению.`);
      }
      return {
        type: "image",
        src,
        title,
        caption,
        alt: getMediaText(item.alt)
      };
    }

    if (item.type === "youtube") {
      const videoId = window.PaleRidersYouTube.getVideoId(item.url);
      if (!videoId) {
        throw new TypeError(`У записи медиатеки №${index + 1} указана неверная ссылка YouTube.`);
      }
      return { type: "youtube", videoId, title, caption };
    }

    throw new TypeError(`У записи медиатеки №${index + 1} неизвестный тип.`);
  });
}

function renderMedia(items) {
  const entries = normalizeMediaItems(items);
  const screenshots = entries.filter((item) => item.type === "image");
  const videos = entries.filter((item) => item.type === "youtube");
  const groups = [
    createMediaGroup("Скриншоты", "media-screenshot-grid", screenshots, createMediaImageCard),
    createMediaGroup("Видео", "media-video-grid", videos, createMediaVideoCard)
  ].filter(Boolean);

  if (!groups.length) {
    mediaLibrary.replaceChildren(createMediaStatus("Медиатека пока пуста."));
    return;
  }

  mediaLibrary.replaceChildren(...groups);
}

document.addEventListener("site-tab-changing", (event) => {
  if (event.detail !== "media") {
    window.PaleRidersYouTube.resetPlayers(mediaLibrary);
  }
});

fetch("content/media.json")
  .then((response) => {
    if (!response.ok) {
      throw new Error(`Не удалось загрузить медиатеку: HTTP ${response.status}`);
    }
    return response.json();
  })
  .then(renderMedia)
  .catch((error) => {
    console.error(error);
    mediaLibrary.replaceChildren(createMediaStatus("Не удалось загрузить медиатеку."));
  });
