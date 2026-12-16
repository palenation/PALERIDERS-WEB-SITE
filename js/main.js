const tracks = [
  "Black Sabbath - Neon Knights.mp3",
  "Black Sabbath - Sabbath Bloody Sabbath.mp3",
  "Black Sabbath - War Pigs.mp3",
  "Black Sabbath -Paranoid.mp3",
  "Black Sabbath - Iron Man.mp3",
  "Black Sabbath - N.I.B..mp3",
  "Black Sabbath - Into The World.mp3",
  "ACDC -  Back In Black.mp3",
  "Alice Cooper - Feed My Frankenstein.mp3",
  "Alice Cooper - Poison.mp3",
  "Alice Cooper - Spark in the Dark.mp3",
  "Guns'N Roses - Welcome to the jungle.mp3",
  "Kiss - Black Diamond.mp3",
  "Manowar - Return Of The Warlord.mp3",
  "Megadeth - Angryb Again.mp3",
  "Megadeth - Peace Sells.mp3",
  "Megadeth - Tornado Of Souls.mp3",
  "Metallica - Enter Sandman.mp3",
  "Misfits - From Hell They Came.mp3",
  "Misfits - Walk Among Us.mp3",
  "Motrhead - Motorhead.mp3",
  "Motrhead - Overkill.mp3"
];

function shuffleTracks(items) {
  for (let index = items.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    [items[index], items[randomIndex]] = [items[randomIndex], items[index]];
  }

  return items;
}

shuffleTracks(tracks);

const audio = document.querySelector("#audio-player");
const playButton = document.querySelector("#player-play");
const previousButton = document.querySelector("#player-prev");
const nextButton = document.querySelector("#player-next");
const seekInput = document.querySelector("#player-seek");
const volumeInput = document.querySelector("#player-volume");
const trackTitle = document.querySelector("#player-track");
const currentTimeLabel = document.querySelector("#player-current");
const durationLabel = document.querySelector("#player-duration");
const playerToggle = document.querySelector("#player-toggle");
const musicPlayer = document.querySelector(".music-player");

let currentTrack = 0;
let seeking = false;

playerToggle.addEventListener("click", () => {
  const isExpanded = playerToggle.getAttribute("aria-expanded") === "true";
  playerToggle.setAttribute("aria-expanded", String(!isExpanded));
  musicPlayer.classList.toggle("is-open", !isExpanded);
});

function formatTrackName(fileName) {
  return fileName
    .replace(/\.mp3$/i, "")
    .replace(/\s+-\s*/, " - ")
    .replace(/\s{2,}/g, " ")
    .replace(/-\s*-/g, "-");
}

function formatTime(seconds) {
  if (!Number.isFinite(seconds)) {
    return "0:00";
  }

  const minutes = Math.floor(seconds / 60);
  const remainder = Math.floor(seconds % 60);
  return `${minutes}:${remainder.toString().padStart(2, "0")}`;
}

function updateTrackMarquee() {
  const marquee = trackTitle.querySelector(".player-track-marquee");
  if (!marquee) {
    return;
  }

  const [firstCopy, secondCopy] = marquee.children;
  const copyWidth = firstCopy.getBoundingClientRect().width;
  const textWidth = copyWidth - parseFloat(getComputedStyle(firstCopy).paddingRight);
  const shouldScroll = textWidth > trackTitle.clientWidth;

  secondCopy.hidden = !shouldScroll;
  marquee.classList.toggle("is-scrolling", shouldScroll);

  if (shouldScroll) {
    marquee.style.setProperty("--marquee-duration", `${Math.max(12, copyWidth / 32)}s`);
  } else {
    marquee.style.removeProperty("--marquee-duration");
  }
}

