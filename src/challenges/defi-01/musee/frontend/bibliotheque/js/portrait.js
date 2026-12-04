// Minerve's animated portrait in the dialogue box. Three clips (idle, talk, surprise) are
// crossfaded with two <video> elements so switching never flashes a blank frame.
import { reducedMotion } from "./util.js";

const CLIPS = {
  idle: "assets/minerve-idle.mp4",
  talk: "assets/minerve-talk.mp4",
  surprise: "assets/minerve-surprise.mp4",
};

export class Portrait {
  constructor(root) {
    this.root = root;
    this.videos = [...root.querySelectorAll("video")];
    this.front = 0;
    this.current = null;
    this.talking = false;
    this.reactTimer = 0;
    for (const v of this.videos) { v.muted = true; v.playsInline = true; }
    this.show("idle");
  }

  show(name, { loop = true, from = 0 } = {}) {
    if (this.current === name && loop) return;
    this.current = name;
    const back = this.videos[1 - this.front];
    const front = this.videos[this.front];
    if (reducedMotion) {
      front.poster = CLIPS[name].replace(".mp4", ".jpg");
      front.removeAttribute("src");
      front.load();
      return;
    }
    back.loop = loop;
    back.src = CLIPS[name];
    const start = () => {
      back.removeEventListener("loadeddata", start);
      try { back.currentTime = from; } catch (_) { /* not seekable yet */ }
      back.play().catch(() => {});
      back.classList.add("on");
      front.classList.remove("on");
      setTimeout(() => { if (!front.classList.contains("on")) front.pause(); }, 400);
      this.front = 1 - this.front;
    };
    if (back.readyState >= 2 && back.getAttribute("src") === CLIPS[name]) start();
    else back.addEventListener("loadeddata", start);
    back.load();
  }

  talk(on) {
    this.talking = on;
    if (this.reactTimer) return;
    this.show(on ? "talk" : "idle", { from: on ? Math.random() * 5 : Math.random() * 4 });
  }

  react(kind = "surprise") {
    if (kind !== "surprise") return;
    clearTimeout(this.reactTimer);
    this.current = null;
    this.show("surprise", { loop: false, from: 0.4 });
    this.reactTimer = setTimeout(() => {
      this.reactTimer = 0;
      this.current = null;
      this.show(this.talking ? "talk" : "idle");
    }, 3200);
  }

  think(on) { this.root.classList.toggle("thinking", on); }
}
