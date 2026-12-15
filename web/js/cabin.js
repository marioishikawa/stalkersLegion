/**
 * Every rocket's way in: a hatch in the side, a flight of stairs up to it,
 * and a cabin with seats.
 *
 * The hull is built in three pieces so the door is a real hole: below the
 * door, above it, and a ring at door height with the doorway left out. The
 * hatch is the missing piece of that ring, hung on a hinge, and it swings
 * out when someone comes up the stairs. Inside: a floor, a ceiling lamp, a
 * small console and the seats, facing out of the door.
 *
 * Angles follow three.js cylinders: theta 0 points along +z, and a point on
 * the hull at theta is (sin theta, cos theta) times the radius.
 */
(function (SL) {
  'use strict';

  /** Between the fins of every rocket. */
  const THETA = Math.PI / 4;
  const DOOR_H = 2.1;
  const RISE = 0.3, RUN = 0.42, STAIR_W = 1.1, LANDING = 1.3;

  const Cabin = {
    THETA,

    /**
     * The hull, the hatch and the inside.
     *
     * o: { mat, rBottom, rTop, height, baseY, doorY, seats, seatColor }
     * Returns { group, hatch, open(t), doorOut, seatEyes, seatSpots, rDoor }
     * - everything in the rocket's own frame.
     */
    build(o) {
      const g = new THREE.Group();
      const rAt = (y) => SL.lerp(o.rBottom, o.rTop, (y - o.baseY) / o.height);
      const seg = 28;
      const y0 = o.doorY, y1 = o.doorY + DOOR_H, top = o.baseY + o.height;
      const rDoor = rAt(y0 + DOOR_H / 2);
      // The doorway: about 0.95 m of the hull's circumference.
      const gap = Math.min(1.2, 0.95 / rDoor);

      const lower = new THREE.Mesh(new THREE.CylinderGeometry(rAt(y0), o.rBottom, y0 - o.baseY, seg), o.mat);
      lower.position.y = (o.baseY + y0) / 2;
      g.add(lower);
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(rAt(y1), rAt(y0), DOOR_H, seg, 1, true,
        THETA + gap / 2, Math.PI * 2 - gap), o.mat);
      ring.position.y = (y0 + y1) / 2;
      g.add(ring);
      const upper = new THREE.Mesh(new THREE.CylinderGeometry(o.rTop, rAt(y1), top - y1, seg), o.mat);
      upper.position.y = (y1 + top) / 2;
      g.add(upper);

      // Inside: walls, floor, ceiling, a lamp.
      // Lit from within: the cabin lamp, faked with a glow of its own.
      const wallMat = new THREE.MeshLambertMaterial({ color: 0x6a7378, emissive: 0x4a5258, side: THREE.BackSide });
      // With the doorway left out, so you can see out of it from the seat.
      const wall = new THREE.Mesh(new THREE.CylinderGeometry(rAt(y1) - 0.05, rAt(y0) - 0.05, DOOR_H, seg, 1, true,
        THETA + gap / 2, Math.PI * 2 - gap), wallMat);
      wall.position.y = (y0 + y1) / 2;
      g.add(wall);
      const floorMat = new THREE.MeshLambertMaterial({ color: 0x3a4044, emissive: 0x2a3034, side: THREE.DoubleSide });
      const floor = new THREE.Mesh(new THREE.CircleGeometry(rAt(y0) - 0.04, seg), floorMat);
      floor.rotation.x = -Math.PI / 2;
      floor.position.y = y0 + 0.01;
      g.add(floor);
      const ceiling = new THREE.Mesh(new THREE.CircleGeometry(rAt(y1) - 0.04, seg), floorMat);
      ceiling.rotation.x = Math.PI / 2;
      ceiling.position.y = y1 - 0.01;
      g.add(ceiling);
      const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.05, 14),
        new THREE.MeshBasicMaterial({ color: 0xfff2c8 }));
      lamp.position.y = y1 - 0.04;
      g.add(lamp);

      const out = new THREE.Vector3(Math.sin(THETA), 0, Math.cos(THETA));
      const side = new THREE.Vector3(Math.cos(THETA), 0, -Math.sin(THETA));

      // A console on the back wall, lit up.
      const back = out.clone().multiplyScalar(-(rAt(y0) - 0.25));
      const desk = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.7, 0.25), new THREE.MeshLambertMaterial({ color: 0x2c3236 }));
      desk.position.set(back.x, y0 + 1.35, back.z);
      desk.rotation.y = THETA;
      g.add(desk);
      const screenMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.4), new THREE.MeshBasicMaterial({ color: 0x40d0a0 }));
      screenMesh.position.set(back.x + out.x * 0.13, y0 + 1.4, back.z + out.z * 0.13);
      screenMesh.rotation.y = THETA;
      g.add(screenMesh);

      // The seats, side by side, facing out of the door.
      const seatMat = new THREE.MeshLambertMaterial({ color: o.seatColor || 0x2a4f8a });
      seatMat.emissive = new THREE.Color(o.seatColor || 0x2a4f8a).multiplyScalar(0.35);
      const frame = new THREE.MeshLambertMaterial({ color: 0x8a9096 });
      const seatEyes = [], seatSpots = [];
      const n = o.seats || 1;
      const spread = n > 1 ? Math.min(0.48, rDoor * 0.34) : 0;
      for (let i = 0; i < n; i++) {
        const k = n > 1 ? (i ? 1 : -1) : 0;
        const c = out.clone().multiplyScalar(-rDoor * 0.22).addScaledVector(side, k * spread);
        const seat = new THREE.Group();
        const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.12, 0.5), seatMat);
        cushion.position.y = 0.5;
        seat.add(cushion);
        const backrest = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.75, 0.1), seatMat);
        backrest.position.set(0, 0.92, -0.24);
        backrest.rotation.x = -0.12;
        seat.add(backrest);
        const head = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.2, 0.1), seatMat);
        head.position.set(0, 1.4, -0.3);
        seat.add(head);
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.45, 8), frame);
        post.position.y = 0.22;
        seat.add(post);
        for (const s of [1, -1]) {
          const arm = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.4), frame);
          arm.position.set(s * 0.26, 0.72, -0.02);
          seat.add(arm);
        }
        seat.position.set(c.x, y0, c.z);
        seat.rotation.y = THETA;
        g.add(seat);
        seatSpots.push(new THREE.Vector3(c.x, y0, c.z));
        seatEyes.push(new THREE.Vector3(c.x + out.x * 0.1, y0 + 1.25, c.z + out.z * 0.1));
      }

      // The hatch: the piece of hull the doorway leaves out, on a hinge.
      const hatchMat = o.hatchMat || o.mat;
      const panel = new THREE.Mesh(new THREE.CylinderGeometry(rAt(y1) + 0.01, rAt(y0) + 0.01, DOOR_H, 6, 1, true,
        THETA - gap / 2, gap), hatchMat.clone ? Object.assign(hatchMat.clone(), { side: THREE.DoubleSide }) : hatchMat);
      const hingeTheta = THETA + gap / 2;
      const hinge = new THREE.Vector3(Math.sin(hingeTheta) * rDoor, (y0 + y1) / 2, Math.cos(hingeTheta) * rDoor);
      panel.position.set(-hinge.x, 0, -hinge.z);
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.3, 0.05), new THREE.MeshLambertMaterial({ color: 0x222222 }));
      const ht = THETA - gap * 0.3;
      handle.position.set(Math.sin(ht) * (rDoor + 0.06) - hinge.x, 0, Math.cos(ht) * (rDoor + 0.06) - hinge.z);
      const pivot = new THREE.Group();
      pivot.position.copy(hinge);
      pivot.add(panel);
      pivot.add(handle);
      g.add(pivot);
      // Which way is out depends on the hinge side: pick the turn that moves
      // the middle of the hatch away from the hull.
      const mid = new THREE.Vector3(Math.sin(THETA) * rDoor - hinge.x, 0, Math.cos(THETA) * rDoor - hinge.z);
      const turned = mid.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), 1.6).add(hinge);
      const sign = Math.hypot(turned.x, turned.z) > rDoor ? 1 : -1;

      const doorOut = out.clone().multiplyScalar(rDoor + 0.75);
      doorOut.y = y0;

      return {
        group: g, rDoor, doorY: y0, seatEyes, seatSpots, doorOut, out, side,
        openness: 0,
        /** 0 shut, 1 wide open. */
        open(t) { this.openness = t; pivot.rotation.y = sign * 1.75 * t; }
      };
    },

    /**
     * Stairs from the ground up to the door: a landing in front of the hatch
     * and a straight flight running down beside the hull, with rails.
     *
     * o: { rDoor, doorY, baseY, mat } in the rocket's frame. Returns
     * { group, heightAt(x, z) } - heightAt answers in that frame, for walking.
     */
    stairs(o) {
      const g = new THREE.Group();
      const mat = o.mat || new THREE.MeshLambertMaterial({ color: 0x8a9096 });
      const rail = new THREE.MeshLambertMaterial({ color: 0xc9a227 });
      const out = new THREE.Vector3(Math.sin(THETA), 0, Math.cos(THETA));
      // Down towards +z, clear of the side boosters and fins.
      const side = new THREE.Vector3(-Math.cos(THETA), 0, Math.sin(THETA));
      const inner = o.rDoor + 0.05;
      const lc = out.clone().multiplyScalar(inner + LANDING / 2);
      const rise = o.doorY - o.baseY;
      const steps = Math.max(2, Math.round(rise / RISE));
      const stepRise = rise / steps;

      const place = (mesh, along, across, y) => {
        mesh.position.set(lc.x + side.x * along + out.x * across, y, lc.z + side.z * along + out.z * across);
        mesh.rotation.y = THETA;
        g.add(mesh);
      };
      // The landing, on two legs.
      place(new THREE.Mesh(new THREE.BoxGeometry(LANDING + STAIR_W, 0.14, LANDING), mat), STAIR_W / 2, 0, o.doorY - 0.07);
      for (const a of [-LANDING / 2 + 0.1, LANDING / 2 + STAIR_W - 0.1]) {
        place(new THREE.Mesh(new THREE.BoxGeometry(0.1, rise, 0.1), mat), a, LANDING / 2 - 0.1, o.baseY + rise / 2);
      }
      // The flight, running along the hull from the landing's far end.
      const across = LANDING / 2 - STAIR_W / 2 + 0.05;
      for (let i = 1; i <= steps; i++) {
        const y = o.doorY - i * stepRise;
        const along = LANDING / 2 + STAIR_W + (i - 0.5) * RUN;
        const tread = new THREE.Mesh(new THREE.BoxGeometry(RUN, 0.08, STAIR_W), mat);
        place(tread, along, across, y - 0.04);
      }
      const runLen = steps * RUN;
      const slope = Math.atan2(rise, runLen);
      for (const k of [-1, 1]) {
        const stringer = new THREE.Mesh(new THREE.BoxGeometry(Math.hypot(runLen, rise), 0.18, 0.06), mat);
        place(stringer, LANDING / 2 + STAIR_W + runLen / 2, across + k * STAIR_W / 2, o.baseY + rise / 2 - 0.1);
        stringer.rotation.set(0, THETA, 0);
        stringer.rotateZ(-slope);
        const handrail = new THREE.Mesh(new THREE.BoxGeometry(Math.hypot(runLen, rise), 0.05, 0.05), rail);
        place(handrail, LANDING / 2 + STAIR_W + runLen / 2, across + k * STAIR_W / 2, o.baseY + rise / 2 + 0.95);
        handrail.rotation.set(0, THETA, 0);
        handrail.rotateZ(-slope);
      }
      // A rail round the outside of the landing.
      const lr = new THREE.Mesh(new THREE.BoxGeometry(LANDING + STAIR_W, 0.05, 0.05), rail);
      place(lr, STAIR_W / 2, LANDING / 2, o.doorY + 0.95);
      for (const a of [-LANDING / 2, LANDING / 2 + STAIR_W / 2]) {
        place(new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.95, 0.05), rail), a, LANDING / 2, o.doorY + 0.48);
      }

      return {
        group: g,
        /** Height of the stair or landing under (x, z), or -Infinity. */
        heightAt(x, z) {
          const dx = x - lc.x, dz = z - lc.z;
          const a = dx * side.x + dz * side.z;
          const c = dx * out.x + dz * out.z;
          if (c > -LANDING / 2 - 0.1 && c < LANDING / 2 && a > -LANDING / 2 && a < LANDING / 2 + STAIR_W) return o.doorY;
          const along = a - (LANDING / 2 + STAIR_W);
          if (along >= 0 && along < runLen && Math.abs(c - across) < STAIR_W / 2) {
            return o.doorY - (along / runLen) * rise;
          }
          return -Infinity;
        }
      };
    },

    /** A seated person (the fisherman), from People's standing figure. */
    seated(diving) {
      if (!SL.People || !SL.People.figure) return null;
      const f = SL.People.figure(diving);
      // Legs forward, at the knee... near enough: out level from the hips.
      for (let i = 0; i < 2; i++) {
        const leg = f.children[i];
        leg.rotation.x = Math.PI / 2;
        leg.position.set(leg.position.x, 0.85, 0.4);
      }
      if (!diving) f.remove(f.children[f.children.length - 1]);   // no rod in a rocket
      return f;
    },

    /** Put a seated figure in seat i of a built cabin. */
    sit(cabin, figure, i) {
      const s = cabin.seatSpots[i];
      figure.position.set(s.x, s.y + 0.55 - 0.85, s.z);
      figure.rotation.y = THETA;
      cabin.group.add(figure);
    }
  };

  SL.Cabin = Cabin;
})(window.SL);
