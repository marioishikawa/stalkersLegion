/**
 * Sunlight under the water: the two things that make shallow sea look like sea.
 *
 *  - CAUSTICS. The surface is never flat, so it focuses the sun into a moving
 *    net of bright lines on whatever is below - sand, rock, the wreck, the
 *    fish. Drawn in the shared materials' shaders, from each point's position
 *    in the world and the time, strongest in shallow water and gone by about
 *    forty-five metres down. Only on what faces up towards the light.
 *
 *  - SUN SHAFTS. Rays slanting down from the surface around the diver,
 *    brightening and fading as the waves above move. Soft, additive, and
 *    there only while you are under water and not too deep to see them.
 *
 * On Vireth the light is hot and comes through orange; elsewhere it is white
 * with a little blue in it.
 */
(function (SL) {
  'use strict';

  const SHAFTS = 18;
  const SHAFT_HEIGHT = 34;
  /** Gone by this depth, both effects. */
  const DEEP = 45;

  const uniforms = {
    uTime: { value: 0 },
    uCaustic: { value: 0.32 },
    uSea: { value: 0 },
    uLight: { value: new THREE.Color(0.85, 0.95, 1.0) }
  };

  const VERTEX_HEAD = 'varying vec3 vSunPos;\nvarying float vSunUp;\n';
  const VERTEX_BODY = `
    vSunPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
    vSunUp = normalize(mat3(modelMatrix) * objectNormal).y;`;

  const FRAGMENT_HEAD = `
    uniform float uTime;
    uniform float uCaustic;
    uniform float uSea;
    uniform vec3 uLight;
    varying vec3 vSunPos;
    varying float vSunUp;
    // Two drifting interference patterns; where either is near zero the light
    // is focused into a thin bright line, which is what a caustic net is.
    float sunNet(vec2 p, float t) {
      vec2 a = p * 0.32 + vec2(t * 0.21, t * 0.13);
      vec2 b = p * 0.41 - vec2(t * 0.17, -t * 0.11);
      float v1 = sin(a.x + sin(a.y * 1.3 + t * 0.9)) * sin(a.y + sin(a.x * 1.1 - t * 0.7));
      float v2 = sin(b.x * 1.2 + sin(b.y + t * 1.1)) * sin(b.y * 0.9 + sin(b.x - t * 0.8));
      return pow(1.0 - abs(v1), 7.0) + pow(1.0 - abs(v2), 7.0);
    }
  `;
  const FRAGMENT_BODY = `
    {
      float depth = uSea - vSunPos.y;
      float reach = clamp(1.0 - depth / ${DEEP.toFixed(1)}, 0.0, 1.0) * step(0.0, depth);
      float facing = smoothstep(-0.1, 0.6, abs(vSunUp));
      // A fine net close by, a coarse one further off: the fine one would
      // shimmer at a distance, and the coarse one is all gaps up close.
      float near = sunNet(vSunPos.xz * 4.0, uTime * 1.3);
      float far = sunNet(vSunPos.xz, uTime);
      float net = mix(near, far, smoothstep(6.0, 26.0, distance(cameraPosition, vSunPos)));
      gl_FragColor.rgb += uLight * net * reach * reach * facing * uCaustic * (0.35 + 0.65 * diffuseColor.rgb);
    }
  `;

  // Detail for the sea floor, rock and plants: big soft blotches so no stretch
  // of sand is one flat colour, sand ripples on what lies flat, and a fine
  // grain up close. Worked out from each point's place in the world, so it
  // costs no textures and never repeats.
  const DETAIL_HEAD = `
    float dHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float dNoise(vec2 p) {
      vec2 i = floor(p), f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      return mix(mix(dHash(i), dHash(i + vec2(1.0, 0.0)), f.x),
                 mix(dHash(i + vec2(0.0, 1.0)), dHash(i + vec2(1.0, 1.0)), f.x), f.y);
    }
  `;
  const DETAIL_BODY = `
    {
      float dist = distance(cameraPosition, vSunPos);
      float near = 1.0 - smoothstep(16.0, 55.0, dist);
      // Walls get the pattern too: height folded in so it does not smear.
      vec2 q = vSunPos.xz + vec2(vSunPos.y * 0.71, -vSunPos.y * 0.53);
      float blot = dNoise(q * 0.31) * 0.6 + dNoise(q * 1.17 + 7.3) * 0.4;
      float grain = dNoise(q * 8.5);
      float lying = smoothstep(0.55, 0.92, abs(vSunUp));
      float ripple = sin(q.x * 1.7 + q.y * 0.6 + blot * 6.0);
      // Rock faces: layered bands of strata, thin dark cracks and a mid-size
      // mottle, so a cliff up close reads as stone instead of grey plastic.
      float wall = 1.0 - lying;
      float mid = dNoise(q * 3.3 + 2.1);
      float strata = sin(vSunPos.y * 2.6 + blot * 3.0) * 0.5 + 0.5;
      float crack = 1.0 - smoothstep(0.0, 0.045, abs(dNoise(q * 1.9 + 11.0) - 0.5));
      float d = (blot - 0.5) * 0.24 + ((grain - 0.5) * 0.11 + ripple * 0.05 * lying) * near
        + ((mid - 0.5) * 0.16 + (strata - 0.5) * 0.10 * wall - crack * 0.22 * (0.2 + wall * 0.8)) * near;
      gl_FragColor.rgb *= 1.0 + d;
    }
  `;

  /** Teaches a lit material to draw caustics. */
  function addCaustics(material, extra, detail) {
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms);
      if (extra) Object.assign(shader.uniforms, extra.uniforms);
      shader.vertexShader = VERTEX_HEAD + (extra && extra.vhead ? extra.vhead : '') + shader.vertexShader
        .replace('#include <begin_vertex>', '#include <begin_vertex>' + (extra && extra.vbegin ? extra.vbegin : ''))
        .replace('#include <project_vertex>', '#include <project_vertex>' + VERTEX_BODY + (extra && extra.vbody ? extra.vbody : ''));
      shader.fragmentShader = FRAGMENT_HEAD + (detail ? DETAIL_HEAD : '') + (extra ? extra.head : '') + shader.fragmentShader.replace(
        '#include <fog_fragment>', (detail ? DETAIL_BODY : '') + FRAGMENT_BODY + (extra ? extra.body : '') + '\n#include <fog_fragment>');
    };
    material.customProgramCacheKey = () => 'caustics' + (extra ? '-skin' : '') + (detail ? '-detail' : '') + material.type;
    material.needsUpdate = true;
  }

  /** A soft vertical streak: bright at the top, gone at the bottom, feathered at the sides. */
  function shaftTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 32; canvas.height = 128;
    const ctx = canvas.getContext('2d');
    const image = ctx.createImageData(32, 128);
    for (let y = 0; y < 128; y++) {
      const down = y / 127;
      const v = Math.pow(1 - down, 1.6);
      for (let x = 0; x < 32; x++) {
        const side = 1 - Math.pow(Math.abs(x / 15.5 - 1), 2);
        const a = Math.max(0, v * side);
        const i = (y * 32 + x) * 4;
        image.data[i] = 255; image.data[i + 1] = 255; image.data[i + 2] = 255;
        image.data[i + 3] = Math.round(a * 255);
      }
    }
    ctx.putImageData(image, 0, 0);
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
    return tex;
  }

  const _v = new THREE.Vector3();

  const Light = {
    shafts: [],
    /** The caustics' settings, shared by every material that draws them. */
    uniforms,

    attach(game) {
      this.game = game;
      // Every lit look gets the sunlight - both of the Graphics setting's, so
      // switching between them keeps it.
      const G = SL.Graphics;
      if (G && G.highSet) {
        addCaustics(G.low.surface, null, true);
        addCaustics(G.highSet.surface, null, true);
        addCaustics(G.highSet.skin, G.skinExtras());
      } else {
        addCaustics(game.materials.surface, null, true);
      }
      addCaustics(game.materials.jelly);
      uniforms.uSea.value = SL.WATER_LEVEL;

      const texture = shaftTexture();
      const geometry = new THREE.PlaneGeometry(1, SHAFT_HEIGHT);
      this.group = new THREE.Group();
      for (let i = 0; i < SHAFTS; i++) {
        const material = new THREE.MeshBasicMaterial({
          map: texture, color: 0xffffff, transparent: true, opacity: 0, depthWrite: false,
          blending: THREE.AdditiveBlending, side: THREE.DoubleSide
        });
        const mesh = new THREE.Mesh(geometry, material);
        mesh.rotation.order = 'YXZ';
        mesh.frustumCulled = false;
        this.group.add(mesh);
        this.shafts.push({ mesh, phase: Math.random() * 10, speed: 0.4 + Math.random() * 0.6, x: 0, z: 0, placed: false });
      }
      game.scene.add(this.group);
    },

    /** Puts a shaft somewhere round the diver, mostly ahead where it can be seen. */
    place(s, p, forward) {
      const angle = Math.atan2(forward.z, forward.x) + (Math.random() - 0.5) * 2.4;
      const r = 4 + Math.random() * 30;
      s.x = p.x + Math.cos(angle) * r;
      s.z = p.z + Math.sin(angle) * r;
      s.width = 0.8 + Math.random() * 2.6;
      s.phase = Math.random() * 10;
      s.placed = true;
    },

    update(dt) {
      const game = this.game;
      if (!game || !game.player) return;
      uniforms.uTime.value = game.time;

      // The colour of the sun through this planet's water.
      const hot = SL.Planet && SL.Planet.onVireth;
      const cold = SL.Planet && SL.Planet.onFrost;
      if (cold) uniforms.uLight.value.setRGB(0.78, 0.92, 1.0);
      else uniforms.uLight.value.setRGB(hot ? 1.0 : 0.85, hot ? 0.72 : 0.95, hot ? 0.42 : 1.0);

      const p = game.player.position;
      const depth = SL.WATER_LEVEL - p.y;
      // Seen from under the surface, and from not too deep.
      const visible = depth > 0.4 ? SL.clamp(1 - depth / DEEP, 0, 1) : 0;
      this.group.visible = visible > 0.01;
      if (!this.group.visible) return;

      game.camera.getWorldDirection(_v);
      _v.y = 0;
      if (_v.lengthSq() < 1e-6) _v.set(0, 0, -1);
      _v.normalize();
      const t = game.time;

      for (const s of this.shafts) {
        const dx = s.x - p.x, dz = s.z - p.z;
        if (!s.placed || dx * dx + dz * dz > 40 * 40) this.place(s, p, _v);
        // The whole field drifts slowly, as the surface does.
        s.x += Math.sin(t * 0.05 + s.phase) * dt * 0.3;
        s.z += Math.cos(t * 0.04 + s.phase) * dt * 0.3;

        // Hung from the surface - or from the sea floor, where that is higher.
        const floor = SL.Biomes.floorHeightAt(s.x, s.z);
        const top = SL.WATER_LEVEL - 0.3;
        const length = Math.min(SHAFT_HEIGHT, top - floor);
        const m = s.mesh;
        m.scale.set(s.width, Math.max(0.1, length / SHAFT_HEIGHT), 1);
        m.position.set(s.x, top - length / 2, s.z);
        // Turned to face you, and leaning the way the sun comes in.
        m.rotation.y = Math.atan2(p.x - s.x, p.z - s.z);
        m.rotation.z = 0.22;

        // Waves passing over: each shaft brightens and fades on its own beat,
        // and is put somewhere new each time it goes out.
        const beat = Math.sin(t * s.speed + s.phase);
        if (beat < -0.97) s.placed = false;
        m.material.opacity = Math.max(0, beat) * 0.16 * visible;
        m.material.color.copy(uniforms.uLight.value);
      }
    }
  };

  SL.Light = Light;
})(window.SL);
