// YouTube Data API v3 bepul kaliti (console.cloud.google.com)
const API_KEY = 'AIzaSyDQ6_jf793mhBT2encg45bnjOkFqGTAiC8';  
const API = "https://www.googleapis.com/youtube/v3";

const $ = (id) => document.getElementById(id);
let player = null,
  ready = false;
let list = [],
  queue = [],
  index = -1;
let shuffle = false,
  repeat = false;
let liked = [];
try {
  liked = JSON.parse(localStorage.getItem("ohang-yt-liked")) || [];
} catch {}

const decode = (s) =>
  new DOMParser().parseFromString(s, "text/html").documentElement.textContent;
const toTrack = (v) => ({
  id: v.id.videoId || v.id,
  title: decode(v.snippet.title),
  artist: decode(v.snippet.channelTitle),
  art: (v.snippet.thumbnails.high || v.snippet.thumbnails.default).url,
});

async function get(path, params) {
  const key = "ohang:" + path + JSON.stringify(params);
  try {
    const c = JSON.parse(localStorage.getItem(key));
    if (c && Date.now() - c.at < 86400000) return c.items;
  } catch {}
  const res = await fetch(
    `${API}/${path}?${new URLSearchParams({ part: "snippet", maxResults: 40, ...params, key: API_KEY })}`,
  );
  const body = await res.json();
  if (!res.ok) throw new Error(body.error?.errors?.[0]?.reason || res.status);
  const items = body.items.map(toTrack);
  try {
    localStorage.setItem(key, JSON.stringify({ at: Date.now(), items }));
  } catch {}
  return items;
}

let request = 0;
async function load(path, params, heading) {
  const id = ++request;
  $("heading").textContent = heading;
  $("tracks").replaceChildren();
  $("status").textContent = "Yuklanmoqda…";
  try {
    const items = await get(path, params);
    if (id !== request) return;
    list = items;
    render();
  } catch (e) {
    if (id === request)
      $("status").textContent =
        "Yuklab bo‘lmadi (" +
        e.message +
        "). API kalit yoki kunlik limitni tekshiring.";
  }
}

const search = (q, heading) =>
  load("search", { q, type: "video", videoEmbeddable: "true" }, heading);
function el(tag, props) {
  return Object.assign(document.createElement(tag), props);
}

function render() {
  $("tracks").replaceChildren(
    ...list.map((t, i) => {
      const card = el("div", {
        className: "track" + (queue[index]?.id === t.id ? " current" : ""),
      });
      const pick = el("button", {
        className: "pick",
        onclick: () => {
          queue = [...list];
          playAt(i);
        },
      });
      pick.append(
        el("img", { src: t.art, alt: "", loading: "lazy" }),
        el("b", { textContent: t.title }),
        el("small", { textContent: t.artist }),
      );
      const on = liked.some((x) => x.id === t.id);
      const like = el("button", {
        className: "like" + (on ? " on" : ""),
        textContent: on ? "♥" : "♡",
        title: "Sevimli",
        onclick: () => toggleLike(t),
      });
      card.append(pick, like);
      return card;
    }),
  );
  $("status").textContent = list.length
    ? ""
    : "Hozircha bo‘sh. Qo‘shiq qidiring yoki ♡ bosing.";
}

function toggleLike(t) {
  liked = liked.some((x) => x.id === t.id)
    ? liked.filter((x) => x.id !== t.id)
    : [t, ...liked];
  try {
    localStorage.setItem("ohang-yt-liked", JSON.stringify(liked));
  } catch {}
  if (document.querySelector(".tab.active").dataset.view === "liked")
    list = liked;
  render();
}

function playAt(i) {
  if (!queue.length) return;
  index = (i + queue.length) % queue.length;
  const t = queue[index];
  if (ready) player.loadVideoById(t.id);
  $("video").classList.add("open");
  $("title").textContent = t.title;
  $("artist").textContent = t.artist;
  $("cover").src = t.art;
  render();
}

