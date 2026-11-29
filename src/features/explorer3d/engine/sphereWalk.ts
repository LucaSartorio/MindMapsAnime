import { Matrix4, Quaternion, Vector3 } from 'three';
import type { Vec3 } from '../types';

/**
 * Walking on a whole sphere (a tiny planet): radial gravity, no edges. Pure math on three.js value types (no
 * renderer, no DOM), unit-tested in Node (`npm run test:3d:unit`). World-agnostic.
 *
 *  - The feet always stay on the sphere (`|p − center| = radius`); "up" is the outward normal.
 *  - The heading is a unit tangent vector, parallel-transported at every step: walking straight follows a great
 *    circle and comes back to the start after one turn.
 *  - Obstacles are 2D shapes (circles, thick segments) in the local frame of an object standing on the sphere
 *    (`primitives/planet.ts` → `surfaceFrame`): the feet are moved into that frame, pushed out of the shapes on its
 *    local XZ plane, moved back and re-projected onto the sphere. Heights are ignored (everything on the ground blocks).
 *  - `yaw` is kept as a compatibility scalar (spawns, tests): the flat-world heading (−sin yaw, 0, −cos yaw)
 *    projected onto the tangent plane. Exact near the top pole; only a label elsewhere (the vector is the truth).
 */
export interface SphereShapeCircle {
  x: number;
  z: number;
  r: number;
}
export interface SphereShapeSegment {
  ax: number;
  az: number;
  bx: number;
  bz: number;
  /** Half thickness (metres). */
  half: number;
}

export interface SphereObstacle {
  /** Local frame → world (an object standing on the sphere). */
  frame: Matrix4;
  circles?: SphereShapeCircle[];
  segments?: SphereShapeSegment[];
}

export interface SphereGround {
  center: Vec3;
  radius: number;
  obstacles: SphereObstacle[];
}

interface PreparedObstacle {
  frame: Matrix4;
  inverse: Matrix4;
  origin: Vector3;
  reach: number;
  circles: SphereShapeCircle[];
  segments: SphereShapeSegment[];
}

const UP = new Vector3(0, 1, 0);
const tA = new Vector3();
const tB = new Vector3();
const tQ = new Quaternion();

export class SphereWalker {
  readonly center: Vector3;
  readonly radius: number;
  private readonly obstacles: PreparedObstacle[];

  constructor(
    ground: SphereGround,
    /** Player body radius (metres). */
    readonly bodyRadius = 0.3,
  ) {
    this.center = new Vector3(...ground.center);
    this.radius = ground.radius;
    this.obstacles = ground.obstacles.map((o) => {
      const circles = o.circles ?? [];
      const segments = o.segments ?? [];
      let reach = 0;
      for (const c of circles) reach = Math.max(reach, Math.hypot(c.x, c.z) + c.r);
      for (const s of segments) reach = Math.max(reach, Math.hypot(s.ax, s.az) + s.half, Math.hypot(s.bx, s.bz) + s.half);
      return { frame: o.frame, inverse: o.frame.clone().invert(), origin: new Vector3().setFromMatrixPosition(o.frame), reach, circles, segments };
    });
  }

  /** Outward unit normal at `p`. */
  up(p: Vector3, out = new Vector3()): Vector3 {
    return out.subVectors(p, this.center).normalize();
  }

  /** Moves `p` onto the sphere (radially). */
  project(p: Vector3): Vector3 {
    return p.sub(this.center).setLength(this.radius).add(this.center);
  }

  /** Tangent heading at `p` for a flat-world yaw (see class comment). */
  forwardFromYaw(p: Vector3, yaw: number, out = new Vector3()): Vector3 {
    const u = this.up(p, tA);
    out.set(-Math.sin(yaw), 0, -Math.cos(yaw));
    out.addScaledVector(u, -out.dot(u));
    if (out.lengthSq() < 1e-8) {
      // Flat heading parallel to the normal (on the equator facing straight out): any tangent will do.
      out.set(0, 0, -1).addScaledVector(u, -u.z);
      if (out.lengthSq() < 1e-8) out.set(1, 0, 0).addScaledVector(u, -u.x);
    }
    return out.normalize();
  }

