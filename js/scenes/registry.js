import ch2006 from "./ch2006.js";
import ch2008 from "./ch2008.js";
import ch2012 from "./ch2012.js";
import scene2016 from "./scene2016.js";
import ch2020 from "./ch2020.js";
import scene2022 from "./scene2022.js";

/**
 * Timeline order is fixed. A timeline entry is visible even before its scene
 * exists, so the player can see that the memory is locked, not missing.
 */
export const timeline = [
  { year: "2006", era: "2006", label: "2006", eraLabel: "Dial-up" },
  { year: "2008", era: "broadband", label: "2008", eraLabel: "Broadband" },
  { year: "2013", era: "social", label: "2012–15", eraLabel: "Social" },
  { year: "2016", era: "feed", label: "2016", eraLabel: "Feed" },
  { year: "2020", era: "pandemic", label: "2020", eraLabel: "Pandemic" },
  { year: "2022-25", era: "2022-25", label: "2022–25", eraLabel: "AI" },
  { year: "Future", era: "future", label: "Future", eraLabel: "Future" },
];

/**
 * Adding a scene is one import plus one entry here. The manager matches by
 * scene.year, so registry order does not need to match timeline order.
 */
export const scenes = [
  ch2006,
  ch2008,
  ch2012,
  scene2016,
  ch2020,
  scene2022,
];
