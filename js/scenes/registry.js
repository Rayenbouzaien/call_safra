import ch2006 from "./ch2006.js";

/**
 * Timeline order is fixed. A timeline entry is visible even before its scene
 * exists, so the player can see that the memory is locked, not missing.
 */
export const timeline = [
  { year: "2006", era: "dial-up", label: "2006", eraLabel: "Dial-up" },
  { year: "2008", era: "broadband", label: "2008", eraLabel: "Broadband" },
  { year: "2012", era: "social", label: "2012–15", eraLabel: "Social" },
  { year: "2016", era: "feed", label: "2016", eraLabel: "Feed" },
  { year: "2020", era: "pandemic", label: "2020", eraLabel: "Pandemic" },
  { year: "2022", era: "scroll", label: "2022–25", eraLabel: "Scroll" },
  { year: "Future", era: "future", label: "Future", eraLabel: "Future" },
];

/**
 * Adding a scene is one import plus one entry here. The manager matches by
 * scene.year, so registry order does not need to match timeline order.
 */
export const scenes = [
  ch2006,
  // Step 4: import ch2020 from "./ch2020.js";
  // Step 5: import ch2008 from "./ch2008.js";
  // Step 5: import ch2016 from "./ch2016.js";
  // Step 5: import ch2022 from "./ch2022.js";
  // Step 6: import future from "./future.js";
];
