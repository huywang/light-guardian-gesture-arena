import * as THREE from 'three';

const DEFAULTS = Object.freeze({
  maxDebris: 112,
  maxCraters: 14,
  gravity: 17,
  groundY: 0.08,
  restitution: 0.24,
  debrisLifetime: 2.8,
  craterLifetime: 11,
  quality: 1,
});

const clamp01 = (value) => Math.min(1, Math.max(0, value));
const smoothstep = (value) => {
  const t = clamp01(value);
  return t * t * (3 - 2 * t);
};

/**
 * Lightweight, deterministic city destruction for the current side-on arena.
 * Meshes/geometries are allocated once; impacts only wake pooled objects.
 */
export function createCityDestructionSystem(options) {
  if (!options?.scene) throw new Error('CityDestructionSystem requires a THREE.Scene');
  const settings = { ...DEFAULTS, ...options };
  const root = new THREE.Group();
  root.name = 'city-destruction-vfx';
  root.renderOrder = 3;
  options.scene.add(root);

  let randomState = (options.seed ?? 0x6d2b79f5) >>> 0;
  let debrisCursor = 0;
  let craterCursor = 0;
  let quality = clamp01(settings.quality);
  const buildings = [];
  const tempWorld = new THREE.Vector3();
  const tempDirection = new THREE.Vector3();

  const rand = () => {
    randomState = (randomState + 0x6d2b79f5) | 0;
    let value = randomState;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };

  const debrisGeometry = new THREE.BoxGeometry(0.3, 0.24, 0.22);
  const debrisMaterial = new THREE.MeshStandardMaterial({
    color: 0x536069,
    roughness: 0.94,
    metalness: 0.04,
    flatShading: true,
  });
  const debris = Array.from({ length: settings.maxDebris }, (_, index) => {
    const mesh = new THREE.Mesh(debrisGeometry, debrisMaterial);
    mesh.name = `pooled-debris-${index}`;
    mesh.visible = false;
    mesh.castShadow = index < 24;
    mesh.receiveShadow = false;
    mesh.userData.physics = {
      active: false, age: 0, lifetime: 0,
      vx: 0, vy: 0, vz: 0, rx: 0, ry: 0, rz: 0,
    };
    root.add(mesh);
    return mesh;
  });

  const craterGeometry = new THREE.RingGeometry(0.36, 1, 28);
  const craters = Array.from({ length: settings.maxCraters }, (_, index) => {
    const material = new THREE.MeshBasicMaterial({
      color: 0x120b08,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(craterGeometry, material);
    mesh.name = `pooled-crater-${index}`;
    mesh.visible = false;
    mesh.rotation.x = -Math.PI / 2;
    mesh.userData.life = { active: false, age: 0, lifetime: 0 };
    root.add(mesh);
    return mesh;
  });

  const wakeDebris = (position, direction, power, requestedCount) => {
    const count = Math.min(
      settings.maxDebris,
      Math.max(0, Math.round(requestedCount * (0.25 + quality * 0.75))),
    );
    for (let index = 0; index < count; index += 1) {
      const item = debris[debrisCursor];
      debrisCursor = (debrisCursor + 1) % debris.length;
      const physics = item.userData.physics;
      const angle = rand() * Math.PI * 2;
      const radial = 1.8 + rand() * 4.4;
      const impulse = 0.55 + power * 0.65;
      item.position.set(
        position.x + (rand() - 0.5) * Math.max(0.4, power),
        Math.max(settings.groundY + 0.1, position.y * 0.15 + rand() * 0.55),
        position.z + (rand() - 0.5) * Math.max(0.5, power),
      );
      const scale = 0.55 + rand() * Math.min(2.4, 0.7 + power * 0.5);
      item.scale.set(scale * (0.7 + rand() * 0.8), scale, scale * (0.65 + rand() * 0.7));
      item.rotation.set(rand() * Math.PI, rand() * Math.PI, rand() * Math.PI);
      physics.vx = (Math.cos(angle) * radial + direction.x * 4.2) * impulse;
      physics.vy = (3.5 + rand() * 6.5 + Math.max(0, direction.y) * 3) * impulse;
      physics.vz = (Math.sin(angle) * radial + direction.z * 4.2) * impulse;
      physics.rx = (rand() - 0.5) * 15;
      physics.ry = (rand() - 0.5) * 15;
      physics.rz = (rand() - 0.5) * 15;
      physics.age = 0;
      physics.lifetime = settings.debrisLifetime * (0.72 + rand() * 0.55);
      physics.active = true;
      item.visible = true;
    }
  };

  const wakeCrater = (position, radius, power) => {
    const crater = craters[craterCursor];
    craterCursor = (craterCursor + 1) % craters.length;
    crater.position.set(position.x, settings.groundY + 0.012, position.z);
    crater.rotation.z = rand() * Math.PI;
    crater.scale.setScalar(Math.max(0.55, radius * (0.72 + Math.min(power, 2.5) * 0.12)));
    crater.material.opacity = 0.72;
    crater.visible = true;
    crater.userData.life.active = true;
    crater.userData.life.age = 0;
    crater.userData.life.lifetime = settings.craterLifetime;
  };

  const registerBuilding = (mesh, config = {}) => {
    if (!mesh?.isObject3D) throw new Error('registerBuilding expects a THREE.Object3D');
    const box = new THREE.Box3().setFromObject(mesh);
    const size = box.getSize(new THREE.Vector3());
    const entry = {
      mesh,
      health: config.health ?? Math.max(70, size.y * 22),
      maxHealth: config.health ?? Math.max(70, size.y * 22),
      radius: config.radius ?? Math.max(size.x, size.z) * 0.65,
      height: Math.max(0.5, size.y),
      collapse: 0,
      targetCollapse: 0,
      lean: 0,
      destroyed: false,
      original: {
        px: mesh.position.x, py: mesh.position.y, pz: mesh.position.z,
        sx: mesh.scale.x, sy: mesh.scale.y, sz: mesh.scale.z,
        rx: mesh.rotation.x, ry: mesh.rotation.y, rz: mesh.rotation.z,
        visible: mesh.visible,
      },
    };
    buildings.push(entry);
    return entry;
  };

  const unregisterBuilding = (mesh) => {
    const index = buildings.findIndex((entry) => entry.mesh === mesh);
    if (index >= 0) buildings.splice(index, 1);
  };

  const impact = ({
    position,
    power = 0.5,
    radius = 2,
    debris: debrisCount = 8,
    direction,
    damageType = 'generic',
  }) => {
    if (!position) return { damaged: 0, destroyed: 0 };
    tempDirection.set(direction?.x ?? 0, direction?.y ?? 0.25, direction?.z ?? 0);
    if (tempDirection.lengthSq() < 0.001) tempDirection.set(1, 0.25, 0);
    tempDirection.normalize();
    wakeDebris(position, tempDirection, power, debrisCount);
    wakeCrater(position, radius, power);

    let damaged = 0;
    let destroyed = 0;
    for (const building of buildings) {
      if (building.destroyed || !building.mesh.visible) continue;
      building.mesh.getWorldPosition(tempWorld);
      const dx = tempWorld.x - position.x;
      const dz = tempWorld.z - position.z;
      const reach = radius + building.radius;
      const distanceSq = dx * dx + dz * dz;
      if (distanceSq > reach * reach) continue;
      const falloff = 1 - Math.sqrt(distanceSq) / reach;
      const damage = power * 42 * smoothstep(falloff);
      if (damage <= 0.25) continue;
      damaged += 1;
      building.health = Math.max(0, building.health - damage);
      building.lean += (dx <= 0 ? 1 : -1) * Math.min(0.035, damage * 0.0008);
      if (building.health <= 0) {
        building.destroyed = true;
        building.targetCollapse = 1;
        destroyed += 1;
        wakeDebris(tempWorld, tempDirection, Math.max(1, power), Math.max(14, debrisCount));
      } else if (building.health < building.maxHealth * 0.55) {
        building.targetCollapse = Math.max(building.targetCollapse, 0.12);
      }
    }
    options.onEvent?.({ type: 'city-impact', damageType, position, power, damaged, destroyed });
    return { damaged, destroyed };
  };

  const update = (delta) => {
    const dt = Math.min(Math.max(delta, 0), 0.05);
    for (const item of debris) {
      const physics = item.userData.physics;
      if (!physics.active) continue;
      physics.age += dt;
      physics.vy -= settings.gravity * dt;
      item.position.x += physics.vx * dt;
      item.position.y += physics.vy * dt;
      item.position.z += physics.vz * dt;
      item.rotation.x += physics.rx * dt;
      item.rotation.y += physics.ry * dt;
      item.rotation.z += physics.rz * dt;
      if (item.position.y <= settings.groundY) {
        item.position.y = settings.groundY;
        physics.vy = Math.abs(physics.vy) * settings.restitution;
        physics.vx *= 0.76;
        physics.vz *= 0.76;
        physics.rx *= 0.72;
        physics.ry *= 0.72;
        physics.rz *= 0.72;
      }
      if (physics.age > physics.lifetime - 0.45) {
        const fade = clamp01((physics.lifetime - physics.age) / 0.45);
        item.scale.multiplyScalar(Math.max(0.86, fade));
      }
      if (physics.age >= physics.lifetime) {
        physics.active = false;
        item.visible = false;
      }
    }

    for (const crater of craters) {
      const life = crater.userData.life;
      if (!life.active) continue;
      life.age += dt;
      crater.material.opacity = 0.72 * clamp01((life.lifetime - life.age) / 1.6);
      if (life.age >= life.lifetime) {
        life.active = false;
        crater.visible = false;
      }
    }

    for (const building of buildings) {
      if (building.collapse === building.targetCollapse) continue;
      building.collapse += (building.targetCollapse - building.collapse) * Math.min(1, dt * 3.4);
      const amount = smoothstep(building.collapse);
      const original = building.original;
      building.mesh.scale.set(original.sx, original.sy * (1 - amount * 0.88), original.sz);
      building.mesh.position.y = original.py - building.height * amount * 0.42;
      building.mesh.rotation.z = original.rz + building.lean * (1 + amount * 8);
      if (building.destroyed && amount > 0.985) building.mesh.visible = false;
    }
  };

  const reset = ({ restoreBuildings = true, clearEffects = true } = {}) => {
    if (clearEffects) {
      for (const item of debris) {
        item.visible = false;
        item.userData.physics.active = false;
      }
      for (const crater of craters) {
        crater.visible = false;
        crater.userData.life.active = false;
      }
    }
    if (restoreBuildings) {
      for (const building of buildings) {
        const original = building.original;
        building.health = building.maxHealth;
        building.collapse = 0;
        building.targetCollapse = 0;
        building.lean = 0;
        building.destroyed = false;
        building.mesh.position.set(original.px, original.py, original.pz);
        building.mesh.scale.set(original.sx, original.sy, original.sz);
        building.mesh.rotation.set(original.rx, original.ry, original.rz);
        building.mesh.visible = original.visible;
      }
    }
  };

  const dispose = () => {
    reset();
    options.scene.remove(root);
    debrisGeometry.dispose();
    debrisMaterial.dispose();
    craterGeometry.dispose();
    craters.forEach((crater) => crater.material.dispose());
    buildings.length = 0;
  };

  (options.buildings ?? []).forEach((building) => registerBuilding(building));

  return {
    root,
    impact,
    update,
    reset,
    dispose,
    registerBuilding,
    unregisterBuilding,
    setQuality(value) { quality = clamp01(value); },
    getStats() {
      let activeDebris = 0;
      let activeCraters = 0;
      let destroyedBuildings = 0;
      debris.forEach((item) => { if (item.userData.physics.active) activeDebris += 1; });
      craters.forEach((item) => { if (item.userData.life.active) activeCraters += 1; });
      buildings.forEach((item) => { if (item.destroyed) destroyedBuildings += 1; });
      return { activeDebris, activeCraters, destroyedBuildings, registeredBuildings: buildings.length };
    },
  };
}

export default createCityDestructionSystem;
