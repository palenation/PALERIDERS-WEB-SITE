(function () {
  function getVideoId(value) {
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

  function createPreview(videoId, title) {
    const preview = document.createElement("button");
    preview.type = "button";
    preview.className = "youtube-video-preview";
    preview.setAttribute("aria-label", `Воспроизвести видео: ${title}`);

    const thumbnail = document.createElement("img");
    thumbnail.src = `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
    thumbnail.alt = "";
    thumbnail.loading = "lazy";
    preview.append(thumbnail);

    const playIcon = document.createElement("span");
    playIcon.className = "youtube-video-play-icon";
    playIcon.setAttribute("aria-hidden", "true");
    playIcon.textContent = "▶";
    preview.append(playIcon);

    return preview;
  }

  function createPlayer(videoId, title) {
    if (!/^[A-Za-z0-9_-]{11}$/.test(videoId || "")) {
      throw new TypeError("Недопустимый идентификатор видео YouTube.");
    }

    const videoTitle = typeof title === "string" && title.trim()
      ? title
      : "Видео с YouTube";
    const player = document.createElement("div");
    player.className = "youtube-video-player";
    player.dataset.videoId = videoId;
    player.dataset.videoTitle = videoTitle;
    player.append(createPreview(videoId, videoTitle));

    player.addEventListener("click", (event) => {
      if (!event.target.closest(".youtube-video-preview")) {
        return;
      }

      const iframe = document.createElement("iframe");
      iframe.src = `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0`;
      iframe.title = videoTitle;
      iframe.loading = "lazy";
      iframe.referrerPolicy = "strict-origin-when-cross-origin";
      iframe.allow = "autoplay; encrypted-media; picture-in-picture";
      iframe.allowFullscreen = true;
      player.replaceChildren(iframe);
    });

    return player;
  }

  function resetPlayer(player) {
    player.replaceChildren(createPreview(player.dataset.videoId, player.dataset.videoTitle));
  }

  document.addEventListener("site-tab-changing", (event) => {
    document.querySelectorAll(".youtube-video-player iframe").forEach((iframe) => {
      const player = iframe.closest(".youtube-video-player");
      const panel = player.closest(".content-column [role='tabpanel']");
      if (panel && panel.id !== event.detail) {
        resetPlayer(player);
      }
    });
  });

  window.PaleRidersYouTube = Object.freeze({
    getVideoId,
    createPlayer
  });
})();
