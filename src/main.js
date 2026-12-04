import { start } from "./app/app.js";
if (!window.gsap || !window.ScrollTrigger) throw new Error("GSAP failed to load (check network / CDN).");
start();
