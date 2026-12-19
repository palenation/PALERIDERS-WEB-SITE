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

window.PaleRidersMedia = Object.freeze({
  safeImageUrl: safeMediaImageUrl
});

function getMediaText(value) {
  return typeof value === "string" ? value.trim() : "";
}

function createMediaCard(item) {
  const article = document.createElement("article");
  article.className = `media-card media-${item.type}-card`;

  const type = document.createElement("h3");
  type.className = "media-item-type";
  type.textContent = item.type === "photo" ? "Фото" : "Видео";
  article.append(type);

  if (item.type === "photo") {
    const link = document.createElement("a");
    link.className = "media-image-link";
    link.href = item.content;
    link.target = "_blank";
    link.rel = "noopener noreferrer";

    const image = document.createElement("img");
    image.src = item.content;
    image.alt = item.alt || item.title || "Фото клуба";
    image.loading = "lazy";
    link.append(image);
    article.append(link);
  } else {
    article.append(window.PaleRidersYouTube.createPlayer(item.videoId, item.title));
  }

  if (item.title || item.caption) {
    const details = document.createElement("div");
    details.className = "media-card-details";
    if (item.title) {
      const title = document.createElement("h4");
      title.className = "media-card-title";
      title.textContent = item.title;
      details.append(title);
    }
    if (item.caption) {
      const caption = document.createElement("p");
      caption.className = "media-card-caption";
      caption.textContent = item.caption;
      details.append(caption);
    }
    article.append(details);
  }

  return article;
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
    if (item.type === "photo") {
      const content = safeMediaImageUrl(item.content);
      const mediaDirectory = new URL("images/media/", document.baseURI).pathname;
      if (!content || !new URL(content).pathname.startsWith(mediaDirectory)) {
        throw new TypeError(`У записи медиатеки №${index + 1} указан неверный путь к изображению.`);
      }
      return {
        type: "photo",
        content,
        title,
        caption,
        alt: getMediaText(item.alt)
      };
    }

    if (item.type === "video") {
      const videoId = window.PaleRidersYouTube.getVideoId(item.content);
      if (!videoId) {
        throw new TypeError(`У записи медиатеки №${index + 1} указана неверная ссылка YouTube.`);
      }
      return { type: "video", videoId, title, caption };
    }

    throw new TypeError(`У записи медиатеки №${index + 1} неизвестный тип.`);
  });
}

function renderMedia(items) {
  const entries = normalizeMediaItems(items);
  if (!entries.length) {
    mediaLibrary.replaceChildren(createMediaStatus("Медиатека пока пуста."));
    return;
  }

  mediaLibrary.replaceChildren(...entries.map(createMediaCard));
}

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
