import { BufferAttribute, BufferGeometry, Color, Matrix4, Quaternion, Vector3 } from 'three';
import type { FloorRect, WallBox } from '../engine/collision';
import type { XYZ } from './parts';

/**
 * Small spherical worlds (a tiny planet, a round islet): local frames that stand objects along the surface normal,
 * the walkable top cap as one dome floor (flat-gravity scenes), colliders for objects placed in such a frame, and bands
 * hugging the sphere (roads). Whole-sphere walking with radial gravity lives in `engine/sphereWalk.ts`. World-agnostic.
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
 * A band hugging a sphere along a great circle (a road, a ring path): `axis` is the circle's plane normal, `profile`
 * the cross-section as [offset across the band (m), lift above the surface (m), colour] from one edge to the other.
 * Vertex-coloured, indexed, smooth normals; `segments` along the circle.
 */
export function sphereBandGeometry(
  center: XYZ,
  radius: number,
  axis: XYZ,
  profile: ReadonlyArray<readonly [number, number, string]>,
  segments: number,
): BufferGeometry {
  const m = new Vector3(...axis).normalize();
  const e1 = new Vector3(1, 0, 0);
  if (Math.abs(e1.dot(m)) > 0.9) e1.set(0, 1, 0);
  e1.addScaledVector(m, -e1.dot(m)).normalize();
  const e2 = new Vector3().crossVectors(m, e1);
  const cols = profile.length;
  const pos = new Float32Array((segments + 1) * cols * 3);
  const col = new Float32Array((segments + 1) * cols * 3);
  const c = new Color();
  const d = new Vector3();
  for (let i = 0; i <= segments; i++) {
    const t = (i / segments) * Math.PI * 2;
    for (let k = 0; k < cols; k++) {
      const [offset, lift, color] = profile[k];
      const s = offset / radius;
      d.copy(e1).multiplyScalar(Math.cos(t) * Math.cos(s)).addScaledVector(e2, Math.sin(t) * Math.cos(s)).addScaledVector(m, Math.sin(s));
      const o = (i * cols + k) * 3;
      pos[o] = center[0] + d.x * (radius + lift);
      pos[o + 1] = center[1] + d.y * (radius + lift);
      pos[o + 2] = center[2] + d.z * (radius + lift);
      c.set(color);
      col[o] = c.r;
      col[o + 1] = c.g;
      col[o + 2] = c.b;
    }
  }
  const index: number[] = [];
  for (let i = 0; i < segments; i++) {
    for (let k = 0; k < cols - 1; k++) {
      const a = i * cols + k;
      const b = (i + 1) * cols + k;
      index.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(pos, 3));
  g.setAttribute('color', new BufferAttribute(col, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  // Normals should point away from the sphere: flip the winding if the first face points inwards.
  const n0 = new Vector3().fromBufferAttribute(g.getAttribute('normal') as BufferAttribute, 0);
  const p0 = new Vector3(pos[0] - center[0], pos[1] - center[1], pos[2] - center[2]);
  if (n0.dot(p0) < 0) {
    for (let k = 0; k < index.length; k += 3) [index[k + 1], index[k + 2]] = [index[k + 2], index[k + 1]];
    g.setIndex(index);
    g.computeVertexNormals();
  }
  return g;
}
