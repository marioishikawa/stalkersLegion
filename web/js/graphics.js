/**
 * Graphics: the look of the sea, and a High / Low switch for it.
 *
 * On High:
 *
 *  - MATERIALS. Everything lit is drawn with a physically based material
 *    instead of the old flat one. The sea floor is rough and matt; creatures
 *    get their own "skin" - smoother, so light catches it the way it catches a
 *    wet fish, with a soft rim of the water's own colour round every edge,
 *    which is what separates an animal from the blue behind it underwater.
 *
 *  - POST-PROCESSING. The picture is drawn off screen first, then finished:
 *    whatever is bright (glowing fish, lamps, the sun through the surface)
 *    bleeds a soft glow into the water round it, the colours are graded a
 *    little richer, and the corners darken gently, like looking out of a mask.
 *
 *  - MARINE SNOW. Tiny specks of drifting matter in the water all round you,
 *    which is what makes water look like water rather than empty air.
 *
 * On Low everything is as it was: the plain materials, drawn straight to the
 * screen. The setting is remembered between visits.
 */
(function (SL) {
  'use strict';

  const KEY = 'rustjaw.graphics';
  function stored() {
    try { return localStorage.getItem(KEY); } catch (e) { return null; }
  }
  function store(v) {
    try { localStorage.setItem(KEY, v); } catch (e) { /* private window: just not remembered */ }
  }

  const rim = { uRim: { value: new THREE.Color(0.3, 0.7, 0.8) }, uRimStrength: { value: 0.42 } };

  const RIM_HEAD = 'uniform vec3 uRim;\nuniform float uRimStrength;\nvarying float vScale;\nvarying vec3 vObj;\n';
  // The body's own coordinates and its scale size, for the scale pattern.
  const SKIN_VHEAD = 'attribute float aScale;\nuniform float uTime;\nvarying float vScale;\nvarying vec3 vObj;\n';
  // Fins carry a negative number there: how far their edge may ripple. Every
  // fin waves out of its own plane, in a wave that runs along it, each fish
  // a little out of step with the next.
  const SKIN_VBEGIN = `
  if (aScale < 0.0) {
    float amp = -aScale;
    vec3 fn = normalize(objectNormal);
    fn *= dot(fn, vec3(0.83, 0.55, 0.07)) < 0.0 ? -1.0 : 1.0;
    float k = 0.26 / amp;
    float ph = modelMatrix[3].x * 1.7 + modelMatrix[3].z * 1.3;
    transformed += fn * amp * sin(uTime * 6.5 + ph + (position.z + position.y * 0.6) * k);
  }
`;
  const SKIN_VBODY = '\n  vScale = aScale;\n  vObj = position;\n';
  const RIM_BODY = `
    {
      // The edge of a body, seen against the water, picks up the water's light.
      vec3 rn = normalize(vNormal);
      float edge = 1.0 - clamp(abs(dot(rn, normalize(vViewPosition))), 0.0, 1.0);
      gl_FragColor.rgb += uRim * pow(edge, 3.0) * uRimStrength;
      // A little fill light from the animal's own colours, so a fish's
      // colours still read in dim water instead of going muddy.
      gl_FragColor.rgb += diffuseColor.rgb * 0.07;

      if (vScale > 0.0) {
        float dist = length(vViewPosition);
        // Faded out before the pattern gets small enough to shimmer.
        float fade = 1.0 - smoothstep(vScale * 28.0, vScale * 80.0, dist);
        if (fade > 0.0) {
          // Overlapping scales: rows offset by half a scale, each with a
          // darker rim towards the tail and a soft highlight in its middle.
          vec2 q = vec2(vObj.z, vObj.y * 1.35) / vScale;
          q.x += mod(floor(q.y), 2.0) * 0.5;
          vec2 f = fract(q) - 0.5;
          float d = length(f * vec2(1.0, 0.85));
          float rimS = smoothstep(0.30, 0.5, d);
          gl_FragColor.rgb *= 1.0 - rimS * 0.13 * fade;
          gl_FragColor.rgb += gl_FragColor.rgb * (0.5 - d) * 0.16 * fade;
        }
        // Shimmer: a thin-film rainbow at glancing angles, like a wet, silvery flank.
        float ndv = abs(dot(rn, normalize(vViewPosition)));
        vec3 irid = 0.5 + 0.5 * cos(6.2831 * (ndv * 1.6 + vec3(0.0, 0.33, 0.67)));
        gl_FragColor.rgb += irid * pow(1.0 - ndv, 2.2) * 0.07;
      }
    }
  `;

  // --- Post-processing --------------------------------------------------------

  const QUAD_VERT = `
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
  `;

  const BRIGHT_FRAG = `
    uniform sampler2D tScene;
    uniform float uThreshold;
    varying vec2 vUv;
    void main() {
      vec3 c = texture2D(tScene, vUv).rgb;
      float l = dot(c, vec3(0.299, 0.587, 0.114));
      gl_FragColor = vec4(c * smoothstep(uThreshold, uThreshold + 0.25, l), 1.0);
    }
  `;

  const BLUR_FRAG = `
    uniform sampler2D tInput;
    uniform vec2 uStep;
    varying vec2 vUv;
    void main() {
      vec3 c = texture2D(tInput, vUv).rgb * 0.227;
      c += texture2D(tInput, vUv + uStep * 1.385).rgb * 0.316;
      c += texture2D(tInput, vUv - uStep * 1.385).rgb * 0.316;
      c += texture2D(tInput, vUv + uStep * 3.231).rgb * 0.070;
      c += texture2D(tInput, vUv - uStep * 3.231).rgb * 0.070;
      gl_FragColor = vec4(c, 1.0);
    }
  `;

  const FINAL_FRAG = `
    uniform sampler2D tScene;
    uniform sampler2D tBloom;
    uniform float uBloom;
    uniform float uExposure;
    uniform float uVignette;
    uniform float uSaturation;
    uniform float uContrast;
    uniform float uTime;
    varying vec2 vUv;
    void main() {
      vec3 c = texture2D(tScene, vUv).rgb;
      c += texture2D(tBloom, vUv).rgb * uBloom;
      // Brought down overall: the lit materials and the glow together came out too bright.
      c *= uExposure;
      // A touch richer and a touch more contrast, round the middle grey.
      float l = dot(c, vec3(0.299, 0.587, 0.114));
      c = mix(vec3(l), c, uSaturation);
      c = (c - 0.5) * uContrast + 0.5;
      // The edge of the mask.
      vec2 d = vUv - 0.5;
      c *= 1.0 - uVignette * smoothstep(0.25, 0.75, dot(d, d) * 2.2);
      // A whisper of grain, so flat water does not band.
      float n = fract(sin(dot(vUv * 1000.0 + uTime, vec2(12.9898, 78.233))) * 43758.5453);
      c += (n - 0.5) * 0.012;
      gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
    }
  `;

  function target(w, h, game, depth) {
    const opts = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat, depthBuffer: !!depth };
    const caps = game.renderer.capabilities;
    if (depth && caps.isWebGL2 && THREE.WebGLMultisampleRenderTarget) {
      const t = new THREE.WebGLMultisampleRenderTarget(w, h, opts);
      t.samples = 4;
      return t;
    }
    return new THREE.WebGLRenderTarget(w, h, opts);
  }

  // --- Marine snow -------------------------------------------------------------

  const SNOW = 1400;
  const SNOW_BOX = 36;

  const SNOW_VERT = `
    uniform vec3 uCam;
    uniform float uTime;
    uniform float uBox;
    uniform float uScale;
    attribute float aSeed;
    varying float vFade;
    void main() {
      // Each speck lives in a box that follows the camera, wrapping round, so
      // there are always specks everywhere you look and never one at a seam.
      vec3 drift = vec3(sin(uTime * 0.07 + aSeed * 6.3), -0.05, cos(uTime * 0.05 + aSeed * 4.1)) * uTime * 0.12;
      vec3 p = mod(position + drift - uCam + uBox * 0.5, uBox) - uBox * 0.5 + uCam;
      vec4 mv = modelViewMatrix * vec4(p, 1.0);
      float dist = -mv.z;
      // Gone right in front of the mask, where a speck would be a blurry blob.
      vFade = smoothstep(uBox * 0.5, uBox * 0.15, dist) * smoothstep(1.2, 3.0, dist);
      gl_PointSize = min(uScale * (0.6 + aSeed * 0.8) / max(dist, 0.1), uScale * 0.09);
      gl_Position = projectionMatrix * mv;
    }
  `;
  const SNOW_FRAG = `
    uniform vec3 uTint;
    varying float vFade;
    void main() {
      vec2 d = gl_PointCoord - 0.5;
      float a = smoothstep(0.25, 0.0, dot(d, d)) * vFade * 0.55;
      if (a < 0.01) discard;
      gl_FragColor = vec4(uTint, a);
    }
  `;

  const Graphics = {
    // A phone starts on Low; the pause screen can still turn it up.
    level: (stored() || (SL.Phone && SL.Phone.on ? 'low' : 'high')) === 'low' ? 'low' : 'high',
    get high() { return this.level === 'high'; },
    rim,

    /** Called from the game as soon as its materials exist, before the sunlight is added to them. */
    setup(game) {
      this.game = game;
      const m = game.materials;
      // Both sets are kept, so the switch can change over without rebuilding the world.
      this.low = { surface: m.surface, skin: m.surface };
      this.highSet = {
        surface: new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.9, metalness: 0 }),
        skin: new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.42, metalness: 0.04 })
      };
      if (this.high) { m.surface = this.highSet.surface; m.skin = this.highSet.skin; }
      else { m.skin = m.surface; }
    },

    /** The extra fragment code the skin material is given, alongside the caustics. */
    skinExtras() { return { head: RIM_HEAD, body: RIM_BODY, vhead: SKIN_VHEAD, vbody: SKIN_VBODY, vbegin: SKIN_VBEGIN, uniforms: rim }; },

    buildPost() {
      const game = this.game;
      const size = game.renderer.getDrawingBufferSize(new THREE.Vector2());
      const w = Math.max(2, size.x), h = Math.max(2, size.y);
      if (this.post && this.post.w === w && this.post.h === h) return this.post;
      if (this.post) for (const t of ['scene', 'a', 'b']) this.post[t].dispose();
      const qw = Math.max(2, Math.round(w / 4)), qh = Math.max(2, Math.round(h / 4));
      const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
      quad.frustumCulled = false;
      const scene = new THREE.Scene();
      scene.add(quad);
      const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
      const mat = (frag, uniforms) => new THREE.ShaderMaterial({ vertexShader: QUAD_VERT, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false });
      const post = this.post = {
        w, h, quad, scene, cam,
        scene: null,
        sceneRT: target(w, h, game, true),
        a: target(qw, qh, game, false),
        b: target(qw, qh, game, false),
        bright: mat(BRIGHT_FRAG, { tScene: { value: null }, uThreshold: { value: 0.78 } }),
        blur: mat(BLUR_FRAG, { tInput: { value: null }, uStep: { value: new THREE.Vector2() } }),
        final: mat(FINAL_FRAG, {
          tScene: { value: null }, tBloom: { value: null }, uBloom: { value: 0.4 }, uExposure: { value: 0.86 },
          uVignette: { value: 0.32 }, uSaturation: { value: 1.08 }, uContrast: { value: 1.04 }, uTime: { value: 0 }
        }),
        quadScene: scene
      };
      post.scene = post.sceneRT;
      post.qw = qw; post.qh = qh;
      return post;
    },

    buildSnow() {
      const pos = new Float32Array(SNOW * 3), seed = new Float32Array(SNOW);
      for (let i = 0; i < SNOW; i++) {
        pos[i * 3] = Math.random() * SNOW_BOX; pos[i * 3 + 1] = Math.random() * SNOW_BOX; pos[i * 3 + 2] = Math.random() * SNOW_BOX;
        seed[i] = Math.random();
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
      this.snowUniforms = {
        uCam: { value: new THREE.Vector3() }, uTime: { value: 0 }, uBox: { value: SNOW_BOX },
        uScale: { value: 60 }, uTint: { value: new THREE.Color(0.8, 0.9, 0.9) }
      };
      const mat = new THREE.ShaderMaterial({
        vertexShader: SNOW_VERT, fragmentShader: SNOW_FRAG, uniforms: this.snowUniforms,
        transparent: true, depthWrite: false
      });
      this.snow = new THREE.Points(geo, mat);
      this.snow.frustumCulled = false;
      this.game.scene.add(this.snow);
    },

    /** Swaps every lit thing in the scene between the two looks. */
    set(level) {
      if (level === this.level) return;
      const from = this.high ? this.highSet : this.low;
      this.level = level;
      store(level);
      const to = this.high ? this.highSet : this.low;
      const game = this.game;
      const swap = (o) => {
        if (!o.material) return;
        if (o.material === from.surface) o.material = to.surface;
        else if (o.material === from.skin) o.material = to.skin;
      };
      game.scene.traverse(swap);
      for (const f of game.fish) f.object.traverse(swap);
      game.materials.surface = to.surface;
      game.materials.skin = to.skin;
      if (this.snow) this.snow.visible = this.high;
    },

    /** Draws a frame: straight to the screen on Low, through the finishing passes on High. */
    render(game) {
      const r = game.renderer;
      const cam = game.camera;
      // Keep the rim the colour of the water you are in.
      rim.uRim.value.copy(game.scene.fog.color).multiplyScalar(2.2).addScalar(0.06);
      // The new materials catch the sun's net on the sand much more strongly; softened to match.
      if (SL.Light && SL.Light.uniforms) SL.Light.uniforms.uCaustic.value = this.high ? 0.2 : 0.32;
      if (this.high) {
        if (!this.snow) this.buildSnow();
        const under = cam.getWorldPosition(_v).y < SL.WATER_LEVEL;
        this.snow.visible = under;
        this.snowUniforms.uCam.value.copy(_v);
        this.snowUniforms.uTime.value = game.time || 0;
        this.snowUniforms.uTint.value.copy(game.scene.fog.color).multiplyScalar(3).addScalar(0.25);
        this.snowUniforms.uScale.value = 60 * r.getPixelRatio();
      }
      if (!this.high) { r.render(game.scene, cam); return; }

      const post = this.buildPost();
      r.setRenderTarget(post.sceneRT);
      r.render(game.scene, cam);
      post.quad.material = post.bright;
      post.bright.uniforms.tScene.value = post.sceneRT.texture;
      r.setRenderTarget(post.a);
      r.render(post.quadScene, post.cam);
      // Two blurs each way, at a quarter of the size: soft and cheap.
      for (let i = 0; i < 2; i++) {
        post.quad.material = post.blur;
        post.blur.uniforms.tInput.value = post.a.texture;
        post.blur.uniforms.uStep.value.set((1 + i) / post.qw, 0);
        r.setRenderTarget(post.b);
        r.render(post.quadScene, post.cam);
        post.blur.uniforms.tInput.value = post.b.texture;
        post.blur.uniforms.uStep.value.set(0, (1 + i) / post.qh);
        r.setRenderTarget(post.a);
        r.render(post.quadScene, post.cam);
      }
      post.quad.material = post.final;
      post.final.uniforms.tScene.value = post.sceneRT.texture;
      post.final.uniforms.tBloom.value = post.a.texture;
      post.final.uniforms.uTime.value = (game.time || 0) % 100;
      r.setRenderTarget(null);
      r.render(post.quadScene, post.cam);
    }
  };

  const _v = new THREE.Vector3();
  SL.Graphics = Graphics;
})(window.SL);
