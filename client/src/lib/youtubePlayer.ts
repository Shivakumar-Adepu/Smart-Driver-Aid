const VIDEO_ID = "iAtoZar5W58";
const PLAYER_CONTAINER_ID = "yt-alert-player";

let player: any = null;
let apiReady = false;
let pendingPlay = false;

declare global {
  interface Window {
    YT: any;
    onYouTubeIframeAPIReady: () => void;
  }
}

function createPlayerContainer(): HTMLDivElement {
  let container = document.getElementById(PLAYER_CONTAINER_ID) as HTMLDivElement;
  if (!container) {
    container = document.createElement("div");
    container.id = PLAYER_CONTAINER_ID;
    container.style.position = "fixed";
    container.style.bottom = "-9999px";
    container.style.left = "-9999px";
    container.style.width = "1px";
    container.style.height = "1px";
    container.style.overflow = "hidden";
    container.style.pointerEvents = "none";
    container.style.opacity = "0";
    document.body.appendChild(container);

    const inner = document.createElement("div");
    inner.id = PLAYER_CONTAINER_ID + "-inner";
    container.appendChild(inner);
  }
  return container;
}

function createPlayer() {
  createPlayerContainer();
  player = new window.YT.Player(PLAYER_CONTAINER_ID + "-inner", {
    height: "1",
    width: "1",
    videoId: VIDEO_ID,
    playerVars: {
      autoplay: 0,
      controls: 0,
      disablekb: 1,
      fs: 0,
      iv_load_policy: 3,
      modestbranding: 1,
      rel: 0,
    },
    events: {
      onReady: () => {
        console.log("[YT Player] Ready");
        if (pendingPlay) {
          pendingPlay = false;
          player.setVolume(100);
          player.playVideo();
        }
      },
      onError: (e: any) => {
        console.error("[YT Player] Error", e.data);
      },
    },
  });
}

export function loadYouTubeAPI() {
  if (document.getElementById("yt-iframe-api")) return;

  window.onYouTubeIframeAPIReady = () => {
    apiReady = true;
    createPlayer();
  };

  const tag = document.createElement("script");
  tag.id = "yt-iframe-api";
  tag.src = "https://www.youtube.com/iframe_api";
  document.head.appendChild(tag);
}

export function playAlertSong() {
  if (!apiReady) {
    pendingPlay = true;
    loadYouTubeAPI();
    return;
  }

  if (!player) {
    pendingPlay = true;
    createPlayer();
    return;
  }

  try {
    player.setVolume(100);
    player.seekTo(0, true);
    player.playVideo();
    console.log("[YT Player] Playing alert song after 3 alerts");
  } catch (e) {
    console.error("[YT Player] playVideo error", e);
  }
}

export function stopAlertSong() {
  if (player) {
    try {
      player.stopVideo();
    } catch (e) {}
  }
}
