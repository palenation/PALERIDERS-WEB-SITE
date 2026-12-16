const desktopNewsList = document.querySelector("#desktop-news-list");
const mobileNewsList = document.querySelector("#mobile-news-list");
const desktopNewsFeed = document.querySelector("#desktop-news-feed");
const mobileNewsFeed = document.querySelector("#mobile-news-feed");
const newsSearchInputs = [
  document.querySelector("#desktop-news-search"),
  document.querySelector("#mobile-news-search")
];
const mobileNewsPanel = document.querySelector("#news");
const inlineNewsArticle = document.querySelector("#news-inline-article");
const newsDialog = document.querySelector("#news-dialog");
const newsDialogContent = document.querySelector("#news-dialog-content");
const newsDialogClose = document.querySelector(".news-dialog-close");
let previousPanelId = null;
let newsArticles = [];
let newsSearchTerm = "";
let newsLoaded = false;

function createNewsStatus(message) {
  const status = document.createElement("p");
  status.className = "news-status";
  status.textContent = message;
  return status;
}

function setNewsStatus(message) {
  [desktopNewsList, mobileNewsList].forEach((list) => {
    list.replaceChildren(createNewsStatus(message));
  });
}

function safeMediaUrl(path) {
  if (typeof path !== "string" || !path.trim()) {
    return null;
  }

  try {
    const url = new URL(path, document.baseURI);
    if (
      (url.protocol !== "http:" && url.protocol !== "https:") ||
      url.origin !== window.location.origin
    ) {
      return null;
    }
    return url.href;
  } catch {
    return null;
  }
}

function safeExternalUrl(path) {
  if (typeof path !== "string" || !path.trim()) {
    return null;
  }

  try {
    const url = new URL(path);
    return url.protocol === "https:" ? url.href : null;
  } catch {
    return null;
  }
}

function formatNewsDate(value) {
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat("ru-RU", {
    day: "numeric",
    month: "long",
    year: "numeric"
  }).format(date);
}

function getLocalDateValue() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function createNewsNewBadge(value) {
  if (value !== getLocalDateValue()) {
    return null;
  }

  const badge = document.createElement("span");
  badge.className = "news-new-badge";
  badge.textContent = "Новое";
  return badge;
}

function createNewsDate(value, className) {
  const date = document.createElement("time");
  date.className = className;
  date.dateTime = value;
  date.textContent = formatNewsDate(value);
  return date;
}

function createNewsCard(article, list) {
  const card = document.createElement("button");
  card.type = "button";
  card.className = "news-card";
  card.setAttribute("aria-label", `Открыть новость: ${article.title}`);

  const imageUrl = safeMediaUrl(article.cover);
  if (imageUrl) {
    const image = document.createElement("img");
    image.className = "news-card-image";
    image.src = imageUrl;
    image.alt = "";
    image.loading = "lazy";
    card.append(image);
  } else {
    const placeholder = document.createElement("span");
    placeholder.className = "news-card-image-placeholder";
    placeholder.setAttribute("aria-hidden", "true");
    card.append(placeholder);
  }

  const copy = document.createElement("span");
  copy.className = "news-card-copy";
  const meta = document.createElement("span");
  meta.className = "news-card-meta";
  meta.append(createNewsDate(article.date, ""));
  const badge = createNewsNewBadge(article.date);
  if (badge) {
    meta.append(badge);
  }
  copy.append(meta);

  const title = document.createElement("span");
  title.className = "news-card-title";
  title.textContent = article.title;
  copy.append(title);

  if (article.summary) {
    const summary = document.createElement("span");
    summary.className = "news-card-summary";
    summary.textContent = article.summary;
    copy.append(summary);
  }

  card.append(copy);
  card.addEventListener("click", () => openInlineNewsArticle(article, list));
  return card;
}

