# Challenge integration

`registry.js` is the central challenge directory. Each registered challenge uses a lazy-loaded `entry.js` module in its own `defi-NN/` directory. The `challenge-route.js` adapter is the only capsule-facing integration point.

To add a challenge, create its isolated folder and entry module, add a registry record, and add a matching timeline theme when it requires a new era. The route matcher accepts numeric chapter and challenge IDs; individual route cases do not need to be added to the main router.
