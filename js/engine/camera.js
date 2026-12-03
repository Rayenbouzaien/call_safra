import { CONFIG } from "../config.js";

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

/**
 * Follows the player with a deadzone and smooths toward the target camera
 * position. The camera translates #world; player and collider coordinates
 * remain in world space.
 */
export function createCamera({ world, stage, config = CONFIG } = {}) {
  if (!world || !stage) {
    throw new TypeError("createCamera: world and stage elements are required");
  }

  const camera = {
    x: 0,
    y: 0,
    width: 0,
    height: 0,
    worldWidth: 0,
    worldHeight: 0,
  };

  function clampToWorld(x, y) {
    return {
      x: clamp(x, 0, Math.max(0, camera.worldWidth - camera.width)),
      y: clamp(y, 0, Math.max(0, camera.worldHeight - camera.height)),
    };
  }

  function apply() {
    world.style.transform = `translate3d(${-camera.x}px, ${-camera.y}px, 0)`;
  }

  function resize() {
    camera.width = stage.clientWidth;
    camera.height = stage.clientHeight;
    camera.worldWidth = world.clientWidth;
    camera.worldHeight = world.clientHeight;

    const next = clampToWorld(camera.x, camera.y);
    camera.x = next.x;
    camera.y = next.y;
    apply();
  }

  function targetFor(player) {
    const follow = config.camera;
    const centerX = player.x + player.width / 2 + follow.lookAheadX * (player.facing || 0);
    const centerY = player.y + player.height / 2 + follow.lookAheadY;
    const halfWidth = camera.width / 2;
    const halfHeight = camera.height / 2;

    let targetX = camera.x;
    const screenX = centerX - camera.x;
    if (screenX < halfWidth - follow.deadzoneX) {
      targetX = centerX - (halfWidth - follow.deadzoneX);
    } else if (screenX > halfWidth + follow.deadzoneX) {
      targetX = centerX - (halfWidth + follow.deadzoneX);
    }

    let targetY = camera.y;
    const screenY = centerY - camera.y;
    if (screenY < halfHeight - follow.deadzoneY) {
      targetY = centerY - (halfHeight - follow.deadzoneY);
    } else if (screenY > halfHeight + follow.deadzoneY) {
      targetY = centerY - (halfHeight + follow.deadzoneY);
    }

    return clampToWorld(targetX, targetY);
  }

  function update(dt, player) {
    const target = targetFor(player);
    const blend = 1 - Math.exp(-config.camera.follow * dt);
    camera.x += (target.x - camera.x) * blend;
    camera.y += (target.y - camera.y) * blend;
    apply();
  }

  function snap(player) {
    const target = targetFor(player);
    camera.x = target.x;
    camera.y = target.y;
    apply();
  }

  return {
    state: camera,
    resize,
    update,
    snap,
    apply,
  };
}
