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
    if (species.penguin) { drawPenguin(ctx, species, known); return; }
    if (species.profile === 'seal') { drawSeaLion(ctx, species, known); return; }
    if (species.profile === 'otter') { drawOtter(ctx, species, known); return; }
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

  // --- The air breathers --------------------------------------------------------
  //
  // A sea lion, an otter and a penguin are not fish, and the fish outline -
  // a spindle with a tail fin - made them look like one. Each is drawn here
  // side on, from a few hand-placed curves in a unit box (drawn facing right,
  // then mirrored to face left like the fish).

  /** The shared set-up: colours, and a mapping from a 1 x 0.6 box onto the card. */
  function mammalFrame(ctx, species, known, w, h) {
    const flat = 'rgba(125, 148, 154, 0.22)';
    const scale = Math.min((CARD_W - 20) / w, (CARD_H - 14) / h);
    const ox = (CARD_W - w * scale) / 2, oy = (CARD_H + h * scale) / 2;
    // Mirrored, so they face left like every fish card.
    const P = (x, y) => [ox + (w - x) * scale, oy - y * scale];
    const hex = (v) => '#' + ('000000' + v.toString(16)).slice(-6);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    return {
      P, scale,
      back: known ? css(species.backColor) : flat,
      belly: known ? css(species.bellyColor) : flat,
      fin: known ? css(species.finColor) : flat,
      line: known ? shade(species.backColor, 0.45) : 'rgba(125, 148, 154, 0.35)',
      dark: known ? '#141416' : 'rgba(125, 148, 154, 0.35)',
      beak: known && species.beakColor !== undefined ? hex(species.beakColor) : (known ? '#2a2a2e' : flat),
      crest: known && species.crestColor !== undefined ? hex(species.crestColor) : null,
      eye: known ? css(species.eyeColor) : null,
      gradient(y0, y1, top, bottom) {
        if (!known) return flat;
        const g = ctx.createLinearGradient(0, P(0, y0)[1], 0, P(0, y1)[1]);
        g.addColorStop(0, top); g.addColorStop(1, bottom);
        return g;
      }
    };
  }

  /** Runs a path of [cmd, ...points] steps in box units: M, L, Q (1 control), C (2 controls). */
  function trace(ctx, P, steps) {
    ctx.beginPath();
    for (const [cmd, ...pts] of steps) {
      const xy = pts.map((p) => P(p[0], p[1]));
      if (cmd === 'M') ctx.moveTo(xy[0][0], xy[0][1]);
      else if (cmd === 'L') ctx.lineTo(xy[0][0], xy[0][1]);
      else if (cmd === 'Q') ctx.quadraticCurveTo(xy[0][0], xy[0][1], xy[1][0], xy[1][1]);
      else if (cmd === 'C') ctx.bezierCurveTo(xy[0][0], xy[0][1], xy[1][0], xy[1][1], xy[2][0], xy[2][1]);
    }
    ctx.closePath();
  }

  function paint(ctx, fill, stroke, width) {
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width || 1.2; ctx.stroke(); }
  }

  function eyeAt(ctx, F, x, y, r) {
    if (!F.eye) return;
    const [ex, ey] = F.P(x, y);
    ctx.fillStyle = F.eye;
    ctx.beginPath(); ctx.arc(ex, ey, r * F.scale, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath(); ctx.arc(ex - r * F.scale * 0.35, ey - r * F.scale * 0.35, r * F.scale * 0.35, 0, Math.PI * 2); ctx.fill();
  }

  function whiskers(ctx, F, x, y, n) {
    ctx.strokeStyle = F.line;
    ctx.lineWidth = 0.8;
    for (let i = 0; i < n; i++) {
      const [ax, ay] = F.P(x, y), [bx, by] = F.P(x + 0.07, y + 0.02 - i * 0.018);
      ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
    }
  }

  /** A sea lion: propped up on its front flippers, neck raised, hind flippers behind. */
  function drawSeaLion(ctx, species, known) {
    const F = mammalFrame(ctx, species, known, 1.08, 0.56);
    const P = (x, y) => F.P(x + 0.06, y + 0.04);
    // The hind flippers, splayed behind.
    trace(ctx, P, [['M', [0.10, 0.12]], ['L', [-0.05, 0.20]], ['Q', [-0.03, 0.12], [-0.06, 0.04]], ['L', [0.12, 0.07]]]);
    paint(ctx, F.fin, F.line);
    // The far front flipper, behind the body.
    trace(ctx, P, [['M', [0.62, 0.14]], ['L', [0.70, -0.02]], ['L', [0.80, -0.02]], ['L', [0.70, 0.14]]]);
    paint(ctx, F.fin, F.line);
    // Body, neck and head, in one outline.
    trace(ctx, P, [
      ['M', [0.08, 0.10]],
      ['C', [0.18, 0.22], [0.42, 0.30], [0.60, 0.32]],     // the back up to the shoulders
      ['C', [0.68, 0.34], [0.72, 0.42], [0.78, 0.47]],     // the neck, rising
      ['C', [0.84, 0.52], [0.90, 0.50], [0.94, 0.45]],     // the crown
      ['Q', [0.99, 0.43], [1.00, 0.41]],                  // the muzzle
      ['Q', [0.96, 0.38], [0.90, 0.38]],                  // the chin
      ['C', [0.84, 0.36], [0.80, 0.26], [0.74, 0.16]],     // the throat down to the chest
      ['C', [0.60, 0.06], [0.30, 0.04], [0.08, 0.10]]      // the belly back to the tail
    ]);
    paint(ctx, F.gradient(0.5, 0.04, F.back, F.belly), F.line);
    // The near front flipper, over the chest.
    trace(ctx, P, [['M', [0.64, 0.17]], ['C', [0.60, 0.08], [0.58, 0.0], [0.62, -0.03]], ['L', [0.76, -0.03]], ['Q', [0.70, 0.06], [0.72, 0.16]]]);
    paint(ctx, F.fin, F.line);
    // A small ear, the nose and the whiskers.
    ctx.fillStyle = F.fin;
    ctx.beginPath(); const [ex, ey] = P(0.85, 0.48); ctx.ellipse(ex, ey, 0.012 * F.scale, 0.02 * F.scale, 0.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = F.dark;
    ctx.beginPath(); const [nx, ny] = P(0.985, 0.42); ctx.arc(nx, ny, 0.011 * F.scale, 0, Math.PI * 2); ctx.fill();
    whiskers(ctx, { ...F, P }, 0.95, 0.395, 3);
    eyeAt(ctx, { ...F, P }, 0.90, 0.455, 0.018);
  }

  /** An otter: long and low on four short legs, a round head, a thick tapering tail. */
  function drawOtter(ctx, species, known) {
    const F = mammalFrame(ctx, species, known, 1.08, 0.42);
    const P = (x, y) => F.P(x + 0.03, y);
    const leg = (x, front) => {
      trace(ctx, P, [['M', [x - 0.04, 0.16]], ['L', [x - 0.035 + (front ? 0.01 : -0.01), 0.03]],
        ['Q', [x + 0.02, 0.0], [x + 0.05, 0.02]], ['L', [x + 0.04, 0.16]]]);
      paint(ctx, F.fin, F.line);
    };
    // The far legs, behind the body.
    leg(0.30, false); leg(0.70, true);
    trace(ctx, P, [
      ['M', [0.0, 0.18]],                                  // the tail tip
      ['C', [0.10, 0.24], [0.18, 0.26], [0.26, 0.26]],     // the top of the tail
      ['C', [0.40, 0.31], [0.58, 0.32], [0.74, 0.28]],     // the long back
      ['C', [0.78, 0.34], [0.86, 0.37], [0.92, 0.34]],     // the head
      ['Q', [0.98, 0.31], [1.0, 0.27]],                    // the muzzle
      ['Q', [0.96, 0.23], [0.88, 0.23]],                   // the chin
      ['C', [0.80, 0.20], [0.76, 0.14], [0.66, 0.13]],     // the chest
      ['C', [0.50, 0.11], [0.36, 0.12], [0.26, 0.15]],     // the belly
      ['C', [0.18, 0.17], [0.08, 0.17], [0.0, 0.18]]       // under the tail
    ]);
    paint(ctx, F.gradient(0.36, 0.11, F.back, F.belly), F.line);
    // The near legs.
    leg(0.34, false); leg(0.74, true);
    // Ear, nose, whiskers, eye.
    ctx.fillStyle = F.fin;
    ctx.beginPath(); const [ex, ey] = P(0.84, 0.355); ctx.arc(ex, ey, 0.018 * F.scale, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = F.dark;
    ctx.beginPath(); const [nx, ny] = P(0.99, 0.275); ctx.arc(nx, ny, 0.013 * F.scale, 0, Math.PI * 2); ctx.fill();
    whiskers(ctx, { ...F, P }, 0.95, 0.255, 3);
    eyeAt(ctx, { ...F, P }, 0.915, 0.305, 0.016);
  }

  /** A penguin, standing: dark back, white front, a flipper, a beak and two feet. */
  function drawPenguin(ctx, species, known) {
    const F = mammalFrame(ctx, species, known, 0.9, 1.0);
    const P = (x, y) => F.P(x + 0.05, y);
    // Feet.
    ctx.fillStyle = known ? '#e8902a' : F.fin;
    for (const x of [0.36, 0.48]) {
      trace(ctx, P, [['M', [x - 0.04, 0.06]], ['L', [x + 0.12, 0.0]], ['L', [x - 0.06, 0.0]]]);
      ctx.fill();
    }
    // The body: a tall egg, leaning a little forward.
    const body = [
      ['M', [0.42, 0.04]],
      ['C', [0.18, 0.06], [0.14, 0.40], [0.24, 0.62]],     // the back
      ['C', [0.28, 0.74], [0.30, 0.86], [0.42, 0.92]],     // up to the crown
      ['C', [0.54, 0.96], [0.62, 0.90], [0.62, 0.80]],     // the forehead
      ['C', [0.62, 0.70], [0.58, 0.66], [0.62, 0.52]],     // the throat
      ['C', [0.70, 0.32], [0.66, 0.06], [0.42, 0.04]]      // the chest and belly
    ];
    trace(ctx, P, body);
    paint(ctx, F.back, F.line);
    // The white front, from under the beak down to the feet.
    trace(ctx, P, [
      ['M', [0.44, 0.06]],
      ['C', [0.62, 0.08], [0.66, 0.30], [0.60, 0.52]],
      ['C', [0.57, 0.62], [0.58, 0.70], [species.whiteFace ? 0.6 : 0.56, species.whiteFace ? 0.78 : 0.70]],
      ['C', [0.46, 0.66], [0.42, 0.40], [0.44, 0.06]]
    ]);
    paint(ctx, F.belly, null);
    // The flipper, held a little out from the side.
    trace(ctx, P, [['M', [0.34, 0.62]], ['C', [0.22, 0.50], [0.20, 0.34], [0.24, 0.22]], ['C', [0.30, 0.34], [0.38, 0.48], [0.40, 0.60]]]);
    paint(ctx, F.fin, F.line);
    // The beak.
    trace(ctx, P, [['M', [0.60, 0.80]], ['L', [0.80, 0.765]], ['L', [0.60, 0.74]]]);
    paint(ctx, F.beak, null);
    // A crest of yellow feathers over the eye, for the ones that have one.
    if (F.crest) {
      ctx.strokeStyle = F.crest;
      ctx.lineWidth = 2;
      for (let i = 0; i < 3; i++) {
        const [ax, ay] = P(0.50, 0.85), [bx, by] = P(0.36 - i * 0.03, 0.90 + i * 0.02);
        ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
      }
    }
    eyeAt(ctx, { ...F, P }, 0.52, 0.82, 0.022);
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

    /**
     * What was scanned in the other worlds of the same journey - the Staqrust
     * you started on, Earth, Vireth and Frostmere are each a save of their
     * own. Gathered from the saves when the databank opens; read only.
     */
    past: {},

    /** The planet whose cards are showing. Starts on this world's own. */
    view: 0,

    /** The planets that have tabs. */
    PLANETS: [-1, 1, 2, 3, 4, 5],

    /** The tab that shows every planet's cards at once. */
    ALL: -1,

    /**
     * The planet a card's places are named for: the one being viewed, or on
     * the All tab, this world's planet if the animal lives here, else its own.
     */
    placeOf(species) {
      if (this.viewing !== this.ALL) return this.viewing;
      const here = SL.Planet ? SL.Planet.current : 1;
      if (!SL.Planet || SL.Planet.livesOn(species, here)) return here;
      return ((species.planets || [1])[0]) || 1;
    },

    reset() { this.scanned = {}; this.hinted = {}; this.past = {}; this.view = 0; },

    get viewing() { return this.view || (SL.Planet ? SL.Planet.current : 1); },

    /** Whether a card is filled: scanned in this world, or in another on the journey. */
    knows(id) { return !!(this.scanned[id] || this.past[id]); },

    /** The cards for planet n. */
    catalogueFor(n) {
      if (n === this.ALL) {
        return SL.Species.list.filter((s) => !s.uncatalogued && this.PLANETS.some((k) => k > 0 && SL.Planet.livesOn(s, k)));
      }
      if (!SL.Planet || n === SL.Planet.current) return SL.Species.catalogue;
      return SL.Species.list.filter((s) => !s.uncatalogued && SL.Planet.livesOn(s, n));
    },

    /** Reads every save from this journey and collects what was scanned in them. */
    async gatherPast() {
      const here = this.game && this.game.world;
      if (!here || !SL.Saves) return;
      const base = (w) => ((w && w.name) || '').replace(/ · (Vireth|Earth|Frostmere|The Last World)$/, '');
      const mine = base(here);
      let worlds = [];
      try { worlds = await SL.Saves.list(); } catch (e) { return; }
      const past = {};
      for (const w of worlds) {
        if (!w || w.id === here.id || base(w) !== mine || !w.scanned) continue;
        Object.assign(past, w.scanned);
      }
      // The world may have changed while the saves were being read.
      if (!this.game || this.game.world !== here) return;
      this.past = past;
      // The Last World's sea is the other planets' fish: any you scanned there
      // are already in your databank here, and count towards this world.
      if (SL.Planet && SL.Planet.onLast) {
        let added = 0;
        for (const id of Object.keys(past)) {
          const s = SL.Species.byId[id];
          if (!s || s.uncatalogued || this.scanned[id] || !SL.Planet.livesOn(s, SL.Planet.current)) continue;
          this.scanned[id] = past[id];
          added++;
        }
        // Said once the diver is in the water, not behind the loading screen.
        if (added) {
          const game = this.game;
          const say = (tries) => {
            if (game.world !== here) return;
            if (!game.started || game.paused) { if (tries > 0) setTimeout(() => say(tries - 1), 1000); return; }
            game.hud.notice(added + (added === 1 ? ' creature' : ' creatures')
              + ' you scanned on other planets ' + (added === 1 ? 'is' : 'are') + ' already in your databank', 5);
          };
          say(30);
        }
      }
      if (this.el && this.el.classList.contains('is-visible')) this.refresh();
    },

    /** Shows another planet's cards. */
    showPlanet(n) {
      this.view = n;
      this.cards = null;
      this.list.scrollTop = 0;
      if (this.game) this.game.audio.click();
      this.refresh();
    },

    buildTabs() {
      if (this.tabs || !this.el) return;
      this.tabs = document.createElement('div');
      this.tabs.className = 'index-tabs';
      this.tabs.setAttribute('role', 'tablist');
      for (const n of this.PLANETS) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'index-tab';
        b.dataset.planet = n;
        b.setAttribute('role', 'tab');
        b.addEventListener('click', (e) => { e.stopPropagation(); this.showPlanet(n); });
        this.tabs.appendChild(b);
      }
      this.list.parentNode.insertBefore(this.tabs, this.list);
    },

    updateTabs() {
      if (!this.tabs) return;
      const current = SL.Planet ? SL.Planet.current : 1;
      for (const b of this.tabs.children) {
        const n = +b.dataset.planet;
        const all = this.catalogueFor(n);
        const got = all.filter((s) => this.knows(s.id)).length;
        const label = n === this.ALL ? 'All' : (SL.Planet ? SL.Planet.nameOf(n) : n) + (n === current ? ' (here)' : '');
        b.textContent = label + '  ' + got + '/' + all.length;
        const on = n === this.viewing;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-selected', on ? 'true' : 'false');
      }
    },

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
      const where = this.placeOf(species);
      const name = (id) => {
        const named = SL.Planet ? SL.Planet.biomeName(id, where) : (SL.Biomes.byId[id] || {}).name;
        if (!named) return null;
        const biome = { name: named };
        // A name that carries its own article keeps it, lowercased because it
        // is landing mid-sentence; a possessive does not want one at all.
        if (/^The\b/.test(biome.name)) return 't' + biome.name.slice(1);
        if (/'s\b/.test(biome.name)) return biome.name;
        return 'the ' + biome.name;
      };

      const homes = [name(species.biome)]
        .concat((species.alsoIn || []).map(name))
        .filter(Boolean);

      // On the All tab, say which planet first.
      const on = this.viewing === this.ALL && SL.Planet ? 'On ' + SL.Planet.nameOf(where) + ': ' : '';
      if (!homes.length) return on + 'Somewhere out there';
      if (homes.length === 1) return on + 'Somewhere in ' + homes[0];
      return on + 'Somewhere in ' + homes.slice(0, -1).join(', ') + ' or ' + homes[homes.length - 1];
    },

    /** Turns an unscanned card over, or back. */
    toggleHint(id) {
      if (this.knows(id)) return;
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

    /** Every creature on every planet, catalogued (creative's ship's computer). Returns how many were new. */
    fillAll() {
      const now = Date.now();
      let added = 0;
      for (const s of this.catalogueFor(this.ALL)) {
        const id = s.scanAs || s.id;
        if (!this.scanned[id]) { this.scanned[id] = now; added++; }
      }
      if (this.el && this.el.classList.contains('is-visible')) this.refresh();
      return added;
    },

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

    /**
     * The catalogue, in groups: leviathans with leviathans, predators with
     * predators, and so on - and inside the fish, families kept together
     * (every Glimmer next to every other Glimmer). Returns rows: either a
     * heading { heading, sub } or a species.
     */
    grouped(list) {
      const KINDS = [
        ['Tempiathans', (s) => s.tempiathan],
        ['Leviathans', (s) => s.leviathan],
        ['Mammals and birds', (s) => s.penguin || ['seal', 'otter', 'orca', 'porpoise', 'whale'].indexOf(s.profile) >= 0],
        ['Predators', (s) => s.diet === 'carnivore' || s.diet === 'ambusher' || s.profile === 'rustjaw' || s.profile === 'shark'],
        ['Turtles and lizards', (s) => s.profile === 'turtle' || s.profile === 'lizard'],
        ['Jellies', (s) => s.profile === 'jelly'],
        ['Squid and octopuses', (s) => s.profile === 'squid' || s.profile === 'octopus'],
        ['Shrimp, crabs and stars', (s) => s.profile === 'shrimp' || s.profile === 'star' || (s.grounded && s.profile === 'boxy')],
        ['Rays', (s) => s.profile === 'ray'],
        ['Eels and ribbons', (s) => s.profile === 'eel' || s.profile === 'ribbon'],
        ['Seahorses', (s) => s.profile === 'seahorse'],
        ['Fish', () => true]
      ];
      const buckets = KINDS.map(() => []);
      for (const s of list) buckets[KINDS.findIndex((k) => k[1](s))].push(s);

      const byName = (a, b) => a.name.localeCompare(b.name);
      const rows = [];
      buckets.forEach((group, i) => {
        if (!group.length) return;
        rows.push({ heading: KINDS[i][0], count: group.length });
        if (KINDS[i][0] !== 'Fish') { rows.push(...group.sort(byName)); return; }

        // Families: named by the last word ("Red Glimmer", "Sulphur Puffer"),
        // and a name that has a family's word inside it joins it too
        // ("Glimmerfin", "Glimmer Fur").
        const word = (s) => s.name.toLowerCase().split(/\s+/).pop().replace(/s$/, '');
        const tally = {};
        for (const s of group) tally[word(s)] = (tally[word(s)] || 0) + 1;
        // Longest first, so a Glimmerfin is a Glimmer rather than a Fin.
        const stems = Object.keys(tally).filter((w) => tally[w] >= 2 && w.length >= 3 && w !== 'fish')
          .sort((a, b) => b.length - a.length);
        const familyOf = (s) => {
          const w = word(s);
          if (stems.indexOf(w) >= 0) return w;
          const name = s.name.toLowerCase();
          return stems.find((st) => name.indexOf(st) >= 0) || null;
        };
        const families = {};
        const rest = [];
        for (const s of group) {
          const f = familyOf(s);
          if (f) (families[f] = families[f] || []).push(s); else rest.push(s);
        }
        for (const f of Object.keys(families).sort()) {
          if (families[f].length < 3) { rest.push(...families[f]); continue; }
          const label = f.charAt(0).toUpperCase() + f.slice(1);
          const plural = /(sh|ch|x)$/.test(label) ? label + 'es'
            : /[^aeiou]y$/.test(label) ? label.slice(0, -1) + 'ies' : label + 's';
          rows.push({ heading: plural, count: families[f].length, sub: true });
          rows.push(...families[f].sort(byName));
        }
        if (rest.length) {
          rows.push({ heading: 'Other fish', count: rest.length, sub: true });
          rows.push(...rest.sort(byName));
        }
      });
      return rows;
    },

    build() {
      this.list.innerHTML = '';
      this.cards = [];
      for (const row of this.grouped(this.catalogueFor(this.viewing))) {
        if (row.heading) {
          const h = document.createElement('h3');
          h.className = 'index-group' + (row.sub ? ' index-group--sub' : '');
          h.textContent = row.heading + '  ' + row.count;
          this.list.appendChild(h);
          continue;
        }
        this.cards.push(this.makeCard(row));
      }
    },

    /**
     * How dangerous it is to a diver, 0 (harmless) to 5 (deadly): from how hard
     * and how often it bites, how much it takes to kill, and whether it is a
     * leviathan. Peaceful giants, like the Glasswhale, are harmless.
     */
    danger(s) {
      const LABELS = ['Harmless', 'Low danger', 'Some danger', 'Dangerous', 'Very dangerous', 'Deadly'];
      let level = 0;
      const bite = s.biteDamage || 0;
      if ((s.diet === 'whale' && !s.onlyIfHit) || s.peaceful) level = 0;
      else if (s.leviathan) level = bite >= 40 || (s.maxHealth || 0) >= 3000 ? 5 : 4;
      else if (bite > 0) {
        const perSecond = bite / (s.biteInterval || 3);
        level = perSecond >= 8 ? 3 : perSecond >= 4 ? 2 : 1;
        if (bite >= 20 && (s.maxHealth || 0) >= 400) level = 4;
      } else if (s.stings || s.pinches || s.poison || s.confronts || s.shock || s.heats || s.poisonCloud) level = 1;
      const fightsBack = level === 0 && SL.harmOf(s).retaliates;
      return { level, label: fightsBack ? 'Fights back if hit' : LABELS[level] + (s.onlyIfHit ? ' if provoked' : '') };
    },

    /** How hard it really hits: its bite, sting, zap, burn or poison - or, for something with no attack, what it does when you cut it. */
    damageOf(s) {
      const h = SL.harmOf(s);
      return h.amount + (h.perSecond ? '/s' : '');
    },

    damageKind(s) { return SL.harmOf(s).kind; },

    makeCard(species) {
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
        '<p class="entry__danger"></p>' +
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
    },

    refresh() {
      this.buildTabs();
      if (!this.cards) this.build();
      this.updateTabs();

      for (const { species, card, canvas, body } of this.cards) {
        const known = this.knows(species.id);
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
        const danger = this.danger(species);
        const dangerEl = body.querySelector('.entry__danger');
        dangerEl.textContent = '\u25CF'.repeat(danger.level) + '\u25CB'.repeat(5 - danger.level) + '  ' + danger.label
          + '  \u00B7  ' + this.damageOf(species) + ' dmg';
        dangerEl.dataset.level = danger.level;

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
              (SL.Planet ? (this.viewing === this.ALL ? SL.Planet.nameOf(this.placeOf(species)) + ', ' : '')
                + SL.Planet.biomeName(species.biome, this.placeOf(species)) : biome && biome.name) || '',
              this.damageOf(species) + ' dmg ' + this.damageKind(species)
            ].filter(Boolean).join('  ·  ')
          : (hinted ? this.whereabouts(species) : 'Click for where it lives');
        stats.classList.toggle('entry__stats--ask', !known && !hinted);

        body.querySelector('.entry__note').textContent = known ? (species.note || '') : '';
      }

      const here = !SL.Planet || this.viewing === SL.Planet.current;
      if (here) {
        this.progress.textContent = SL.Quest
          ? SL.Quest.summary()
          : this.count + ' of ' + this.total + ' catalogued';
      } else {
        const all = this.catalogueFor(this.viewing);
        const got = all.filter((s) => this.knows(s.id)).length;
        this.progress.textContent = (this.viewing === this.ALL ? 'Every planet' : SL.Planet.nameOf(this.viewing))
          + ': ' + got + ' of ' + all.length + ' catalogued on this journey'
          + (got || this.viewing === this.ALL ? '' : ' - go there to scan them');
      }
    },

    setOpen(open) {
      this.el.classList.toggle('is-visible', open);
      if (open) {
        // Always open on this world's own planet.
        if (this.view) { this.view = 0; this.cards = null; }
        this.refresh();
        this.gatherPast();
      }
    }
  };

  Index.drawFish = drawFish;
  SL.Index = Index;
})(window.SL);
