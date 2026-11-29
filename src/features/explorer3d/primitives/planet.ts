import { Matrix4, Quaternion, Vector3 } from 'three';
import type { FloorRect, WallBox } from '../engine/collision';
import { segmentColliders } from './architecture';
import type { XYZ } from './parts';

/**
 * Small spherical worlds (a tiny planet, a round islet): local frames that stand objects along the surface normal,
 * the walkable top cap as one dome floor, and colliders for objects placed in such a frame. World-agnostic.
 *
 * Angles: `theta` = polar angle from +Y, `phi` = azimuth from +X towards +Z.
 */
const UP = new Vector3(0, 1, 0);

/** Unit surface normal at (theta, phi). */
export function sphereNormal(theta: number, phi: number): Vector3 {
  return new Vector3(Math.sin(theta) * Math.cos(phi), Math.cos(theta), Math.sin(theta) * Math.sin(phi));
}

/**
 * Frame of an object standing on a sphere: local +Y = the surface normal at (theta, phi), origin on the surface
 * (`lift` metres above it), turned by `spin` around the normal. With `PartBuilder.frame` set to it, parts are modelled
 * in local "flat ground" coordinates.
 */
export function surfaceFrame(center: XYZ, radius: number, theta: number, phi: number, spin = 0, lift = 0): Matrix4 {
  const n = sphereNormal(theta, phi);
  const q = new Quaternion().setFromUnitVectors(UP, n).multiply(new Quaternion().setFromAxisAngle(UP, spin));
  const pos = n.clone().multiplyScalar(radius + lift).add(new Vector3(center[0], center[1], center[2]));
  return new Matrix4().compose(pos, q, new Vector3(1, 1, 1));
}

/** The walkable top cap of a sphere (up to `limitAngle` from the pole) as one dome floor collider. */
export function sphereCapFloor(center: XYZ, radius: number, limitAngle: number, tag?: string): FloorRect {
  const limit = radius * Math.sin(limitAngle);
  return {
    minX: center[0] - limit,
    maxX: center[0] + limit,
    minZ: center[2] - limit,
    maxZ: center[2] + limit,
    y: center[1] + radius * Math.cos(limitAngle),
    dome: { cx: center[0], cz: center[2], cy: center[1], radius, limit },
    tag,
  };
}

/** World AABB (wall collider) of a local box [min, max] placed in `frame`. */
export function frameBoxCollider(frame: Matrix4, min: XYZ, max: XYZ, tag?: string): WallBox {
  const p = new Vector3();
  const lo = [Infinity, Infinity, Infinity];
  const hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < 8; i++) {
    p.set(i & 1 ? max[0] : min[0], i & 2 ? max[1] : min[1], i & 4 ? max[2] : min[2]).applyMatrix4(frame);
    for (let k = 0; k < 3; k++) {
      lo[k] = Math.min(lo[k], p.getComponent(k));
      hi[k] = Math.max(hi[k], p.getComponent(k));
    }
  }
  return { minX: lo[0], maxX: hi[0], minY: lo[1], maxY: hi[1], minZ: lo[2], maxZ: hi[2], tag };
}

/**
 * Wall colliders around a round building of `radius` standing in `frame` (polygon of `sides` short AABBs from the
 * local height `y0` to `y1`). The plan polygon is the footprint at local height `bodyY` (where a walking body touches
 * the wall): with a tilted frame the wall's footprint shifts with height. Tight enough for small tilts.
 */
export function frameRingColliders(frame: Matrix4, radius: number, sides: number, y0: number, y1: number, half = 0.2, tag?: string, bodyY = 1): WallBox[] {
  const pts: Array<[number, number]> = [];
  const p = new Vector3();
  let minY = Infinity;
  let maxY = -Infinity;
  for (let i = 0; i < sides; i++) {
    const a = (i / sides) * Math.PI * 2;
    for (const y of [y0, y1]) {
      p.set(Math.cos(a) * radius, y, Math.sin(a) * radius).applyMatrix4(frame);
      minY = Math.min(minY, p.y);
      maxY = Math.max(maxY, p.y);
    }
    p.set(Math.cos(a) * radius, Math.min(y1, Math.max(y0, bodyY)), Math.sin(a) * radius).applyMatrix4(frame);
    pts.push([p.x, p.z]);
  }
  const out: WallBox[] = [];
  for (let i = 0; i < sides; i++) out.push(...segmentColliders(pts[i], pts[(i + 1) % sides], minY, maxY, half, tag));
  return out;
}