function next() {
  let i = index + 1;
  if (shuffle && queue.length > 1) {
    do i = Math.floor(Math.random() * queue.length);
    while (i === index);
  }
  playAt(i);
}

const time = (s) =>
  isFinite(s)
    ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`
    : "0:00";

$("play").onclick = () => {
  if (index < 0) {
    queue = [...list];
    playAt(0);
  } else if (ready)
    player.getPlayerState() === 1 ? player.pauseVideo() : player.playVideo();
};
$("next").onclick = next;
$("prev").onclick = () =>
  ready && player.getCurrentTime() > 3
    ? player.seekTo(0, true)
    : playAt(index - 1);
$("shuffle").onclick = (e) => {
  shuffle = !shuffle;
  e.currentTarget.classList.toggle("on", shuffle);
};
$("repeat").onclick = (e) => {
  repeat = !repeat;
  e.currentTarget.classList.toggle("on", repeat);
};
$("waveBtn").onclick = () => {
  if (!list.length) return;
  queue = [...list];
  shuffle = true;
  $("shuffle").classList.add("on");
  playAt(Math.floor(Math.random() * queue.length));
};

window.onYouTubeIframeAPIReady = () => {
  player = new YT.Player("yt", {
    width: "100%",
    height: "100%",
    playerVars: { playsinline: 1 },
    events: {
      onReady: () => {
        ready = true;
        player.setVolume($("volume").value * 100);
        if (index >= 0) player.loadVideoById(queue[index].id);
      },
      onStateChange: (e) => {
        $("play").textContent = e.data === 1 ? "⏸" : "▶";
        $("wave").classList.toggle("playing", e.data === 1);
        if (e.data === 0) repeat ? playAt(index) : next();
      },
      onError: () => {
        $("status").textContent =
          "Bu videoni saytda ijro etib bo‘lmaydi. Boshqasini tanlang.";
      },
    },
  });
};
setInterval(() => {
  if (!ready || index < 0) return;
  const c = player.getCurrentTime() || 0,
    d = player.getDuration() || 0;
  $("cur").textContent = time(c);
  $("dur").textContent = time(d);
  $("seek").value = d ? (c / d) * 100 : 0;
}, 500);
$("seek").oninput = (e) => {
  if (ready) player.seekTo((e.target.value / 100) * player.getDuration(), true);
};
$("volume").oninput = (e) => {
  if (ready) player.setVolume(e.target.value * 100);
};

const genres = [
  ["Trend", ""],
  ["O‘zbek", "uzbek qo‘shiqlari"],
  ["Hind", "hindi songs"],
  ["Turk", "türkçe şarkılar"],
  ["Rus", "русские песни"],
  ["Ingliz", "english pop songs"],
  ["Koreys", "kpop songs"],
];
genres.forEach(([name, q], i) => {
  const b = el("button", {
    className: "genre" + (i ? "" : " active"),
    textContent: name,
  });
  b.onclick = () => {
    document
      .querySelectorAll(".genre")
      .forEach((x) => x.classList.toggle("active", x === b));
    if (q) search(q, name + " qo‘shiqlari");
    else
      load(
        "videos",
        { chart: "mostPopular", videoCategoryId: "10" },
        "Trenddagi qo‘shiqlar",
      );
  };
  $("genres").append(b);
});
function setView(view) {
  document
    .querySelectorAll(".tab")
    .forEach((x) => x.classList.toggle("active", x.dataset.view === view));
  $("genres").hidden = view === "liked";
  if (view === "liked") {
    request++;
    $("heading").textContent = "Sevimlilar";
    list = liked;
    render();
  } else {
    document.querySelector(".genre").click();
  }
}
document
  .querySelectorAll(".tab")
  .forEach((b) => (b.onclick = () => setView(b.dataset.view)));

$("searchForm").onsubmit = (e) => {
  e.preventDefault();
  const query = $("search").value.trim();
  if (query) search(query, `“${query}” bo‘yicha natijalar`);
};

document.querySelector(".genre").click();
