/**
 * The end of the game.
 *
 * Back on Earth after Vireth, you walk to NASA with everything you found. They
 * spend a long time with it; then the newspaper comes out, and you are on the
 * front page. That is the game finished - and you can keep playing after it.
 */
(function (SL) {
  'use strict';

  function screen(id, html) {
    let el = document.getElementById(id);
    if (!el) {
      el = document.createElement('div');
      el.className = 'screen';
      el.id = id;
      document.body.appendChild(el);
    }
    el.innerHTML = html;
    return el;
  }

  function open(game, el) {
    game.completionOpen = true;
    game.setPaused(true);
    document.getElementById('pauseScreen').classList.remove('is-visible');
    el.classList.add('is-visible');
    game.updateCursor();
  }

  function close(game, el) {
    el.classList.remove('is-visible');
    game.completionOpen = false;
  }

  const plural = (n, one, many) => n + ' ' + (n === 1 ? one : many);

  const Ending = {
    /** What NASA makes of it all. */
    showResearch(game) {
      const r = (game.world && game.world.research) || {};
      const legion = (game.world && game.world.legion) || null;
      const el = screen('researchScreen',
        '<h1 class="screen__title">NASA\'s <em>research</em></h1><div class="screen__rule"></div>'
        + '<p class="screen__sub" id="researchText"></p>'
        + '<div class="menu__actions"><button class="screen__cta" type="button" id="researchNext">Read the newspaper</button></div>');
      const lines = [];
      lines.push('You tip everything out on a long white table at NASA: scans, samples, a jar of red sand, '
        + 'the notes you kept. The scientists do not go home for three weeks.');
      if (legion) {
        lines.push('From Legion: ' + plural(legion.species || 0, 'species', 'species') + ' catalogued and '
          + plural(legion.levs || 0, 'leviathan', 'leviathans') + ' brought down - rustjaws, a Kraken, a Megalodon.');
      }
      lines.push('From Vireth: ' + plural(r.species || 0, 'species', 'species') + ' catalogued and '
        + plural(r.levs || 0, 'leviathan', 'leviathans') + ' - the Scorchmaw, the Lashwyrm, the Flarebell and the Sunsteed among them.');
      if (r.fish && r.fish.length) lines.push('And in a tiny aquarium, still swimming: ' + r.fish.join(', ') + '.');
      lines.push('Their verdict: two living oceans on two other worlds, and you swam in both.');
      el.querySelector('#researchText').textContent = lines.join('  ');
      el.querySelector('#researchNext').addEventListener('click', () => {
        close(game, el);
        this.showPaper(game);
      });
      open(game, el);
      game.audio.craft();
    },

    /**
     * Takes the newspaper's photo with a camera of its own, drawn off screen
     * and read back pixel by pixel - copying the screen itself comes back
     * blank in browsers that clear it as soon as it has been shown.
     */
    photograph(game) {
      const W = 640, H = 360;
      const cam = new THREE.PerspectiveCamera(55, W / H, 0.1, 600);
      if (SL.Earth && SL.Earth.active && SL.Earth.door) {
        const start = SL.Earth.startPoint().position;
        cam.position.set(start.x - 2, start.y + 8, start.z);
        cam.lookAt(SL.Earth.door.x, SL.Earth.door.y + 6, SL.Earth.door.z);
      } else {
        cam.position.copy(game.camera.getWorldPosition(new THREE.Vector3()));
        cam.quaternion.copy(game.camera.getWorldQuaternion(new THREE.Quaternion()));
      }
      const target = new THREE.WebGLRenderTarget(W, H);
      const r = game.renderer;
      const before = r.getRenderTarget();
      r.setRenderTarget(target);
      r.render(game.scene, cam);
      const pixels = new Uint8Array(W * H * 4);
      r.readRenderTargetPixels(target, 0, 0, W, H, pixels);
      r.setRenderTarget(before);
      target.dispose();

      const canvas = document.createElement('canvas');
      canvas.width = W; canvas.height = H;
      const ctx = canvas.getContext('2d');
      const image = ctx.createImageData(W, H);
      // GL rows run bottom to top.
      for (let y = 0; y < H; y++) {
        image.data.set(pixels.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4);
      }
      ctx.putImageData(image, 0, 0);
      return canvas.toDataURL('image/jpeg', 0.85);
    },

    /** The front page. */
    showPaper(game) {
      const r = (game.world && game.world.research) || {};
      const legion = (game.world && game.world.legion) || {};
      const name = game.world ? game.world.name.replace(/ · (Vireth|Earth)$/, '') : 'Diver';

      // A photograph: the town, looking down the street to NASA and the pad.
      let photo = '';
      try { photo = this.photograph(game); } catch (e) { photo = ''; }

      const species = (legion.species || 0) + (r.species || 0);
      const levs = (legion.levs || 0) + (r.levs || 0);
      const date = new Date().toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
      const el = screen('paperScreen',
        '<article class="paper">'
        + '<header class="paper__mast"><span class="paper__date"></span><h1 class="paper__name">The Daily Tide</h1>'
        + '<span class="paper__price">Special edition</span></header>'
        + '<h2 class="paper__headline">Diver home from two alien oceans</h2>'
        + '<p class="paper__deck">Rustjaws, a Kraken and a burning sea: NASA calls the haul "the biggest find in history"</p>'
        + '<figure class="paper__photo"><img alt="The diver\'s view on returning to Earth"><figcaption>Home: the street down to NASA, where the research was handed over.</figcaption></figure>'
        + '<div class="paper__body"><p id="paperStory"></p><p id="paperStory2"></p></div>'
        + '</article>'
        + '<div class="menu__actions"><button class="screen__cta" type="button" id="paperKeep">The end · keep playing</button>'
        + '<button class="screen__cta screen__cta--quiet" type="button" id="paperLeave">Back to the menu</button></div>');
      el.querySelector('.paper__date').textContent = date;
      const img = el.querySelector('.paper__photo img');
      if (photo) img.src = photo; else el.querySelector('.paper__photo').remove();
      el.querySelector('#paperStory').textContent =
        'A diver known to friends as ' + name + ' has come home from not one but two oceans on other worlds, '
        + 'bringing back scans of ' + plural(species, 'creature', 'creatures') + ' nobody on Earth had seen before '
        + 'and the story of ' + plural(levs, 'leviathan', 'leviathans') + ' that will not be troubling anyone again. '
        + 'The first, Legion, was a sea of rusted wrecks and metal-chewing rustjaws. The second, Vireth, '
        + 'was hotter - red water, a Boiling Field and a Smoulder Plain - and the rustjaws had got there too.';
      el.querySelector('#paperStory2').textContent =
        (r.fisher ? '"Best fishing trip of my life," said the local fisherman who went along. '
          : 'NASA says the second ship\'s crash was "a learning experience". ')
        + (r.fish && r.fish.length ? 'Also returned: ' + plural(r.fish.length, 'small fish', 'small fish')
          + ' in a tiny aquarium, now the most famous fish on the planet. ' : '')
        + 'Asked what comes next, the diver said only that the sea at home looked very calm.';
      el.querySelector('#paperKeep').addEventListener('click', () => { close(game, el); game.enter(); });
      el.querySelector('#paperLeave').addEventListener('click', () => { close(game, el); game.quitToMenu(); });

      if (game.world) {
        game.world.gameFinished = true;
        game.world.researchDone = true;
      }
      game.saveWorld();
      open(game, el);
    }
  };

  SL.Ending = Ending;
})(window.SL);
