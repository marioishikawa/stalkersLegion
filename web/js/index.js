/**
 * The databank.
 *
 * Scanning a creature records it here. Each entry draws the animal's actual
 * silhouette - not an illustration, but the same profile function the mesh is
 * lofted from, so the outline in the index and the body in the water come from
 * one set of numbers. Anything unscanned stays a blank card.
 */
(function (SL) {
  'use strict';

  // Drawn at twice the size it is shown at, so the lines stay crisp.
  const CARD_W = 240;
  const CARD_H = 144;
  const DPR = 2;

  const DIET_LABEL = {
    grazer: 'Grazer',
    scavenger: 'Scavenger',
    carnivore: 'Carnivore',
    mammal: 'Air breather',
    whale: 'Filter feeder',
    ambusher: 'Ambush hunter',
    stinger: 'Stinger'
  };

  const _c = new THREE.Color();
  const css = (colour) => '#' + colour.getHexString();
  const shade = (colour, f) => css(_c.copy(colour).multiplyScalar(f));

  /**
   * Draws the animal, side on, from its own shape numbers.
   *
   * Not a silhouette. Every part the body builder puts on the mesh gets drawn
   * here as its own piece in its own colour - fins behind the body, a gradient
   * down the flank from back to belly, stripes, spines, legs, antennae, a
   * mouth and an eye - so the card is a picture of the fish rather than the
   * shape of one. It is all computed in units of body length and fitted with a
   * single uniform scale, so the proportions stay the animal's real ones.
   */
  function drawFish(ctx, species, known) {
    if (species.profile === 'star') { drawStar(ctx, species, known); return; }
    if (species.profile === 'seahorse') { drawSeahorse(ctx, species, known); return; }
    if (species.profile === 'jelly') { drawJelly(ctx, species, known); return; }
    if (species.profile === 'squid' || species.profile === 'octopus') { drawCephalopod(ctx, species, known); return; }
    const S = species.shape;
    const steps = 44;

    // Half-height along the spine, in fractions of body length.
    const spine = [];
    let maxHalf = 0;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const { h } = SL.profileAt(species.profile, t, S.bellyPosition);
      const nose = Math.pow(Math.min(t / 0.2, 1), 0.35 + S.noseSharpness * 0.9);
      const half = h * S.height * nose;
      spine.push([t, half]);
      maxHalf = Math.max(maxHalf, half);
    }
    const halfAt = (t) => spine[SL.clamp(Math.round(t * steps), 0, steps)][1];

    const dorsalPeak = S.dorsalFin > 0.02
      ? SL.profileAt(species.profile, 0.5, S.bellyPosition).h * S.height + S.dorsalFin
      : 0;
    const ventralPeak = S.ventralFin > 0.02
      ? SL.profileAt(species.profile, 0.6, S.bellyPosition).h * S.height + S.ventralFin
      : 0;
    // Long jointed legs splay fore and aft and stand the body up off the
    // floor, so the card makes room for them on both axes.
    const jointed = S.legStyle === 'jointed' && S.legPairs > 0;
    const legSpan = jointed ? S.legScale * 0.42 : 0;
    const kneeRise = jointed ? S.legScale * 0.22 : 0;
    const legDrop = jointed ? (S.legStance || 0.4) : (S.legPairs > 0 ? S.legScale * 1.1 : 0);

    /**
     * A serpent is drawn in an S.
     *
     * Side on and straight, three and a half metres of snake is a horizontal
     * line with an eye at one end, which tells you nothing. Laying the spine
     * along a wave says "snake" before the caption does - and because every
     * part of the card is placed through this, the fin, the bands and the eye
     * all ride the curve with it.
     */
    const waveAmp = S.bodySegments > 1 ? 0.11 : 0;
    const wave = (t) => (waveAmp ? Math.sin(t * Math.PI * 1.8) * waveAmp : 0);

    const halfExtent = Math.max(maxHalf, S.tailHeight, dorsalPeak, ventralPeak, legDrop,
      maxHalf + kneeRise, 0.02) + waveAmp;
    // Claws reach out past the nose, so the card makes room in front.
    const clawSpan = S.claws > 0 ? S.claws * 0.95 : 0;
    const totalLength = 1 + S.tailSweep + legSpan * 2 + clawSpan;

    const scale = Math.min((CARD_W - 16) / totalLength, (CARD_H - 14) / (halfExtent * 2));
    const originX = (CARD_W - totalLength * scale) / 2;
    const midY = CARD_H / 2;

    const px = (t) => originX + (t + legSpan + clawSpan) * scale;
    /** `t` is where along the body this point sits, and rides the curve. */
    const py = (v, t) => midY + (v + (t === undefined ? 0 : wave(t))) * scale;

    // An unscanned entry keeps its slot and gives nothing away: one flat grey.
    const flat = 'rgba(125, 148, 154, 0.22)';
    const back = known ? species.backColor : null;
    const belly = known ? species.bellyColor : null;
    const fin = known ? species.finColor : null;

    const bodyPath = () => {
      ctx.beginPath();
      ctx.moveTo(px(0), py(0, 0));
      for (const [t, half] of spine) ctx.lineTo(px(t), py(-half, t));
      for (let i = spine.length - 1; i >= 0; i--) ctx.lineTo(px(spine[i][0]), py(spine[i][1], spine[i][0]));
      ctx.closePath();
    };

    // --- Fins, behind the body ------------------------------------------------
    ctx.fillStyle = known ? shade(fin, 1) : flat;

    // Tail, swept off the end and forked by its own number.
    const tailX = 1 + S.tailSweep;
    ctx.beginPath();
    ctx.moveTo(px(0.97), py(-halfAt(0.97), 0.97));
    ctx.lineTo(px(tailX), py(-S.tailHeight, tailX));
    ctx.lineTo(px(1 + S.tailSweep * (1 - SL.clamp(S.tailFork, 0, 0.95))), py(0, 1));
    ctx.lineTo(px(tailX), py(S.tailHeight, tailX));
    ctx.lineTo(px(0.97), py(halfAt(0.97), 0.97));
    ctx.closePath();
    ctx.fill();

    if (dorsalPeak > 0) {
      ctx.beginPath();
      ctx.moveTo(px(0.34), py(-halfAt(0.34), 0.34));
      ctx.lineTo(px(0.53), py(-dorsalPeak, 0.53));
      ctx.lineTo(px(0.72), py(-halfAt(0.72), 0.72));
      ctx.closePath();
      ctx.fill();
    }

    if (ventralPeak > 0) {
      ctx.beginPath();
      ctx.moveTo(px(0.45), py(halfAt(0.45), 0.45));
      ctx.lineTo(px(0.6), py(ventralPeak, 0.6));
      ctx.lineTo(px(0.75), py(halfAt(0.75), 0.75));
      ctx.closePath();
      ctx.fill();
    }

    // Long legs: up to a knee above the shell, then down to the floor.
    if (jointed) {
      ctx.strokeStyle = known ? shade(fin, 0.8) : flat;
      ctx.lineWidth = Math.max(1.5, scale * 0.03);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      for (let i = 0; i < S.legPairs; i++) {
        const t = SL.lerp(0.25, 0.7, S.legPairs > 1 ? i / (S.legPairs - 1) : 0.5);
        const lean = S.legPairs > 1 ? SL.lerp(-1, 1, i / (S.legPairs - 1)) : 0;
        ctx.moveTo(px(t), py(0, t));
        ctx.lineTo(px(t + lean * legSpan * 0.5), py(-halfAt(t) - kneeRise, t));
        ctx.lineTo(px(t + lean * legSpan), py(legDrop, t));
      }
      ctx.stroke();
    }

    // Claws: an arm forward from behind the head, and a fat pincer.
    if (S.claws > 0) {
      const t0 = 0.14;
      const y0 = halfAt(t0) * 0.3;
      const tip = -S.claws * 0.95;
      ctx.strokeStyle = known ? css(back) : flat;
      ctx.lineWidth = Math.max(2, scale * 0.04);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(px(t0), py(y0, t0));
      ctx.lineTo(px(tip * 0.45), py(y0 + 0.02, 0));
      ctx.stroke();
      ctx.fillStyle = known ? css(back) : flat;
      ctx.beginPath();
      ctx.ellipse(px(tip * 0.72), py(y0, 0), S.claws * 0.32 * scale, S.claws * 0.12 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = known ? shade(back, 0.5) : flat;
      ctx.lineWidth = Math.max(1, scale * 0.012);
      ctx.beginPath();
      ctx.moveTo(px(tip * 0.55), py(y0, 0));
      ctx.lineTo(px(tip), py(y0, 0));
      ctx.stroke();
    }

    // Legs, for the things that have them.
    if (S.legPairs > 0 && !jointed) {
      ctx.strokeStyle = known ? shade(fin, 0.8) : flat;
      ctx.lineWidth = Math.max(1.5, scale * 0.018);
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let i = 0; i < S.legPairs; i++) {
        const t = SL.lerp(0.28, 0.62, S.legPairs > 1 ? i / (S.legPairs - 1) : 0.5);
        const root = halfAt(t) * 0.75;
        ctx.moveTo(px(t), py(root, t));
        ctx.lineTo(px(t - S.legScale * 0.25), py(root + S.legScale * 1.05, t));
      }
      ctx.stroke();
    }

    // --- The body -------------------------------------------------------------
    if (known) {
      const grad = ctx.createLinearGradient(0, py(-maxHalf - waveAmp), 0, py(maxHalf + waveAmp));
      grad.addColorStop(0, shade(back, 0.85));
      grad.addColorStop(0.45, css(back));
      grad.addColorStop(1, css(belly));
      ctx.fillStyle = grad;
    } else {
      ctx.fillStyle = flat;
    }
    bodyPath();
    ctx.fill();

    // Stripes, clipped to the flank.
    if (known && S.stripes > 0) {
      ctx.save();
      bodyPath();
      ctx.clip();
      ctx.fillStyle = shade(back, 0.62);
      for (let i = 0; i < S.stripes; i++) {
        const t = SL.lerp(0.16, 0.82, S.stripes > 1 ? i / (S.stripes - 1) : 0.5);
        ctx.fillRect(px(t) - scale * 0.018, py(-halfExtent, t), scale * 0.036, halfExtent * 2 * scale);
      }
      ctx.restore();
    }

    // Spots, where the body puts them, and the false eye by the tail.
    if (known && S.spots > 0) {
      ctx.save();
      bodyPath();
      ctx.clip();
      ctx.fillStyle = css(species.spotColor || species.backColor.clone().multiplyScalar(0.4));
      for (let i = 0; i < Math.min(S.spots, 24); i++) {
        const t = SL.lerp(0.16, 0.88, (i * 0.6180339887) % 1);
        const lift = ((i * 0.7548776662 + 0.31) % 1) * 1.5 - 0.55;
        ctx.beginPath();
        ctx.arc(px(t), py(-halfAt(t) * lift, t), Math.max(1.5, scale * (S.spotSize || 0.028)), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    if (known && S.eyespot) {
      const t = 0.86;
      ctx.fillStyle = css(species.eyespotColor || new THREE.Color(1.0, 0.48, 0.10));
      ctx.beginPath();
      ctx.arc(px(t), py(-halfAt(t) * 0.15, t), scale * 0.05, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#080808';
      ctx.beginPath();
      ctx.arc(px(t), py(-halfAt(t) * 0.15, t), scale * 0.028, 0, Math.PI * 2);
      ctx.fill();
    }

    // The lure, if it fishes with one: a rod off the forehead, a light on it.
    if (S.lure) {
      const t0 = 0.12;
      const rootY = -halfAt(t0) * 0.92;
      ctx.strokeStyle = known ? shade(species.finColor, 0.8) : flat;
      ctx.lineWidth = Math.max(1.2, scale * 0.012);
      ctx.beginPath();
      ctx.moveTo(px(t0), py(rootY, t0));
      ctx.quadraticCurveTo(px(t0 - 0.12), py(rootY - 0.2, t0), px(t0 - 0.17), py(rootY - 0.13, t0));
      ctx.stroke();
      ctx.fillStyle = known ? css(species.lureColor || new THREE.Color(0.45, 1.0, 0.85)) : flat;
      ctx.beginPath();
      ctx.arc(px(t0 - 0.18), py(rootY - 0.115, t0), scale * 0.04, 0, Math.PI * 2);
      ctx.fill();
    }

    // Spines along the back.
    if (S.backSpikes > 0) {
      ctx.fillStyle = known ? shade(fin, 0.75) : flat;
      for (let i = 0; i < S.backSpikes; i++) {
        const t = SL.lerp(0.25, 0.8, S.backSpikes > 1 ? i / (S.backSpikes - 1) : 0.5);
        const top = -halfAt(t);
        ctx.beginPath();
        ctx.moveTo(px(t - 0.03), py(top, t));
        ctx.lineTo(px(t), py(top - 0.075, t));
        ctx.lineTo(px(t + 0.03), py(top, t));
        ctx.closePath();
        ctx.fill();
      }
    }

    // The outline, which is what makes it read as drawn rather than cut out.
    ctx.strokeStyle = known ? shade(back, 0.45) : 'rgba(125, 148, 154, 0.35)';
    ctx.lineWidth = Math.max(1.5, scale * 0.01);
    ctx.lineJoin = 'round';
    bodyPath();
    ctx.stroke();

    // --- The face -------------------------------------------------------------
    const eyeT = SL.clamp(S.eyePosition, 0.04, 0.4);
    const eyeHalf = halfAt(eyeT);

    // Held inside the outline. On something as thin as the Stick Fish the
    // body is barely thicker than the eye, and an unclamped one floats off it.
    const eyeY = SL.clamp(-eyeHalf * (1 - S.eyeHeight * 2) * 0.9,
      -eyeHalf * 0.55, eyeHalf * 0.55);
    const eyeR = Math.min(Math.max(2, S.eyeSize * scale), Math.max(2, eyeHalf * scale * 0.5));

    // Mouth: a short line back from the nose along the jaw.
    ctx.strokeStyle = known ? shade(back, 0.4) : 'rgba(125, 148, 154, 0.3)';
    ctx.lineWidth = Math.max(1.2, scale * 0.008);
    ctx.beginPath();
    ctx.moveTo(px(0.005), py(halfAt(0.02) * 0.15, 0.005));
    ctx.lineTo(px(0.10 + S.jawLength), py(halfAt(0.12) * 0.55, 0.10 + S.jawLength));
    ctx.stroke();

    if (known && S.eyeRing) {
      ctx.fillStyle = 'rgba(245, 248, 246, 0.92)';
      ctx.beginPath();
      ctx.arc(px(eyeT), py(eyeY, eyeT), eyeR * 1.7, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = known ? css(species.eyeColor) : 'rgba(125, 148, 154, 0.45)';
    ctx.beginPath();
    ctx.arc(px(eyeT), py(eyeY, eyeT), eyeR, 0, Math.PI * 2);
    ctx.fill();

    if (known) {
      // A catchlight. Two pixels of white is the difference between an eye and
      // a hole.
      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.beginPath();
      ctx.arc(px(eyeT) - eyeR * 0.3, py(eyeY, eyeT) - eyeR * 0.3, Math.max(1, eyeR * 0.33), 0, Math.PI * 2);
      ctx.fill();
    }

    // Antennae, for the crustaceans.
    if (S.antennae > 0.01) {
      ctx.strokeStyle = known ? shade(fin, 0.8) : flat;
      ctx.lineWidth = Math.max(1.2, scale * 0.01);
      ctx.beginPath();
      ctx.moveTo(px(0.1), py(-halfAt(0.1), 0.1));
      ctx.lineTo(px(-S.antennae * 0.5), py(-S.antennae * 0.3, 0));
      ctx.moveTo(px(0.1), py(-halfAt(0.1) * 0.4, 0.1));
      ctx.lineTo(px(-S.antennae * 0.45), py(-S.antennae * 0.05, 0));
      ctx.stroke();
    }
  }

  /**
   * A starfish, from above - side on it would be a line.
   *
   * Drawn from the same numbers as the body: the arm count, how broad an arm
   * is, and the size of the middle, with the row of pale bumps down each arm.
   */
  function drawStar(ctx, species, known) {
    const S = species.shape;
    const arms = Math.max(3, Math.round(S.arms || 5));
    const cx = CARD_W / 2, cy = CARD_H / 2;
    const reach = CARD_H * 0.44;
    const inner = reach * Math.max(S.armWidth * 1.15, S.discRadius * 0.9);
    const flat = 'rgba(125, 148, 154, 0.22)';

    // Slightly rotated so one arm points up, as a starfish is usually pictured.
    const point = (i, radius) => {
      const angle = -Math.PI / 2 + (i / (arms * 2)) * Math.PI * 2;
      return [cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius];
    };

    ctx.beginPath();
    for (let i = 0; i < arms * 2; i++) {
      const [x, y] = point(i, i % 2 === 0 ? reach : inner);
      if (i === 0) ctx.moveTo(x, y);
      else {
        // Rounded between arms, so it reads as soft rather than as a badge.
        const [mx, my] = point(i - 0.5, (i % 2 === 0 ? reach : inner) * 0.5 + (i % 2 === 0 ? inner : reach) * 0.5);
        ctx.quadraticCurveTo(mx, my, x, y);
      }
    }
    const [mx, my] = point(arms * 2 - 0.5, (reach + inner) * 0.5);
    const [x0, y0] = point(0, reach);
    ctx.quadraticCurveTo(mx, my, x0, y0);
    ctx.closePath();

    if (!known) { ctx.fillStyle = flat; ctx.fill(); return; }

    const gradient = ctx.createRadialGradient(cx, cy, 0, cx, cy, reach);
    gradient.addColorStop(0, shade(species.backColor, 0.9));
    gradient.addColorStop(0.55, shade(species.backColor, 1));
    gradient.addColorStop(1, shade(species.bellyColor, 1));
    ctx.fillStyle = gradient;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = shade(species.backColor, 0.55);
    ctx.stroke();

    // The bumps down each arm, and one in the middle.
    ctx.fillStyle = shade(species.finColor, 1);
    for (let a = 0; a < arms; a++) {
      for (let k = 1; k <= 3; k++) {
        const t = k / 4.2;
        const [x, y] = point(a * 2, reach * t);
        ctx.beginPath();
        ctx.arc(x, y, reach * 0.055 * (1.25 - t), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.beginPath();
    ctx.arc(cx, cy, reach * 0.06, 0, Math.PI * 2);
    ctx.fill();
  }

  /**
   * A seahorse, side on and standing up, from the same layout its body is
   * built from - torso rings, the curl of the tail, the head and snout, the
   * crown, the fin on its back.
   */
  function drawSeahorse(ctx, species, known) {
    const S = species.shape;
    const L = SL.seahorseLayout(S);
    const flat = 'rgba(125, 148, 154, 0.22)';

    const top = L.head.y + 0.11, bottom = -0.46;
    const front = L.snoutTip.z + 0.03, rear = -0.17;
    const scale = Math.min((CARD_H - 12) / (top - bottom), (CARD_W - 16) / (front - rear));
    const cx = CARD_W / 2 - ((front + rear) / 2) * scale;
    const cy = CARD_H / 2 + ((top + bottom) / 2) * scale;
    const X = (z) => cx + z * scale;
    const Y = (y) => cy - y * scale;

    const back = known ? css(species.backColor) : flat;
    const fin = known ? css(species.finColor) : flat;
    const pale = known ? css(species.bellyColor) : flat;
    const line = known ? shade(species.backColor, 0.45) : 'rgba(125, 148, 154, 0.35)';
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // The fin on its back, behind everything.
    const f = L.fin;
    ctx.fillStyle = fin;
    ctx.beginPath();
    ctx.moveTo(X(L.torso[2].z - L.torso[2].d * 0.9), Y(f.top));
    ctx.lineTo(X(L.torso[2].z - L.torso[2].d - f.reach), Y(f.top - 0.02));
    ctx.lineTo(X(L.torso[3].z - L.torso[3].d - f.reach * 0.9), Y(f.bottom));
    ctx.lineTo(X(L.torso[3].z - L.torso[3].d * 0.9), Y(f.bottom));
    ctx.closePath();
    ctx.fill();

    // The tail, as the chain of rings it is.
    for (let i = 0; i < L.tail.length - 1; i++) {
      const a = L.tail[i], b = L.tail[i + 1];
      for (let k = 0; k < 3; k++) {
        const t = k / 3;
        ctx.fillStyle = known ? ((i + k) % 2 ? back : shade(species.backColor, 0.72)) : flat;
        ctx.beginPath();
        ctx.arc(X(SL.lerp(a.z, b.z, t)), Y(SL.lerp(a.y, b.y, t)), SL.lerp(a.r, b.r, t) * 1.15 * scale, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // The torso: down the front edge, back up the rear.
    ctx.beginPath();
    L.torso.forEach((r, i) => (i ? ctx.lineTo : ctx.moveTo).call(ctx, X(r.z + r.d), Y(r.y)));
    for (let i = L.torso.length - 1; i >= 0; i--) ctx.lineTo(X(L.torso[i].z - L.torso[i].d), Y(L.torso[i].y));
    ctx.closePath();
    if (known) {
      const grad = ctx.createLinearGradient(X(rear), 0, X(0.12), 0);
      grad.addColorStop(0, shade(species.backColor, 0.85));
      grad.addColorStop(0.55, back);
      grad.addColorStop(1, pale);
      ctx.fillStyle = grad;
    } else {
      ctx.fillStyle = flat;
    }
    ctx.fill();
    if (known) { ctx.strokeStyle = line; ctx.lineWidth = 1.5; ctx.stroke(); }

    // Bony rings across the torso.
    if (known) {
      ctx.strokeStyle = shade(species.backColor, 0.65);
      ctx.lineWidth = 1;
      for (let i = 1; i < 8; i++) {
        const y = SL.lerp(L.torso[0].y, L.torso[L.torso.length - 1].y, i / 8);
        let r = L.torso[0];
        for (const ring of L.torso) if (ring.y >= y) r = ring;
        ctx.beginPath();
        ctx.moveTo(X(r.z - r.d * 0.85), Y(y));
        ctx.lineTo(X(r.z + r.d * 0.85), Y(y - 0.01));
        ctx.stroke();
      }
    }

    // Head, snout and crown.
    ctx.fillStyle = back;
    ctx.beginPath();
    ctx.ellipse(X(L.head.z), Y(L.head.y), L.head.r * 1.15 * scale, L.head.r * 0.9 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = known ? back : flat;
    ctx.lineWidth = L.snoutRadius * 1.6 * scale;
    ctx.beginPath();
    ctx.moveTo(X(L.snoutFrom.z), Y(L.snoutFrom.y));
    ctx.lineTo(X(L.snoutTip.z), Y(L.snoutTip.y));
    ctx.stroke();
    ctx.fillStyle = back;
    ctx.beginPath();
    ctx.moveTo(X(L.head.z - 0.035), Y(L.head.y + 0.05));
    ctx.lineTo(X(L.head.z - 0.02), Y(L.head.y + 0.105));
    ctx.lineTo(X(L.head.z), Y(L.head.y + 0.07));
    ctx.lineTo(X(L.head.z + 0.02), Y(L.head.y + 0.1));
    ctx.lineTo(X(L.head.z + 0.03), Y(L.head.y + 0.05));
    ctx.closePath();
    ctx.fill();

    if (!known) return;

    // Spots and knobs, from the same counts the body uses.
    ctx.fillStyle = pale;
    for (let i = 0; i < Math.min(S.spots || 0, 14); i++) {
      const r = L.torso[1 + (i % 3)];
      ctx.beginPath();
      ctx.arc(X(r.z + (SL.hash(i, 7, 3) - 0.5) * r.d * 1.4), Y(r.y + (SL.hash(i, 8, 3) - 0.5) * 0.1),
        0.011 * scale, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = css(species.finColor);
    for (let i = 0; i < Math.min(S.knobs || 0, 10); i++) {
      const r = L.torso[i % L.torso.length];
      const side = i % 2 ? 1 : -1;
      ctx.beginPath();
      ctx.arc(X(r.z + side * r.d), Y(r.y), 0.02 * scale, 0, Math.PI * 2);
      ctx.fill();
    }

    // The eye.
    ctx.fillStyle = pale;
    ctx.beginPath();
    ctx.arc(X(L.head.z + 0.03), Y(L.head.y + 0.01), 0.032 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = css(species.eyeColor);
    ctx.beginPath();
    ctx.arc(X(L.head.z + 0.035), Y(L.head.y + 0.01), 0.02 * scale, 0, Math.PI * 2);
    ctx.fill();
  }

  /**
   * A squid or an octopus, side on, mantle to the right the way it swims:
   * the mantle, the head with its big eye, and the arms trailing to the left.
   */
  function drawCephalopod(ctx, species, known) {
    const S = species.shape;
    const C = SL.cephLayout(S);
    const octo = species.profile === 'octopus';
    const flat = 'rgba(125, 148, 154, 0.22)';
    const scale = Math.min((CARD_W - 16) / C.length, (CARD_H - 14) / (C.radius * (octo ? 5.5 : 4.2)));
    const cy = CARD_H / 2;
    const X = (z) => CARD_W / 2 + z * scale;
    const Y = (y) => cy - y * scale;
    const arm = known ? css(species.finColor) : flat;
    ctx.lineCap = 'round';

    // Arms behind everything.
    const count = 5;
    for (let i = 0; i < count; i++) {
      const off = (i / (count - 1) - 0.5) * C.radius * (octo ? 1.6 : 1.0);
      ctx.strokeStyle = arm;
      ctx.lineWidth = Math.max(1.2, scale * C.radius * (octo ? 0.3 : 0.18));
      ctx.beginPath();
      ctx.moveTo(X(C.head - C.radius * 0.5), Y(off * 0.3));
      const len = C.armLength * (octo ? 0.92 : 0.6);
      for (let k = 1; k <= 12; k++) {
        const t = k / 12;
        ctx.lineTo(X(C.head - C.radius * 0.5 - t * len),
          Y(off * (0.3 + t * (octo ? 1.6 : 0.8)) + Math.sin(t * 5 + i) * C.radius * 0.25 * t));
      }
      ctx.stroke();
    }
    if (!octo) {
      ctx.lineWidth = Math.max(1, scale * C.radius * 0.1);
      for (const off of [-0.15, 0.15]) {
        ctx.beginPath();
        ctx.moveTo(X(C.head - C.radius * 0.5), Y(off * C.radius));
        ctx.lineTo(X(C.bottom), Y(off * C.radius * 2));
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(X(C.bottom + C.length * 0.03), Y(off * C.radius * 2), C.length * 0.035 * scale, C.radius * 0.18 * scale, 0, 0, Math.PI * 2);
        ctx.fillStyle = arm; ctx.fill();
      }
    }

    // Fins, then the mantle over them.
    if (!octo && S.fins !== 0) {
      const finLen = C.length * (S.fins || 0.14), finW = C.radius * 1.6 * (S.finWidth || 1);
      ctx.fillStyle = arm;
      ctx.beginPath();
      ctx.moveTo(X(C.top), Y(0));
      ctx.lineTo(X(C.top - finLen * 0.55), Y(finW));
      ctx.lineTo(X(C.top - finLen), Y(0));
      ctx.lineTo(X(C.top - finLen * 0.55), Y(-finW));
      ctx.closePath();
      ctx.fill();
    }
    const back = known ? css(species.backColor) : flat;
    ctx.beginPath();
    if (octo) {
      ctx.ellipse(X((C.top + C.head) / 2), Y(C.radius * 0.35), (C.top - C.head) / 2 * scale, C.radius * 1.05 * scale, -0.25, 0, Math.PI * 2);
    } else {
      ctx.moveTo(X(C.top), Y(0));
      ctx.quadraticCurveTo(X(C.head + (C.top - C.head) * 0.4), Y(C.radius * 1.15), X(C.head - C.radius * 0.3), Y(C.radius * 0.75));
      ctx.lineTo(X(C.head - C.radius * 0.3), Y(-C.radius * 0.75));
      ctx.quadraticCurveTo(X(C.head + (C.top - C.head) * 0.4), Y(-C.radius * 1.15), X(C.top), Y(0));
    }
    ctx.closePath();
    if (known) {
      const g = ctx.createLinearGradient(0, Y(C.radius), 0, Y(-C.radius));
      g.addColorStop(0, css(species.backColor)); g.addColorStop(1, css(species.bellyColor));
      ctx.fillStyle = g;
    } else ctx.fillStyle = back;
    ctx.fill();

    // The head and its eye.
    const headR = C.radius * (octo ? 0.62 : 0.72);
    ctx.beginPath();
    ctx.arc(X(C.head - C.radius * 0.3), Y(0), headR * scale, 0, Math.PI * 2);
    ctx.fillStyle = known ? css(species.backColor.clone().lerp(species.bellyColor, 0.4)) : flat;
    ctx.fill();
    if (!known) return;
    const eye = C.radius * (S.eyeSize || 0.32);
    ctx.beginPath();
    ctx.arc(X(C.head - C.radius * 0.3), Y(headR * 0.25), eye * scale, 0, Math.PI * 2);
    ctx.fillStyle = '#ece0b2'; ctx.fill();
    ctx.beginPath();
    ctx.arc(X(C.head - C.radius * 0.3), Y(headR * 0.25), eye * 0.55 * scale, 0, Math.PI * 2);
    ctx.fillStyle = css(species.eyeColor); ctx.fill();
  }

  /**
   * A jellyfish, side on: the bell, its frilled arms, and its tentacles
   * drawn as the long soft curls they are - from the same layout as the body,
   * so a long-tentacled jelly is a long-tentacled card.
   */
  function drawJelly(ctx, species, known) {
    const S = species.shape;
    const J = SL.jellyLayout(S);
    const flat = 'rgba(125, 148, 154, 0.22)';
    const scale = Math.min((CARD_H - 14) / J.length, (CARD_W - 20) / (J.bell * 2.3));
    const cx = CARD_W / 2;
    const Y = (y) => CARD_H / 2 - y * scale;
    const rainbow = (u) => 'hsl(' + Math.round(u * 360) + ', 85%, 62%)';
    ctx.lineCap = 'round';

    // Tentacles behind everything.
    const count = Math.min(S.tentacles || 12, 12);
    ctx.lineWidth = Math.max(1.2, scale * J.bell * 0.03);
    for (let i = 0; i < count; i++) {
      const x0 = cx + (i / (count - 1) - 0.5) * J.bell * 1.7 * scale;
      ctx.strokeStyle = !known ? flat : (species.rainbow ? rainbow(i / count) : css(species.finColor));
      ctx.beginPath();
      ctx.moveTo(x0, Y(J.rim));
      for (let k = 1; k <= 10; k++) {
        const t = k / 10;
        ctx.lineTo(x0 + Math.sin(t * Math.PI * 1.6 + i) * J.bell * 0.12 * t * scale,
          Y(J.rim - t * J.tentacleLength));
      }
      ctx.stroke();
    }

    // The frilled arms.
    ctx.fillStyle = !known ? flat : (species.rainbow ? rainbow(0.55) : css(species.bellyColor));
    for (let i = 0; i < 3; i++) {
      const x0 = cx + (i - 1) * J.bell * 0.28 * scale;
      ctx.beginPath();
      ctx.moveTo(x0 - J.bell * 0.08 * scale, Y(J.rim));
      for (let k = 0; k <= 8; k++) {
        const t = k / 8;
        ctx.lineTo(x0 + (Math.sin(t * 9 + i) * 0.05 - 0.04 * (1 - t)) * J.bell * scale * 1.4,
          Y(J.rim - t * J.tentacleLength * 0.55));
      }
      ctx.lineTo(x0 + J.bell * 0.08 * scale, Y(J.rim));
      ctx.closePath();
      ctx.fill();
    }

    // The bell: a dome with its rim curled under.
    ctx.beginPath();
    ctx.moveTo(cx - J.bell * 0.86 * scale, Y(J.rim - J.bellHeight * 0.08));
    ctx.bezierCurveTo(cx - J.bell * 1.05 * scale, Y(J.rim + J.bellHeight * 0.75),
      cx - J.bell * 0.55 * scale, Y(J.top + J.bellHeight * 0.02), cx, Y(J.top));
    ctx.bezierCurveTo(cx + J.bell * 0.55 * scale, Y(J.top + J.bellHeight * 0.02),
      cx + J.bell * 1.05 * scale, Y(J.rim + J.bellHeight * 0.75),
      cx + J.bell * 0.86 * scale, Y(J.rim - J.bellHeight * 0.08));
    ctx.quadraticCurveTo(cx, Y(J.rim + J.bellHeight * 0.1), cx - J.bell * 0.86 * scale, Y(J.rim - J.bellHeight * 0.08));
    ctx.closePath();

    if (!known) { ctx.fillStyle = flat; ctx.fill(); return; }

    let fill;
    if (species.rainbow) {
      fill = ctx.createLinearGradient(cx - J.bell * scale, 0, cx + J.bell * scale, 0);
      for (let i = 0; i <= 6; i++) fill.addColorStop(i / 6, rainbow(i / 6));
    } else {
      fill = ctx.createLinearGradient(0, Y(J.top), 0, Y(J.rim));
      fill.addColorStop(0, css(species.bellyColor));
      fill.addColorStop(1, css(species.backColor));
    }
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = shade(species.backColor, 0.6);
    ctx.stroke();

    // The four rings showing through the bell.
    ctx.strokeStyle = css(species.finColor);
    ctx.lineWidth = Math.max(1.2, scale * J.bell * 0.05);
    for (let i = 0; i < 2; i++) {
      ctx.beginPath();
      ctx.arc(cx + (i ? 1 : -1) * J.bell * 0.3 * scale, Y(J.rim + J.bellHeight * 0.45), J.bell * 0.12 * scale, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  const Index = {
    /** Species ids the player has scanned, in this world. */
    scanned: {},

    /**
     * Unscanned cards whose whereabouts have been asked for.
     *
     * Not part of the save. It is a card turned face up, not progress - a
     * world that is reloaded starts them face down again, and turning one back
     * over costs a click.
     */
    hinted: {},

    reset() { this.scanned = {}; this.hinted = {}; },

    /**
     * Where a species is found, written out.
     *
     * The one thing an unscanned card will tell you. It is the same biome name
     * the depth readout shows and the same one the teleport answers to, so it
     * is a direction rather than trivia.
     */
    whereabouts(species) {
      // "Somewhere in Safe Shallows" is not a sentence anybody writes. Biome
      // names that already carry their article keep it, a possessive does not
      // want one, and everything else gets a "the".
      const name = (id) => {
        const biome = SL.Biomes.byId[id];
        if (!biome) return null;
        // A name that carries its own article keeps it, lowercased because it
        // is landing mid-sentence; a possessive does not want one at all.
        if (/^The\b/.test(biome.name)) return 't' + biome.name.slice(1);
        if (/'s\b/.test(biome.name)) return biome.name;
        return 'the ' + biome.name;
      };

      const homes = [name(species.biome)]
        .concat((species.alsoIn || []).map(name))
        .filter(Boolean);

      if (!homes.length) return 'Somewhere out there';
      if (homes.length === 1) return 'Somewhere in ' + homes[0];
      return 'Somewhere in ' + homes.slice(0, -1).join(', ') + ' or ' + homes[homes.length - 1];
    },

    /** Turns an unscanned card over, or back. */
    toggleHint(id) {
      if (this.scanned[id]) return;
      if (this.hinted[id]) delete this.hinted[id];
      else this.hinted[id] = true;
      if (this.game) this.game.audio.click();
      this.refresh();
    },

    has(id) { return !!this.scanned[id]; },

    /**
     * How many cards are filled, and how many there are.
     *
     * Counted against the catalogue rather than against what has been
     * scanned, so a species that is no longer catalogued - the bonded stalker,
     * which older worlds may have on record - cannot push the count past the
     * total and read as "64 of 63".
     */
    get count() { return SL.Species.catalogue.filter((s) => this.scanned[s.id]).length; },
    get total() { return SL.Species.catalogue.length; },

    /** Records a species. Returns false if it was already known. */
    record(id) {
      // Not everything that can be scanned has a card. The bonded stalker is
      // the reward for filling the databank and is kept out of it.
      const species = SL.Species.byId[id];
      // Some animals come several to a card: scanning any of them fills it.
      if (species && species.scanAs) return this.record(species.scanAs);
      if (species && species.uncatalogued) return false;
      if (this.scanned[id]) return false;
      this.scanned[id] = Date.now();

      // Finishing the fish is what earns the bonded stalker.
      if (this.game && SL.Pet) SL.Pet.checkUnlock(this.game);
      // And it may have been the last thing the world was waiting for.
      if (this.game && SL.Quest) SL.Quest.check(this.game);
      return true;
    },

    init(game) {
      this.game = game;
      this.el = document.getElementById('indexScreen');
      this.list = document.getElementById('indexList');
      this.progress = document.getElementById('indexProgress');
      this.cards = null;
    },

    build() {
      this.list.innerHTML = '';
      this.cards = SL.Species.catalogue.map((species) => {
        const card = document.createElement('article');
        card.className = 'entry';

        const canvas = document.createElement('canvas');
        // Backing store at twice the displayed size; the CSS pins the box.
        canvas.width = CARD_W;
        canvas.height = CARD_H;
        canvas.style.width = (CARD_W / DPR) + 'px';
        canvas.style.height = (CARD_H / DPR) + 'px';
        canvas.className = 'entry__art';

        const body = document.createElement('div');
        body.className = 'entry__body';
        body.innerHTML =
          '<h3 class="entry__name"></h3>' +
          '<p class="entry__stats"></p>' +
          '<p class="entry__note"></p>';

        card.appendChild(canvas);
        card.appendChild(body);

        // An unscanned card is a question you can ask: click it and it gives
        // up where the animal lives, and nothing else.
        card.tabIndex = 0;
        card.addEventListener('click', () => this.toggleHint(species.id));
        card.addEventListener('keydown', (e) => {
          if (e.key !== 'Enter') return;
          e.preventDefault();
          e.stopPropagation();
          this.toggleHint(species.id);
        });

        this.list.appendChild(card);
        return { species, card, canvas, body };
      });
    },

    refresh() {
      if (!this.cards) this.build();

      for (const { species, card, canvas, body } of this.cards) {
        const known = this.has(species.id);
        const hinted = !known && !!this.hinted[species.id];
        card.classList.toggle('is-known', known);
        card.classList.toggle('is-hinted', hinted);
        card.setAttribute('aria-label', known
          ? species.name
          : 'Unscanned creature. ' + (hinted ? this.whereabouts(species) : 'Click to see where it lives.'));

        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, CARD_W, CARD_H);
        drawFish(ctx, species, known);

        body.querySelector('.entry__name').textContent = known ? species.name : 'Unscanned';

        const biome = SL.Biomes.byId[species.biome];
        const stats = body.querySelector('.entry__stats');

        stats.textContent = known
          ? [
              (species.profile === 'jelly' ? Math.round(SL.jellyLayout(species.shape).length * 100) + ' cm' :
              species.shape.length < 1
                ? Math.round(species.shape.length * 100) + ' cm'
                : species.shape.length.toFixed(1) + ' m'),
              DIET_LABEL[species.diet] || 'Grazer',
              Math.round(species.maxHealth || 0) + ' health'
                + (species.armor ? ' (' + Math.round(species.armor * 100) + '% armour)' : ''),
              biome ? biome.name : '',
              species.biteDamage > 0
                ? species.biteDamage + (species.stings ? ' dmg sting' : species.pinches ? ' dmg pinch' : ' dmg bite')
                : 'Harmless'
            ].filter(Boolean).join('  ·  ')
          : (hinted ? this.whereabouts(species) : 'Click for where it lives');
        stats.classList.toggle('entry__stats--ask', !known && !hinted);

        body.querySelector('.entry__note').textContent = known ? (species.note || '') : '';
      }

      this.progress.textContent = SL.Quest
        ? SL.Quest.summary()
        : this.count + ' of ' + this.total + ' catalogued';
    },

    setOpen(open) {
      this.el.classList.toggle('is-visible', open);
      if (open) this.refresh();
    }
  };

  Index.drawFish = drawFish;
  SL.Index = Index;
})(window.SL);
