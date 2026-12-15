/**
 * The ship's computer - creative mode only.
 *
 * A desk with a glowing monitor and a keyboard, right beside where you start
 * (inside the wreck, or at the top of the street on Earth). Walk up to it and
 * press E: type any place, fish, leviathan or planet and you are taken there.
 * It also has the button for infinite materials. In any other mode there is
 * no computer at all.
 */
(function (SL) {
  'use strict';

  const _v = new THREE.Vector3();

  function screenTexture() {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 160;
    const x = c.getContext('2d');
    x.fillStyle = '#062a3a'; x.fillRect(0, 0, 256, 160);
    x.fillStyle = '#7fe8ff';
    x.font = 'bold 22px monospace';
    x.fillText("SHIP'S COMPUTER", 22, 40);
    x.font = '16px monospace';
    x.fillStyle = '#bff4ff';
    x.fillText('> where to?_', 22, 80);
    x.fillStyle = '#5fc0d8';
    x.fillText('places  fish  planets', 22, 112);
    x.fillText('[E] to type', 22, 136);
    return new THREE.CanvasTexture(c);
  }

  const Computer = {
    group: null,
    at: null,

    setup(game) {
      this.game = game;
      this.group = null;
      this.at = null;
      if (game.mode !== 'creative') return;

      const start = SL.Wreck ? SL.Wreck.spawnPoint() : { position: new THREE.Vector3(0, -3, 0), yaw: 0 };
      const p = start.position, yaw = start.yaw || 0;
      // Forward and right as the diver faces on arrival.
      const fx = -Math.sin(yaw), fz = -Math.cos(yaw);
      const rx = -fz, rz = fx;
      const feet = p.y - (SL.Wreck && SL.Wreck.absent ? 1.7 : 1.4);
      // To the left as you arrive: the mech console is on the right.
      const base = new THREE.Vector3(p.x - rx * 1.6 + fx * 0.6, feet, p.z - rz * 1.6 + fz * 0.6);

      const g = new THREE.Group();
      const metal = new THREE.MeshLambertMaterial({ color: 0x4a5560 });
      const dark = new THREE.MeshLambertMaterial({ color: 0x1c2228 });
      const desk = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.78, 0.6), metal);
      desk.position.y = 0.39;
      g.add(desk);
      const stand = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.3, 0.08), dark);
      stand.position.set(0, 0.93, -0.12);
      g.add(stand);
      const monitor = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.58, 0.06), dark);
      monitor.position.set(0, 1.35, -0.14);
      g.add(monitor);
      const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.82, 0.5),
        new THREE.MeshBasicMaterial({ map: screenTexture() }));
      screen.position.set(0, 1.35, -0.105);
      g.add(screen);
      const keys = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.03, 0.22), dark);
      keys.position.set(0, 0.795, 0.12);
      g.add(keys);
      const glow = new THREE.PointLight(0x7fe8ff, 0.8, 5, 1.6);
      glow.position.set(0, 1.4, 0.4);
      g.add(glow);

      g.position.copy(base);
      // Screen towards where the diver arrives.
      g.rotation.y = Math.atan2(p.x - base.x, p.z - base.z);
      game.addToWorld(g);
      this.group = g;
      this.at = base.clone().setY(base.y + 1.2);
    },

    near(p) {
      return !!(this.at && this.game && this.game.mode === 'creative'
        && p.position.distanceTo(_v.copy(this.at)) < 2.2);
    },

    prompt(p) {
      if (!this.near(p) || p.dead) return null;
      return "[E] use the ship's computer - go anywhere, get infinite materials";
    },

    interact(p) {
      if (!this.near(p) || p.dead || !SL.Travel) return false;
      SL.Travel.open(this.game, { computer: true });
      return true;
    }
  };

  SL.Computer = Computer;
})(window.SL);
