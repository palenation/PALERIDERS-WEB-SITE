const historyContent = document.querySelector("#history-content");

function createHistoryStatus(message) {
  const status = document.createElement("p");
  status.className = "history-status";
  status.textContent = message;
  return status;
}

function getHistoryText(value) {
  return typeof value === "string" ? value.trim() : "";
}

function safeHistoryExternalUrl(value) {
  if (typeof value !== "string" || !value.trim()) {
    return null;
  }

  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.href : null;
  } catch {
    return null;
  }
}

function normalizeHistoryBlocks(blocks) {
  if (!Array.isArray(blocks)) {
    throw new TypeError("Файл истории должен содержать массив блоков.");
  }

  return blocks.map((block, index) => {
    if (!block || typeof block !== "object") {
      throw new TypeError(`Блок истории №${index + 1} имеет неверный формат.`);
    }

    if (block.type === "paragraph" || block.type === "heading") {
      if (typeof block.text !== "string") {
        throw new TypeError(`В блоке истории №${index + 1} отсутствует текст.`);
      }
      return { type: block.type, text: block.text };
    }

    if (block.type === "spoiler") {
      const summary = getHistoryText(block.summary);
      if (!summary || typeof block.text !== "string") {
        throw new TypeError(`В спойлере истории №${index + 1} отсутствует заголовок или текст.`);
      }
      return { type: "spoiler", summary, text: block.text };
    }

    if (block.type === "image") {
      const src = window.PaleRidersMedia.safeImageUrl(block.src);
      if (!src) {
        throw new TypeError(`В блоке истории №${index + 1} указан неверный путь к изображению.`);
      }
      return {
        type: "image",
        src,
        alt: getHistoryText(block.alt),
        caption: getHistoryText(block.caption)
      };
    }

    if (block.type === "youtube") {
      const videoId = window.PaleRidersYouTube.getVideoId(block.url);
      if (!videoId) {
        throw new TypeError(`В блоке истории №${index + 1} указана неверная ссылка YouTube.`);
      }
      return {
        type: "youtube",
        videoId,
        title: getHistoryText(block.title) || "Видео из истории",
        caption: getHistoryText(block.caption)
      };
    }

    if (block.type === "links") {
      if (!Array.isArray(block.items)) {
        throw new TypeError(`В блоке ссылок №${index + 1} отсутствует список ссылок.`);
      }
      const items = block.items.map((item, linkIndex) => {
        const label = getHistoryText(item && item.label);
        const url = safeHistoryExternalUrl(item && item.url);
        if (!label || !url) {
          throw new TypeError(`Ссылка №${linkIndex + 1} в блоке №${index + 1} имеет неверный формат.`);
        }
        const parsedUrl = new URL(url);
        return {
          label,
          text: getHistoryText(item.text) || `${parsedUrl.host}${parsedUrl.pathname}`,
          url
        };
      });
      return { type: "links", items };
    }

    throw new TypeError(`В блоке истории №${index + 1} указан неизвестный тип.`);
  });
}

function appendHistoryInlineText(container, text) {
  const inlinePattern = /(\*\*[^*]+\*\*|\*[^*]+\*)/g;
  let cursor = 0;
  let match;

  while ((match = inlinePattern.exec(text))) {
    container.append(document.createTextNode(text.slice(cursor, match.index)));
    const isBold = match[0].startsWith("**");
    const markerLength = isBold ? 2 : 1;
    const element = document.createElement(isBold ? "strong" : "em");
    element.textContent = match[0].slice(markerLength, -markerLength);
    container.append(element);
    cursor = match.index + match[0].length;
  }

  container.append(document.createTextNode(text.slice(cursor)));
}

function createHistoryImage(block) {
  const figure = document.createElement("figure");
  figure.className = "history-media";

  const link = document.createElement("a");
  link.className = "history-media-image-link";
  link.href = block.src;
  link.target = "_blank";
  link.rel = "noopener noreferrer";

  const image = document.createElement("img");
  image.src = block.src;
  image.alt = block.alt || block.caption || "Изображение из истории клуба";
  image.loading = "lazy";
  link.append(image);
  figure.append(link);

  if (block.caption) {
    const caption = document.createElement("figcaption");
    caption.textContent = block.caption;
    figure.append(caption);
  }

  return figure;
}

function createHistoryVideo(block) {
  const figure = document.createElement("figure");
  figure.className = "history-media";
  figure.append(window.PaleRidersYouTube.createPlayer(block.videoId, block.title));

  if (block.caption) {
    const caption = document.createElement("figcaption");
    caption.textContent = block.caption;
    figure.append(caption);
  }

  return figure;
}

function createHistoryLinks(block) {
  const list = document.createElement("ul");
  list.className = "history-social-links";

  block.items.forEach((item) => {
    const listItem = document.createElement("li");
    const label = document.createElement("strong");
    label.textContent = `${item.label}: `;

    const link = document.createElement("a");
    link.href = item.url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = item.text;

    listItem.append(label, link);
    list.append(listItem);
  });

  return list;
}

function createHistoryBlock(block) {
  if (block.type === "paragraph") {
    const videoId = window.PaleRidersYouTube.getVideoId(block.text.trim());
    if (videoId) {
      return window.PaleRidersYouTube.createPlayer(videoId, "Видео из истории");
    }

    const paragraph = document.createElement("p");
    appendHistoryInlineText(paragraph, block.text);
    return paragraph;
  }

  if (block.type === "heading") {
    const heading = document.createElement("h3");
    heading.textContent = block.text;
    return heading;
  }

  if (block.type === "spoiler") {
    const spoiler = document.createElement("details");
    spoiler.className = "history-spoiler";
    const summary = document.createElement("summary");
    summary.textContent = block.summary;
    const paragraph = document.createElement("p");
    appendHistoryInlineText(paragraph, block.text);
    spoiler.append(summary, paragraph);
    return spoiler;
  }

  if (block.type === "image") {
    return createHistoryImage(block);
  }

  if (block.type === "youtube") {
    return createHistoryVideo(block);
  }

  return createHistoryLinks(block);
}

function renderHistory(blocks) {
  const normalizedBlocks = normalizeHistoryBlocks(blocks);
  historyContent.replaceChildren(...normalizedBlocks.map(createHistoryBlock));
}

fetch("content/history.json")
  .then((response) => {
    if (!response.ok) {
      throw new Error(`Не удалось загрузить историю: HTTP ${response.status}`);
    }
    return response.json();
  })
  .then(renderHistory)
  .catch((error) => {
    console.error(error);
    historyContent.replaceChildren(createHistoryStatus("Не удалось загрузить историю."));
  });