function setTrack(index, playImmediately = false) {
  currentTrack = (index + tracks.length) % tracks.length;
  const fileName = tracks[currentTrack];

  audio.src = encodeURI(`music/${fileName}`);
  const title = formatTrackName(fileName);
  trackTitle.replaceChildren();
  const marquee = document.createElement("span");
  marquee.className = "player-track-marquee";
  const firstCopy = document.createElement("span");
  firstCopy.className = "player-track-copy";
  firstCopy.textContent = title;
  const secondCopy = document.createElement("span");
  secondCopy.className = "player-track-copy";
  secondCopy.setAttribute("aria-hidden", "true");
  secondCopy.textContent = title;
  marquee.append(firstCopy, secondCopy);
  trackTitle.append(marquee);
  updateTrackMarquee();
  seekInput.value = "0";
  currentTimeLabel.textContent = "0:00";
  durationLabel.textContent = "0:00";

  if (playImmediately) {
    audio.play().catch(() => {
      playButton.textContent = "\u25B6";
      playButton.setAttribute("aria-label", "Воспроизвести");
    });
  }
}

audio.volume = Number(volumeInput.value) / 100;
setTrack(0);
window.addEventListener("resize", updateTrackMarquee);
document.fonts.ready.then(updateTrackMarquee);

playButton.addEventListener("click", () => {
  if (audio.paused) {
    audio.play().catch(() => {});
  } else {
    audio.pause();
  }
});

previousButton.addEventListener("click", () => setTrack(currentTrack - 1, true));
nextButton.addEventListener("click", () => setTrack(currentTrack + 1, true));

volumeInput.addEventListener("input", () => {
  audio.volume = Number(volumeInput.value) / 100;
});

seekInput.addEventListener("pointerdown", () => {
  seeking = true;
});

seekInput.addEventListener("input", () => {
  if (Number.isFinite(audio.duration)) {
    const position = Number(seekInput.value) / 100;
    currentTimeLabel.textContent = formatTime(audio.duration * position);
  }
});

seekInput.addEventListener("change", () => {
  if (Number.isFinite(audio.duration)) {
    audio.currentTime = Number(seekInput.value) / 100 * audio.duration;
  }
  seeking = false;
});

audio.addEventListener("loadedmetadata", () => {
  durationLabel.textContent = formatTime(audio.duration);
});

audio.addEventListener("timeupdate", () => {
  if (!seeking && Number.isFinite(audio.duration)) {
    seekInput.value = String(Math.round(audio.currentTime / audio.duration * 100));
  }
  currentTimeLabel.textContent = formatTime(audio.currentTime);
});

audio.addEventListener("play", () => {
  playButton.textContent = "\u23F8";
  playButton.setAttribute("aria-label", "Пауза");
});

audio.addEventListener("pause", () => {
  playButton.textContent = "\u25B6";
  playButton.setAttribute("aria-label", "Воспроизвести");
});

audio.addEventListener("ended", () => {
  setTrack(currentTrack + 1, true);
});

const tabLinks = Array.from(document.querySelectorAll('.sidebar-navigation a[role="tab"]'));
const tabPanels = Array.from(document.querySelectorAll('.content-column [role="tabpanel"]'));

function activateTab(tabId) {
  const activeId = tabPanels.some((panel) => panel.id === tabId) ? tabId : "home";
  document.dispatchEvent(new CustomEvent("site-tab-changing", { detail: activeId }));

  tabLinks.forEach((link) => {
    const isActive = link.getAttribute("aria-controls") === activeId;
    if (isActive) {
      link.setAttribute("aria-current", "page");
    } else {
      link.removeAttribute("aria-current");
    }
  });

  tabPanels.forEach((panel) => {
    panel.hidden = panel.id !== activeId;
  });
}

function showContextPanel(panelId) {
  const activePanel = tabPanels.find((panel) => panel.id === panelId);
  if (!activePanel) {
    return false;
  }

  document.dispatchEvent(new CustomEvent("site-tab-changing", { detail: panelId }));
  tabLinks.forEach((link) => link.removeAttribute("aria-current"));
  tabPanels.forEach((panel) => {
    panel.hidden = panel !== activePanel;
  });
  return true;
}

window.activateSiteTab = activateTab;
window.showContextPanel = showContextPanel;

tabLinks.forEach((link) => {
  link.addEventListener("click", () => {
    activateTab(link.getAttribute("aria-controls"));
  });
});

window.addEventListener("hashchange", () => {
  activateTab(window.location.hash.slice(1));
});

activateTab(window.location.hash.slice(1));