"use strict";

const slides = Array.from(document.querySelectorAll(".slide"));
const progressFill = document.querySelector("#progress-fill");
const slideCount = document.querySelector("#slide-count");
const slideTime = document.querySelector("#slide-time");
const notesDialog = document.querySelector("#notes-dialog");
const notesTitle = document.querySelector("#notes-title");
const notesTime = document.querySelector("#notes-time");
const notesBody = document.querySelector("#notes-body");
const help = document.querySelector("#help");
const presenterButton = document.querySelector("#presenter");
const params = new URLSearchParams(window.location.search);
const isMirror = params.get("mirror") === "1";

let currentIndex = 0;
let helpTimer;
let presenterWindow = null;

if (isMirror) document.body.classList.add("mirror-mode");

function indexFromHash() {
  const match = window.location.hash.match(/^#\/?(\d+)$/);
  if (!match) return 0;
  return Math.min(Math.max(Number(match[1]) - 1, 0), slides.length - 1);
}

function currentSlide() {
  return slides[currentIndex];
}

function fragmentsFor(slide) {
  return Array.from(slide.querySelectorAll("[data-fragment]"));
}

function revealNext() {
  const nextFragment = fragmentsFor(currentSlide()).find(
    (fragment) => !fragment.classList.contains("revealed"),
  );
  if (!nextFragment) return false;
  nextFragment.classList.add("revealed");
  syncPresenter();
  return true;
}

function hidePrevious() {
  const revealed = fragmentsFor(currentSlide()).filter((fragment) =>
    fragment.classList.contains("revealed"),
  );
  const previousFragment = revealed.at(-1);
  if (!previousFragment) return false;
  previousFragment.classList.remove("revealed");
  syncPresenter();
  return true;
}

function revealAll(slide) {
  fragmentsFor(slide).forEach((fragment) => fragment.classList.add("revealed"));
}

function resetFragments(slide) {
  fragmentsFor(slide).forEach((fragment) => fragment.classList.remove("revealed"));
}

function updateNotes() {
  const slide = currentSlide();
  const notes = slide.querySelector(".speaker-notes");
  notesTitle.textContent = slide.dataset.title || `Slide ${currentIndex + 1}`;
  notesTime.textContent = slide.dataset.time || "—";
  notesBody.innerHTML = notes ? notes.innerHTML : "<p>No notes for this slide.</p>";
}

function updateChrome() {
  const number = currentIndex + 1;
  progressFill.style.width = `${(number / slides.length) * 100}%`;
  slideCount.textContent = `${String(number).padStart(2, "0")} / ${String(slides.length).padStart(2, "0")}`;
  slideTime.textContent = currentSlide().dataset.time || "—";
  document.title = `${currentSlide().dataset.title} | Gemini Live + Twilio TAC`;
  updateNotes();
  syncPresenter();
}

function deckState() {
  const slide = currentSlide();
  const fragments = fragmentsFor(slide);
  const notes = slide.querySelector(".speaker-notes");
  const nextIndex = Math.min(currentIndex + 1, slides.length - 1);
  return {
    index: currentIndex,
    slideCount: slides.length,
    title: slide.dataset.title || `Slide ${currentIndex + 1}`,
    time: slide.dataset.time || "—",
    revealedCount: fragments.filter((fragment) =>
      fragment.classList.contains("revealed"),
    ).length,
    totalFragments: fragments.length,
    notesHtml: notes ? notes.innerHTML : "<p>No notes for this slide.</p>",
    nextIndex,
    nextTitle: slides[nextIndex].dataset.title || `Slide ${nextIndex + 1}`,
  };
}

function syncPresenter() {
  if (isMirror || !presenterWindow || presenterWindow.closed) return;
  presenterWindow.postMessage({ type: "deck-state", state: deckState() }, "*");
}

function openPresenterView() {
  if (presenterWindow && !presenterWindow.closed) {
    presenterWindow.focus();
    syncPresenter();
    return;
  }

  const presenterUrl = new URL("presenter.html", window.location.href);
  presenterUrl.hash = "";
  presenterWindow = window.open(
    presenterUrl.href,
    "gemini-live-presenter",
    "popup,width=1440,height=900",
  );
  if (!presenterWindow) {
    window.alert("Allow pop-ups for this page, then press P again.");
  }
}

function applyMirrorState(state) {
  if (!state || !Number.isInteger(state.index)) return;
  showSlide(state.index, state.index >= currentIndex ? 1 : -1, { updateHash: false });
  const visibleCount = Math.max(0, Number(state.revealedCount) || 0);
  fragmentsFor(currentSlide()).forEach((fragment, index) => {
    fragment.classList.toggle("revealed", index < visibleCount);
  });
}

function showSlide(index, direction = 1, { updateHash = true } = {}) {
  const nextIndex = Math.min(Math.max(index, 0), slides.length - 1);
  if (nextIndex === currentIndex && currentSlide().classList.contains("active")) {
    updateChrome();
    return;
  }

  slides.forEach((slide) => slide.classList.remove("active", "backwards"));
  currentIndex = nextIndex;
  const slide = currentSlide();
  if (direction < 0) slide.classList.add("backwards");
  slide.classList.add("active");
  resetFragments(slide);
  updateChrome();

  if (updateHash) history.replaceState(null, "", `#/${currentIndex + 1}`);
}

function next() {
  if (document.body.classList.contains("overview")) return;
  if (revealNext()) return;
  showSlide(currentIndex + 1, 1);
}

function previous() {
  if (document.body.classList.contains("overview")) return;
  if (hidePrevious()) return;
  if (currentIndex === 0) return;
  showSlide(currentIndex - 1, -1);
  revealAll(currentSlide());
  syncPresenter();
}

function toggleNotes() {
  if (notesDialog.open) {
    notesDialog.close();
  } else {
    updateNotes();
    notesDialog.showModal();
  }
}

async function toggleFullscreen() {
  if (document.fullscreenElement) {
    await document.exitFullscreen();
  } else {
    await document.documentElement.requestFullscreen();
  }
}

function toggleOverview(force) {
  const shouldOpen = force ?? !document.body.classList.contains("overview");
  document.body.classList.toggle("overview", shouldOpen);
  if (shouldOpen) {
    slides.forEach(revealAll);
    currentSlide().scrollIntoView({ block: "center", behavior: "smooth" });
  } else {
    slides.forEach((slide, index) => {
      slide.classList.toggle("active", index === currentIndex);
      if (index !== currentIndex) resetFragments(slide);
    });
    window.scrollTo(0, 0);
  }
}

function showHelp() {
  window.clearTimeout(helpTimer);
  help.classList.add("visible");
  helpTimer = window.setTimeout(() => help.classList.remove("visible"), 3200);
}

document.querySelector("#next").addEventListener("click", next);
document.querySelector("#previous").addEventListener("click", previous);
document.querySelector("#notes").addEventListener("click", toggleNotes);
document.querySelector("#close-notes").addEventListener("click", () => notesDialog.close());
document.querySelector("#fullscreen").addEventListener("click", toggleFullscreen);
document.querySelector("#overview").addEventListener("click", () => toggleOverview());
presenterButton.addEventListener("click", openPresenterView);

slides.forEach((slide, index) => {
  slide.addEventListener("click", () => {
    if (document.body.classList.contains("overview")) {
      currentIndex = index;
      toggleOverview(false);
      showSlide(index, 1);
    }
  });
});

window.addEventListener("hashchange", () => {
  if (isMirror) return;
  const index = indexFromHash();
  showSlide(index, index >= currentIndex ? 1 : -1, { updateHash: false });
});

window.addEventListener("message", (event) => {
  const message = event.data;
  if (!message || typeof message !== "object") return;

  if (isMirror && message.type === "mirror-state" && event.source === window.parent) {
    applyMirrorState(message.state);
    return;
  }

  if (message.type === "presenter-ready") {
    presenterWindow = event.source;
    syncPresenter();
    return;
  }

  if (message.type !== "deck-command" || event.source !== presenterWindow) return;
  if (message.command === "next") next();
  else if (message.command === "previous") previous();
  else if (message.command === "first") showSlide(0, -1);
  else if (message.command === "last") showSlide(slides.length - 1, 1);
});

window.addEventListener("keydown", (event) => {
  if (isMirror) return;
  if (notesDialog.open) {
    if (event.key.toLowerCase() === "n") {
      event.preventDefault();
      notesDialog.close();
    }
    return;
  }

  const key = event.key.toLowerCase();
  if (["arrowright", "arrowdown", " ", "pagedown", "enter"].includes(key)) {
    event.preventDefault();
    next();
  } else if (["arrowleft", "arrowup", "pageup", "backspace"].includes(key)) {
    event.preventDefault();
    previous();
  } else if (key === "home") {
    event.preventDefault();
    showSlide(0, -1);
  } else if (key === "end") {
    event.preventDefault();
    showSlide(slides.length - 1, 1);
  } else if (key === "n") {
    event.preventDefault();
    toggleNotes();
  } else if (key === "f") {
    event.preventDefault();
    toggleFullscreen();
  } else if (key === "o") {
    event.preventDefault();
    toggleOverview();
  } else if (key === "p") {
    event.preventDefault();
    openPresenterView();
  } else if (key === "?" || key === "h") {
    event.preventDefault();
    showHelp();
  }
});

let touchStartX = 0;
window.addEventListener("touchstart", (event) => {
  touchStartX = event.changedTouches[0].clientX;
}, { passive: true });
window.addEventListener("touchend", (event) => {
  if (isMirror) return;
  const delta = event.changedTouches[0].clientX - touchStartX;
  if (Math.abs(delta) < 60) return;
  if (delta < 0) next();
  else previous();
}, { passive: true });

currentIndex = indexFromHash();
slides.forEach((slide, index) => slide.classList.toggle("active", index === currentIndex));
if (!window.location.hash) history.replaceState(null, "", `#/${currentIndex + 1}`);
updateChrome();
if (!isMirror) window.setTimeout(showHelp, 650);