function appendNewsParagraphs(container, text, articleTitle) {
  const videoIds = new Set();
  const paragraphs = typeof text === "string"
    ? text.split(/\n\s*\n/).map((paragraph) => paragraph.trim()).filter(Boolean)
    : [];

  paragraphs.forEach((paragraph) => {
    const urlPattern = /https?:\/\/[^\s<>"']+/g;
    let cursor = 0;
    let hasVideo = false;
    let match;

    while ((match = urlPattern.exec(paragraph))) {
      const videoUrl = match[0].replace(/[),.!?;:]+$/, "");
      const videoId = getYouTubeVideoId(videoUrl);
      if (!videoId) {
        continue;
      }

      const precedingText = paragraph.slice(cursor, match.index).trim();
      if (precedingText) {
        const element = document.createElement("p");
        element.textContent = precedingText;
        container.append(element);
      }

      container.append(createNewsVideoPlayer(videoId, articleTitle));
      videoIds.add(videoId);
      cursor = match.index + match[0].length;
      hasVideo = true;
    }

    if (!hasVideo) {
      const element = document.createElement("p");
      element.textContent = paragraph;
      container.append(element);
      return;
    }

    const remainingText = paragraph.slice(cursor).trim();
    if (remainingText && !/^[),.!?;:]+$/.test(remainingText)) {
      const element = document.createElement("p");
      element.textContent = remainingText;
      container.append(element);
    }
  });

  return videoIds;
}

function getYouTubeVideoId(value) {
  if (typeof value !== "string" || !value.trim()) {
    return null;
  }

  try {
    const url = new URL(value);
    if (url.protocol !== "https:") {
      return null;
    }

    const host = url.hostname.toLowerCase();
    let videoId = null;
    if (host === "youtu.be") {
      videoId = url.pathname.split("/").filter(Boolean)[0];
    } else if (
      host === "youtube.com" ||
      host === "www.youtube.com" ||
      host === "m.youtube.com" ||
      host === "music.youtube.com" ||
      host === "youtube-nocookie.com" ||
      host === "www.youtube-nocookie.com"
    ) {
      if (url.pathname === "/watch") {
        videoId = url.searchParams.get("v");
      } else {
        const pathMatch = url.pathname.match(/^\/(?:embed|shorts|live)\/([^/]+)/);
        videoId = pathMatch ? pathMatch[1] : null;
      }
    }

    return /^[A-Za-z0-9_-]{11}$/.test(videoId || "") ? videoId : null;
  } catch {
    return null;
  }
}

