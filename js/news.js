const desktopNewsList = document.querySelector("#desktop-news-list");
const mobileNewsList = document.querySelector("#mobile-news-list");
const newsDialog = document.querySelector("#news-dialog");
const newsDialogContent = document.querySelector("#news-dialog-content");
const newsDialogClose = document.querySelector(".news-dialog-close");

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

function createNewsDate(value, className) {
  const date = document.createElement("time");
  date.className = className;
  date.dateTime = value;
  date.textContent = formatNewsDate(value);
  return date;
}

function createNewsCard(article) {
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
  copy.append(createNewsDate(article.date, ""));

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
  card.addEventListener("click", () => openNewsArticle(article));
  return card;
}

function appendNewsParagraphs(container, text) {
  text
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean)
    .forEach((paragraph) => {
      const element = document.createElement("p");
      element.textContent = paragraph;
      container.append(element);
    });
}

function openNewsArticle(article) {
  const articleElement = document.createElement("article");
  articleElement.className = "news-article";

  const title = document.createElement("h2");
  title.id = "news-dialog-title";
  title.textContent = article.title;
  articleElement.append(title, createNewsDate(article.date, ""));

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
  appendNewsParagraphs(body, article.body);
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
      url: safeExternalUrl(item && item.url)
    }))
    .filter((item) => item.label && item.url);

  if (validLinks.length) {
    const linksSection = document.createElement("section");
    linksSection.className = "news-article-links";
    const heading = document.createElement("h3");
    heading.textContent = "Новость на других платформах";
    const list = document.createElement("ul");
    validLinks.forEach((item) => {
      const listItem = document.createElement("li");
      const link = document.createElement("a");
      link.href = item.url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = item.label;
      listItem.append(link);
      list.append(listItem);
    });
    linksSection.append(heading, list);
    articleElement.append(linksSection);
  }

  newsDialogContent.replaceChildren(articleElement);
  newsDialog.setAttribute("aria-labelledby", "news-dialog-title");
  newsDialog.showModal();
  newsDialog.scrollTop = 0;
}

function renderNews(articles) {
  const visibleArticles = articles
    .filter((article) => article && article.published === true)
    .sort((first, second) => new Date(second.date) - new Date(first.date));

  if (!visibleArticles.length) {
    setNewsStatus("Пока новостей нет.");
    return;
  }

  [desktopNewsList, mobileNewsList].forEach((list) => {
    list.replaceChildren(...visibleArticles.map(createNewsCard));
  });
}

newsDialogClose.addEventListener("click", () => newsDialog.close());
newsDialog.addEventListener("click", (event) => {
  if (event.target === newsDialog) {
    newsDialog.close();
  }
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
    renderNews(articles);
  })
  .catch((error) => {
    console.error(error);
    setNewsStatus("Не удалось загрузить новости. Попробуйте обновить страницу позже.");
  });
