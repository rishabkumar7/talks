"use strict";

const currentFrame = document.querySelector("#current-frame");
const nextFrame = document.querySelector("#next-frame");
const connectionStatus = document.querySelector("#connection-status");
const slideCount = document.querySelector("#slide-count");
const nextTitle = document.querySelector("#next-title");
const slideTitle = document.querySelector("#slide-title");
const plannedTime = document.querySelector("#planned-time");
const fragmentCount = document.querySelector("#fragment-count");
const notesBody = document.querySelector("#notes-body");
const timer = document.querySelector("#timer");

let latestState = null;
let timerStartedAt = Date.now();

function frameUrl(index) {
  const url = new URL("index.html", window.location.href);
  url.searchParams.set("mirror", "1");
  url.hash = `/${index + 1}`;
  return url.href;
}

currentFrame.src = frameUrl(0);
nextFrame.src = frameUrl(1);

function sendMirrorState(frame, state) {
  if (!frame.contentWindow) return;
  frame.contentWindow.postMessage({ type: "mirror-state", state }, "*");
}

function render(state) {
  latestState = state;
  connectionStatus.textContent = "CONNECTED";
  connectionStatus.classList.add("connected");
  slideCount.textContent = `${String(state.index + 1).padStart(2, "0")} / ${String(
    state.slideCount,
  ).padStart(2, "0")}`;
  nextTitle.textContent = state.nextTitle;
  slideTitle.textContent = state.title;
  plannedTime.textContent = `PLANNED ${state.time}`;
  fragmentCount.textContent = `${state.revealedCount} / ${state.totalFragments}`;
  notesBody.innerHTML = state.notesHtml;
  notesBody.scrollTop = 0;

  sendMirrorState(currentFrame, state);
  sendMirrorState(nextFrame, {
    ...state,
    index: state.nextIndex,
    revealedCount: 0,
  });
}

function command(name) {
  if (!window.opener || window.opener.closed) {
    connectionStatus.textContent = "DECK CLOSED";
    connectionStatus.classList.remove("connected");
    return;
  }
  window.opener.postMessage({ type: "deck-command", command: name }, "*");
}

function announceReady() {
  if (window.opener && !window.opener.closed) {
    window.opener.postMessage({ type: "presenter-ready" }, "*");
  } else {
    connectionStatus.textContent = "OPEN FROM DECK WITH P";
  }
}

window.addEventListener("message", (event) => {
  if (event.source !== window.opener || event.data?.type !== "deck-state") return;
  render(event.data.state);
});

currentFrame.addEventListener("load", () => {
  if (latestState) sendMirrorState(currentFrame, latestState);
});
nextFrame.addEventListener("load", () => {
  if (!latestState) return;
  sendMirrorState(nextFrame, {
    ...latestState,
    index: latestState.nextIndex,
    revealedCount: 0,
  });
});

document.querySelector("#previous").addEventListener("click", () => command("previous"));
document.querySelector("#next").addEventListener("click", () => command("next"));
document.querySelector("#reset-timer").addEventListener("click", () => {
  timerStartedAt = Date.now();
});

window.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  if (["arrowright", "arrowdown", " ", "pagedown", "enter"].includes(key)) {
    event.preventDefault();
    command("next");
  } else if (["arrowleft", "arrowup", "pageup", "backspace"].includes(key)) {
    event.preventDefault();
    command("previous");
  } else if (key === "home") {
    event.preventDefault();
    command("first");
  } else if (key === "end") {
    event.preventDefault();
    command("last");
  }
});

window.setInterval(() => {
  const elapsedSeconds = Math.floor((Date.now() - timerStartedAt) / 1000);
  const minutes = String(Math.floor(elapsedSeconds / 60)).padStart(2, "0");
  const seconds = String(elapsedSeconds % 60).padStart(2, "0");
  timer.textContent = `${minutes}:${seconds}`;
}, 250);

announceReady();
window.setInterval(() => {
  if (!latestState) announceReady();
}, 1000);