function createNewsVideoPlayer(videoId, title) {
  const videoTitle = typeof title === "string" && title.trim()
    ? title
    : "Видео из новости";
  const player = document.createElement("div");
  player.className = "news-video-player";

  const preview = document.createElement("button");
  preview.type = "button";
  preview.className = "news-video-preview";
  preview.setAttribute("aria-label", `Воспроизвести видео: ${videoTitle}`);

  const thumbnail = document.createElement("img");
  thumbnail.src = `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
  thumbnail.alt = "";
  thumbnail.loading = "lazy";
  preview.append(thumbnail);

  const playIcon = document.createElement("span");
  playIcon.className = "news-video-play-icon";
  playIcon.setAttribute("aria-hidden", "true");
  playIcon.textContent = "▶";
  preview.append(playIcon);

  preview.addEventListener("click", () => {
    const iframe = document.createElement("iframe");
    iframe.src = `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0`;
    iframe.title = videoTitle;
    iframe.loading = "lazy";
    iframe.referrerPolicy = "strict-origin-when-cross-origin";
    iframe.allow = "autoplay; encrypted-media; picture-in-picture";
    iframe.allowFullscreen = true;
    player.replaceChildren(iframe);
  });

  player.append(preview);
  return player;
}

function createNewsIconButton(label, pathData, onClick) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "news-icon-button";
    button.setAttribute("aria-label", label);
    button.title = label;

    const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    icon.classList.add("news-icon");
    icon.setAttribute("viewBox", "0 0 24 24");
    icon.setAttribute("aria-hidden", "true");
    icon.setAttribute("focusable", "false");

    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", pathData);
    icon.append(path);
    button.append(icon);
    button.addEventListener("click", onClick);
    return button;
}

function createNewsArticle(article, isInline = false) {
  const articleElement = document.createElement("article");
  articleElement.className = "news-article";

  if (isInline) {
    const actions = document.createElement("div");
    actions.className = "news-inline-actions";

    const expandButton = createNewsIconButton(
      "Открыть на весь экран",
      "M8 3H4a1 1 0 0 0-1 1v4 M16 3h4a1 1 0 0 1 1 1v4 M21 16v4a1 1 0 0 1-1 1h-4 M8 21H4a1 1 0 0 1-1-1v-4",
      () => openNewsDialog(article)
    );
    const closeButton = createNewsIconButton(
      "Закрыть новость",
      "M5 5 19 19M19 5 5 19",
      () => closeInlineNewsArticle()
    );

    actions.append(expandButton, closeButton);
    articleElement.append(actions);
  }

  const title = document.createElement("h2");
  title.id = isInline ? "news-inline-article-title" : "news-dialog-title";
  title.textContent = article.title;
  const meta = document.createElement("div");
  meta.className = "news-article-meta";
  meta.append(createNewsDate(article.date, ""));
  const badge = createNewsNewBadge(article.date);
  if (badge) {
    meta.append(badge);
  }
  articleElement.append(title, meta);

  if (article.summary) {
    const summary = document.createElement("p");
    summary.className = "news-article-summary";
    summary.textContent = article.summary;
    articleElement.append(summary);
  }

  const coverUrl = safeMediaUrl(article.cover);
  if (coverUrl) {
    const cover = document.createElement("img");
    cover.className = "news-article-cover";
    cover.src = coverUrl;
    cover.alt = article.title;
    articleElement.append(cover);
  }

  const body = document.createElement("div");
  body.className = "news-article-body";
  const bodyVideoIds = appendNewsParagraphs(body, article.body, article.title);
  articleElement.append(body);

  const galleryImages = Array.isArray(article.images) ? article.images : [];
  const galleryItems = galleryImages
    .map((item) => ({
      src: safeMediaUrl(item && item.src),
      alt: typeof (item && item.alt) === "string" ? item.alt : "",
      caption: typeof (item && item.caption) === "string" ? item.caption : ""
    }))
    .filter((item) => item.src);

  if (galleryItems.length) {
    const gallery = document.createElement("div");
    gallery.className = "news-gallery";
    galleryItems.forEach((item) => {
      const figure = document.createElement("figure");
      const image = document.createElement("img");
      image.src = item.src;
      image.alt = item.alt;
      image.loading = "lazy";
      figure.append(image);
      if (item.caption) {
        const caption = document.createElement("figcaption");
        caption.textContent = item.caption;
        figure.append(caption);
      }
      gallery.append(figure);
    });
    articleElement.append(gallery);
  }

  const links = Array.isArray(article.links) ? article.links : [];
  const validLinks = links
    .map((item) => ({
      label: typeof (item && item.label) === "string" ? item.label.trim() : "",
      url: safeExternalUrl(item && item.url),
      videoId: getYouTubeVideoId(item && item.url)
    }))
    .filter((item) => item.label && item.url);

  const videoLinks = [];
  const textLinks = [];
  const seenVideoIds = new Set(bodyVideoIds);
  validLinks.forEach((item) => {
    if (item.videoId) {
      if (!seenVideoIds.has(item.videoId)) {
        videoLinks.push(item);
        seenVideoIds.add(item.videoId);
      }
    } else {
      textLinks.push(item);
    }
  });

  if (videoLinks.length || textLinks.length) {
    const linksSection = document.createElement("section");
    linksSection.className = "news-article-links";
    const heading = document.createElement("h3");
    heading.textContent = "Новость на других платформах";
    linksSection.append(heading);

    videoLinks.forEach((item) => {
      linksSection.append(createNewsVideoPlayer(item.videoId, item.label));
    });

    if (textLinks.length) {
      const list = document.createElement("ul");
      textLinks.forEach((item) => {
        const listItem = document.createElement("li");
        const link = document.createElement("a");
        link.href = item.url;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.textContent = item.label;
        listItem.append(link);
        list.append(listItem);
      });
      linksSection.append(list);
    }

    articleElement.append(linksSection);
  }

  return articleElement;
}

function openInlineNewsArticle(article, sourceList) {
  const articleAlreadyOpen = !inlineNewsArticle.hidden;
  if (!articleAlreadyOpen) {
    if (sourceList === mobileNewsList) {
      previousPanelId = "news";
    } else {
      const activePanel = document.querySelector(".content-column [role='tabpanel']:not([hidden])");
      previousPanelId = activePanel && activePanel.id !== "news" ? activePanel.id : "home";
      if (!window.showContextPanel("news")) {
        previousPanelId = null;
        return;
      }
    }
  }

  mobileNewsFeed.hidden = true;
  inlineNewsArticle.replaceChildren(createNewsArticle(article, true));
  inlineNewsArticle.hidden = false;
  mobileNewsPanel.classList.add("is-article-open");
  mobileNewsPanel.setAttribute("aria-label", `Новость: ${article.title}`);
}

function closeInlineNewsArticle(restorePreviousPanel = true) {
  if (inlineNewsArticle.hidden) {
    return;
  }

  inlineNewsArticle.hidden = true;
  inlineNewsArticle.replaceChildren();
  mobileNewsFeed.hidden = false;
  mobileNewsPanel.classList.remove("is-article-open");
  mobileNewsPanel.setAttribute("aria-label", "Новости");

  const panelToRestore = previousPanelId;
  previousPanelId = null;
  if (restorePreviousPanel && panelToRestore && panelToRestore !== "news") {
    window.activateSiteTab(panelToRestore);
  }
}

function openNewsDialog(article) {
  newsDialogContent.replaceChildren(createNewsArticle(article));
  newsDialog.setAttribute("aria-labelledby", "news-dialog-title");
  newsDialog.showModal();
  newsDialog.scrollTop = 0;
}

function getNewsSearchText(article) {
  const imageText = Array.isArray(article.images)
    ? article.images.flatMap((image) => [image && image.alt, image && image.caption])
    : [];
  const linkText = Array.isArray(article.links)
    ? article.links.map((link) => link && link.label)
    : [];

  return [article.title, article.summary, article.body, article.date, ...imageText, ...linkText]
    .filter((value) => typeof value === "string")
    .join(" ")
    .toLocaleLowerCase("ru-RU");
}

function renderNews(articles = newsArticles) {
  newsArticles = articles;
  const publishedArticles = articles
    .filter((article) => article && article.published === true)
    .sort((first, second) => new Date(second.date) - new Date(first.date));

  if (!publishedArticles.length) {
    setNewsStatus("Пока новостей нет.");
    return;
  }

  const visibleArticles = newsSearchTerm
    ? publishedArticles.filter((article) => getNewsSearchText(article).includes(newsSearchTerm))
    : publishedArticles;

  if (!visibleArticles.length) {
    setNewsStatus("По этому запросу ничего не найдено.");
    return;
  }

  [desktopNewsList, mobileNewsList].forEach((list) => {
    list.replaceChildren(...visibleArticles.map((article) => createNewsCard(article, list)));
  });
}

newsSearchInputs.forEach((input) => {
  input.addEventListener("input", () => {
    newsSearchTerm = input.value.trim().toLocaleLowerCase("ru-RU");
    newsSearchInputs.forEach((searchInput) => {
      if (searchInput !== input) {
        searchInput.value = input.value;
      }
    });
    if (newsLoaded) {
      renderNews();
    }
  });
});

document.addEventListener("site-tab-changing", () => {
  closeInlineNewsArticle(false);
});

newsDialogClose.addEventListener("click", () => newsDialog.close());
newsDialog.addEventListener("click", (event) => {
  if (event.target === newsDialog) {
    newsDialog.close();
  }
});
newsDialog.addEventListener("close", () => {
  newsDialogContent.replaceChildren();
});

fetch("content/news.json")
  .then((response) => {
    if (!response.ok) {
      throw new Error(`Не удалось загрузить новости: HTTP ${response.status}`);
    }
    return response.json();
  })
  .then((articles) => {
    if (!Array.isArray(articles)) {
      throw new TypeError("Файл новостей должен содержать массив статей.");
    }
    newsLoaded = true;
    renderNews(articles);
  })
  .catch((error) => {
    console.error(error);
    setNewsStatus("Не удалось загрузить новости. Попробуйте обновить страницу позже.");
  });