  /** Flat-world yaw whose projection is `forward` at `p` (inverse of `forwardFromYaw` where it is defined). */
  yawOf(p: Vector3, forward: Vector3): number {
    const u = this.up(p, tA);
    // Horizontal direction d with P_u(d) ∥ forward: d is in the plane spanned by forward and u → d ∥ (forward × u) × Y.
    const d = tB.crossVectors(forward, u).cross(UP);
    if (d.lengthSq() < 1e-10) d.set(forward.x, 0, forward.z);
    if (d.dot(forward) < 0) d.negate();
    return Math.atan2(-d.x, -d.z);
  }

  /**
   * Walks `dRight` / `dForward` metres in the tangent plane at `p`, then resolves obstacles. Mutates `p` (stays on the
   * sphere) and `forward` (parallel-transported, stays a unit tangent).
   */
  move(p: Vector3, forward: Vector3, dRight: number, dForward: number): void {
    const u0 = this.up(p, new Vector3());
    const right = new Vector3().crossVectors(forward, u0).normalize();
    p.addScaledVector(right, dRight).addScaledVector(forward, dForward);
    this.project(p);
    this.resolve(p);
    const u1 = this.up(p, new Vector3());
    // Parallel transport: rotate the heading with the rotation that takes the old normal onto the new one.
    forward.applyQuaternion(tQ.setFromUnitVectors(u0, u1));
    forward.addScaledVector(u1, -forward.dot(u1)).normalize();
  }

  /** Pushes `p` out of every obstacle shape (a few relaxation passes handle corners), keeping it on the sphere. */
  resolve(p: Vector3): void {
    const r = this.bodyRadius;
    for (let pass = 0; pass < 4; pass++) {
      let moved = false;
      for (const o of this.obstacles) {
        if (p.distanceTo(o.origin) > o.reach + r + 0.5) continue;
        const l = tA.copy(p).applyMatrix4(o.inverse);
        let hit = false;
        for (const c of o.circles) {
          const dx = l.x - c.x;
          const dz = l.z - c.z;
          const d = Math.hypot(dx, dz);
          const min = c.r + r;
          if (d >= min) continue;
          const nx = d > 1e-9 ? dx / d : 1;
          const nz = d > 1e-9 ? dz / d : 0;
          l.x = c.x + nx * min;
          l.z = c.z + nz * min;
          hit = true;
        }
        for (const s of o.segments) {
          const ex = s.bx - s.ax;
          const ez = s.bz - s.az;
          const len2 = ex * ex + ez * ez;
          const t = len2 > 0 ? Math.min(1, Math.max(0, ((l.x - s.ax) * ex + (l.z - s.az) * ez) / len2)) : 0;
          const cx = s.ax + ex * t;
          const cz = s.az + ez * t;
          const dx = l.x - cx;
          const dz = l.z - cz;
          const d = Math.hypot(dx, dz);
          const min = s.half + r;
          if (d >= min) continue;
          // Centre exactly on the segment: leave along its normal.
          const nx = d > 1e-9 ? dx / d : -ez / Math.sqrt(len2 || 1);
          const nz = d > 1e-9 ? dz / d : ex / Math.sqrt(len2 || 1);
          l.x = cx + nx * min;
          l.z = cz + nz * min;
          hit = true;
        }
        if (!hit) continue;
        p.copy(l.applyMatrix4(o.frame));
        this.project(p);
        moved = true;
      }
      if (!moved) break;
    }
  }

  /** True when `p` overlaps an obstacle (spawn checks, tests). */
  blocked(p: Vector3): boolean {
    const q = p.clone();
    this.resolve(q);
    return q.distanceTo(p) > 1e-6;
  }
}
