// Theme transition dialog: silent video with accessible pause and skip controls.
//
// By default the video ALWAYS plays to its end, even when the OS "reduce motion" setting is on
// (that setting made the loader skip the video and close after ~0.3s). Pause and Skip stay available.
// Set this to true to go back to skipping the video for users who prefer reduced motion.
const RESPECT_REDUCED_MOTION = false;

// Cool-down: once a transition video has been shown, the same video will not play again until this
// much time has passed (measured from when it was last shown). Inside the window the theme still
// changes, but instantly and without the full-screen loader, so quick back-and-forth scrolling
// never replays the same clip. Set to 0 to always play.
const COOLDOWN_MS = 45_000;
const lastShown = new Map(); // video src -> performance.now() when it last played/ended

export function playLoader(theme, hallTitle, midpoint, transitionVideo) {
  const dialog = document.getElementById("loader");
  const video = document.getElementById("loader-video");
  const source = video?.querySelector("source");
  const defaultSource = source?.dataset.defaultSrc || source?.getAttribute("src");
  const defaultPoster = video?.dataset.defaultPoster || video?.getAttribute("poster");
  const fill = document.getElementById("loader-fill");
  const progress = dialog.querySelector(".loader__bar");
  const toggle = document.getElementById("loader-toggle");
  const skip = document.getElementById("loader-skip");
  const status = document.getElementById("loader-status");
  const reduce = RESPECT_REDUCED_MOTION && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clipDuration = transitionVideo ? 7.21 : 7.93; // nominal; real duration is read from the video once loaded

  const videoKey = transitionVideo || defaultSource || "default";
  const shownAt = lastShown.get(videoKey);
  if (COOLDOWN_MS > 0 && shownAt !== undefined && performance.now() - shownAt < COOLDOWN_MS) {
    // Cooling down: switch theme right away, skip the loader entirely.
    midpoint();
    return Promise.resolve();
  }

  document.getElementById("loader-era").textContent = theme.range;
  document.getElementById("loader-title").textContent = `Entering ${hallTitle}`;
  status.textContent = reduce ? "Reduced motion is on. Skipping the transition video." : `Transitioning to ${hallTitle}. Pause or skip at any time.`;
  document.documentElement.dataset.loadingStage = theme.id;
  document.documentElement.classList.add("is-loading");

  if (source && !source.dataset.defaultSrc) source.dataset.defaultSrc = defaultSource;
  if (video && !video.dataset.defaultPoster) video.dataset.defaultPoster = defaultPoster;
  if (video) {
    video.pause();
    video.removeAttribute("src");
    if (source) source.src = transitionVideo || defaultSource;
    else if (transitionVideo) video.src = transitionVideo;
    video.poster = transitionVideo
      ? "/assets/transitions/owl-present-to-future-poster.jpg"
      : defaultPoster;
    video.load();
  }

  gsap.killTweensOf([dialog, fill]);
  gsap.set(dialog, { autoAlpha: 0, clearProps: "transform" });
  gsap.set(fill, { scaleX: 0, transformOrigin: "0 50%" });
  progress.setAttribute("aria-valuenow", "0");
  toggle.hidden = reduce;
  toggle.textContent = "Pause animation";
  toggle.setAttribute("aria-pressed", "false");
  dialog.showModal();

  // Timing model: the loader is driven by the VIDEO, not by a fixed timer.
  //  1. READY   – wait (max READY_TIMEOUT) until enough of the clip is buffered to play without stalling.
  //  2. PLAY    – start from frame 0; the progress bar follows video.currentTime.
  //  3. END     – finish on the video's "ended" event, then hold the last frame briefly (END_HOLD).
  // Watchdogs (stall + hard cap) guarantee the user is never stuck, and Skip/Pause stay available throughout.
  const READY_TIMEOUT = 4000;  // ms to wait for buffering before playing anyway
  const END_HOLD = 350;        // ms to linger on the final frame so the clip visibly completes
  const STALL_LIMIT = 12000;   // ms with zero playback progress before giving up (very generous: the clip always plays to its end)
  const HARD_CAP = (clipDuration + 25) * 1000;

  return new Promise((resolve) => {
    let finished = false;
    let midpointApplied = false;
    let paused = false;
    let mediaFailed = false;
    let started = false;
    let raf = 0;
    let readyTimer;
    let endTimer;
    let hardCapTimer;
    let lastTime = -1;
    let lastProgressAt = performance.now();

    const setProgress = (ratio) => {
      const r = Math.min(1, Math.max(0, ratio));
      gsap.set(fill, { scaleX: r });
      progress.setAttribute("aria-valuenow", String(Math.round(r * 100)));
    };
    const duration = () => (video && Number.isFinite(video.duration) && video.duration > 0 ? video.duration : clipDuration);

    const finish = () => {
      if (finished) return;
      finished = true;
      if (started) lastShown.set(videoKey, performance.now()); // cool-down counts from when it ended
      cancelAnimationFrame(raf);
      clearTimeout(readyTimer);
      clearTimeout(endTimer);
      clearTimeout(hardCapTimer);
      video?.removeEventListener("ended", onEnded);
      video?.removeEventListener("error", onMediaError);
      video?.removeEventListener("canplaythrough", onReady);
      video?.removeEventListener("canplay", onCanPlay);
      dialog.removeEventListener("cancel", onCancel);
      toggle.removeEventListener("click", onToggle);
      skip.removeEventListener("click", finish);
      if (!midpointApplied) { midpointApplied = true; midpoint(); }
      gsap.killTweensOf([dialog, fill]);
      gsap.to(dialog, { autoAlpha: 0, duration: reduce ? 0 : .3, ease: "power2.in", onComplete: () => {
        video?.pause();
        if (video) { try { video.currentTime = 0; } catch {} }
        document.documentElement.classList.remove("is-loading");
        if (dialog.open) dialog.close();
        gsap.set(fill, { scaleX: 0 });
        progress.setAttribute("aria-valuenow", "0");
        resolve();
      } });
    };

    const tick = () => {
      if (finished) return;
      if (started && !paused && video) {
        setProgress(video.currentTime / duration());
        const now = performance.now();
        if (video.currentTime !== lastTime) { lastTime = video.currentTime; lastProgressAt = now; }
        else if (now - lastProgressAt > STALL_LIMIT && !video.ended) { finish(); return; }
      }
      raf = requestAnimationFrame(tick);
    };

    const beginPlayback = () => {
      if (finished || started) return;
      started = true;
      lastShown.set(videoKey, performance.now());
      clearTimeout(readyTimer);
      lastProgressAt = performance.now();
      status.textContent = `Transitioning to ${hallTitle}. Pause or skip at any time.`;
      if (video) {
        try { video.currentTime = 0; } catch {}
        if (!paused) video.play().catch(() => { status.textContent = "The transition video could not play. You can skip to continue."; });
      }
      raf = requestAnimationFrame(tick);
    };
    function onReady() { beginPlayback(); }
    // "canplay" fires early on slow connections; only use it once a decent chunk is buffered.
    function onCanPlay() {
      if (!video || started) return;
      const b = video.buffered;
      const ahead = b.length ? b.end(b.length - 1) - video.currentTime : 0;
      if (ahead >= Math.min(3, duration() * 0.4) || video.readyState >= 4) beginPlayback();
    }
    function onEnded() {
      if (finished) return;
      setProgress(1);
      clearTimeout(endTimer);
      endTimer = setTimeout(finish, reduce ? 0 : END_HOLD);
    }
    function onCancel(event) { event.preventDefault(); finish(); }
    function onMediaError() {
      if (finished || mediaFailed) return;
      mediaFailed = true;
      status.textContent = "The transition video could not play. Continuing to the next era.";
      clearTimeout(readyTimer);
      gsap.to(fill, { scaleX: 1, duration: .6, ease: "none", onComplete: finish });
    }
    function onToggle() {
      paused = !paused;
      toggle.textContent = paused ? "Resume animation" : "Pause animation";
      toggle.setAttribute("aria-pressed", String(paused));
      if (paused) {
        video?.pause();
        status.textContent = "Transition paused. Resume it or skip to continue.";
        return;
      }
      lastProgressAt = performance.now();
      if (started && video && !video.ended) video.play().catch(() => { status.textContent = "The transition video could not play. You can skip to continue."; });
      status.textContent = `Transitioning to ${hallTitle}. Pause or skip at any time.`;
    }

    dialog.addEventListener("cancel", onCancel);
    skip.addEventListener("click", finish);
    toggle.addEventListener("click", onToggle);
    video?.addEventListener("ended", onEnded);
    video?.addEventListener("error", onMediaError, { once: true });
    hardCapTimer = setTimeout(finish, HARD_CAP);

    gsap.to(dialog, { autoAlpha: 1, duration: reduce ? 0 : .3, ease: "power2.out", onComplete: () => {
      if (!midpointApplied) { midpointApplied = true; midpoint(); }
      if (reduce || !video) {
        // No video path: short, fixed progress, then continue.
        gsap.to(fill, { scaleX: 1, duration: .3, ease: "none", onComplete: finish });
        return;
      }
      if (mediaFailed) return;
      status.textContent = `Preparing the transition to ${hallTitle}…`;
      video.preload = "auto";
      if (video.readyState >= 4) { beginPlayback(); return; }
      video.addEventListener("canplaythrough", onReady, { once: true });
      video.addEventListener("canplay", onCanPlay);
      readyTimer = setTimeout(beginPlayback, READY_TIMEOUT);
    } });
  });
}
