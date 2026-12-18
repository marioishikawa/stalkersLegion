/**
 * The end of the game.
 *
 * Back on Earth after Vireth, you walk to NAZA with everything you found. They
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
    /** What NAZA makes of it all. */
    showResearch(game) {
      const r = (game.world && game.world.research) || {};
      const legion = (game.world && game.world.legion) || null;
      const el = screen('researchScreen',
        '<h1 class="screen__title">NAZA\'s <em>research</em></h1><div class="screen__rule"></div>'
        + '<p class="screen__sub" id="researchText"></p>'
        + '<div class="menu__actions"><button class="screen__cta" type="button" id="researchNext">Read the newspaper</button></div>');
      const lines = [];
      lines.push('You tip everything out on a long white table at NAZA: scans, samples, a jar of red sand, '
        + 'the notes you kept. The scientists do not go home for three weeks.');
      if (legion) {
        lines.push('From Staqrust: ' + plural(legion.species || 0, 'species', 'species') + ' catalogued and '
          + plural(legion.levs || 0, 'leviathan', 'leviathans') + ' brought down - stalkers, a Kraken, a Megalodon.');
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
        const withFisher = !!((game.world && game.world.research) || {}).fisher;
        // With the fisherman in it, a photo taken standing in the street;
        // without him, from higher up, over the parked cars.
        cam.position.set(start.x - 2, start.y + (withFisher ? 0.2 : 8), start.z);
        cam.lookAt(SL.Earth.door.x, SL.Earth.door.y + (withFisher ? 2.5 : 6), SL.Earth.door.z);
      } else {
        cam.position.copy(game.camera.getWorldPosition(new THREE.Vector3()));
        cam.quaternion.copy(game.camera.getWorldQuaternion(new THREE.Quaternion()));
      }
      // If the fisherman came along, he is in the picture: stood in the
      // street in his yellow coat, a little way in front of the camera.
      let fisher = null;
      const r0 = (game.world && game.world.research) || {};
      if (r0.fisher && SL.People && SL.People.figure) {
        fisher = SL.People.figure(false);
        const ahead = new THREE.Vector3();
        cam.getWorldDirection(ahead);
        ahead.y = 0; ahead.normalize();
        const at = cam.position.clone().addScaledVector(ahead, 5);
        at.x -= ahead.z * 1.3; at.z += ahead.x * 1.3;
        at.y = SL.Earth && SL.Earth.active ? SL.Earth.groundAt(at.x, at.z) : at.y - 6;
        fisher.position.copy(at);
        fisher.rotation.y = Math.atan2(cam.position.x - at.x, cam.position.z - at.z);
        game.scene.add(fisher);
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
      if (fisher) game.scene.remove(fisher);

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

      // A photograph: the town, looking down the street to NAZA and the pad.
      let photo = '';
      try { photo = this.photograph(game); } catch (e) { photo = ''; }

      const species = (legion.species || 0) + (r.species || 0);
      const levs = (legion.levs || 0) + (r.levs || 0);
      const date = new Date().toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
      const el = screen('paperScreen',
        '<article class="paper">'
        + '<header class="paper__mast"><span class="paper__date"></span><h1 class="paper__name">The Daily Tide</h1>'
        + '<span class="paper__price">Special edition</span></header>'
        + '<h2 class="paper__headline"></h2>'
        + '<p class="paper__deck">Stalkers, a Kraken and a burning sea: NAZA calls the haul "the biggest find in history"</p>'
        + '<figure class="paper__photo"><img alt="The diver\'s view on returning to Earth"><figcaption>Home: the street down to NAZA, where the research was handed over.</figcaption></figure>'
        + '<div class="paper__body"><p id="paperStory"></p><p id="paperStory2"></p></div>'
        + '</article>'
        + '<div class="menu__actions"><button class="screen__cta" type="button" id="paperKeep">The end · keep playing</button>'
        + '<button class="screen__cta screen__cta--quiet" type="button" id="paperLeave">Back to the menu</button></div>');
      el.querySelector('.paper__date').textContent = date;
      el.querySelector('.paper__headline').textContent = r.fisher
        ? 'Diver and fisherman home from two alien oceans' : 'Diver home from two alien oceans';
      if (r.fisher) {
        el.querySelector('.paper__photo figcaption').textContent =
          'The fisherman back on his own street, the day the research was handed over to NAZA.';
      }
      const img = el.querySelector('.paper__photo img');
      if (photo) img.src = photo; else el.querySelector('.paper__photo').remove();
      el.querySelector('#paperStory').textContent =
        'A diver known to friends as ' + name + ' has come home from not one but two oceans on other worlds, '
        + 'bringing back scans of ' + plural(species, 'creature', 'creatures') + ' nobody on Earth had seen before '
        + 'and the story of ' + plural(levs, 'leviathan', 'leviathans') + ' that will not be troubling anyone again. '
        + 'The first, Staqrust, was a sea of rusted wrecks and metal-chewing stalkers. The second, Vireth, '
        + 'was hotter - red water, a Boiling Field and a Smoulder Plain - and the stalkers had got there too.';
      el.querySelector('#paperStory2').textContent =
        (r.fisher ? '"Best fishing trip of my life," said the local fisherman who went along. '
          : 'NAZA says the second ship\'s crash was "a learning experience". ')
        + (r.fish && r.fish.length ? 'Also returned: ' + plural(r.fish.length, 'small fish', 'small fish')
          + ' in a tiny aquarium, now the most famous fish on the planet. ' : '')
        + 'Asked what comes next, the diver said only that the sea at home looked very calm.';
      el.querySelector('#paperKeep').addEventListener('click', () => {
        close(game, el);
        game.enter();
        game.hud.toast('NAZA wants to see you again - they have found a frozen planet');
      });
      el.querySelector('#paperLeave').addEventListener('click', () => { close(game, el); game.quitToMenu(); });

      if (game.world) {
        game.world.gameFinished = true;
        game.world.researchDone = true;
      }
      game.saveWorld();
      open(game, el);
    }
  };

  /**
   * After the ending: NAZA's next mission. A signal from a frozen world, and
   * a ship built for the cold - and this time it lands where it should.
   */
  Ending.showFrostMission = function (game, startAt) {
    const el = screen('frostScreen',
      '<h1 class="screen__title">A new <em>mission</em></h1><div class="screen__rule"></div>'
      + '<p class="screen__sub" id="frostText"></p>'
      + '<div class="menu__actions"><button class="screen__cta" type="button" id="frostGo">Fly to Frostmere</button>'
      + '<button class="screen__cta screen__cta--quiet" type="button" id="frostStay">Not yet</button></div>');
    const step = (n) => {
      const text = el.querySelector('#frostText');
      const go = el.querySelector('#frostGo');
      if (n === 0) {
        text.textContent = 'The scientists at NAZA have been busy since the newspaper came out. While they went '
          + 'through your research, their telescopes picked up a third ocean - on a planet so cold its islands '
          + 'are white with snow. They have called it Frostmere. Something big swims round one of those islands, '
          + 'and something with glowing blue eyes lives in the deep. They want you to go and look.';
        go.textContent = 'Build the ship';
      } else {
        text.textContent = 'This time the ship is built for the cold: thick hull, heaters, a proper landing. '
          + 'A long flight, a lot of stars' + (SL.People && SL.People.joined ? ', and an empty seat beside you - '
          + 'the fisherman stayed home, he does not like the cold' : '') + '. Then a sea of pale blue ice water, and a white island on the '
          + 'horizon. You land in the Frost Shallows. Mind the orca.';
        go.textContent = 'Climb out';
      }
      el.dataset.step = n;
    };
    step(startAt || 0);
    const stay = el.querySelector('#frostStay');
    stay.style.display = startAt ? 'none' : '';
    el.querySelector('#frostGo').addEventListener('click', () => {
      close(game, el);
      // Yes to the mission: NAZA builds the ship, and you climb aboard it yourself.
      if (el.dataset.step === '0' && SL.Earth && SL.Earth.active) { game.enter(); SL.Earth.orderFrostShip(); return; }
      game.goToFrost();
    });
    el.querySelector('#frostStay').addEventListener('click', () => { close(game, el); game.enter(); });
    open(game, el);
    game.audio.craft();
  };

  /**
   * Back from Frostmere: NAZA's last mission. A planet that is three in one -
   * a hot side, a cold side and a normal one - and something huge and purple.
   */
  Ending.showLastMission = function (game, startAt) {
    const el = screen('lastScreen',
      '<h1 class="screen__title">The last <em>mission</em></h1><div class="screen__rule"></div>'
      + '<p class="screen__sub" id="lastText"></p>'
      + '<div class="menu__actions"><button class="screen__cta" type="button" id="lastGo">Fly to The Last World</button>'
      + '<button class="screen__cta screen__cta--quiet" type="button" id="lastStay">Not yet</button></div>');
    const step = (n) => {
      const text = el.querySelector('#lastText');
      const go = el.querySelector('#lastGo');
      if (n === 0) {
        text.textContent = 'NAZA has read everything you brought back from Frostmere, and their telescopes have found '
          + 'one more ocean - the strangest yet. One side of the planet burns like Vireth, one side is frozen like '
          + 'Frostmere, and the side in between looks like Staqrust. The fish of all three swim there, mixed together, '
          + 'with others nobody has ever seen. And something enormous and purple drifts between the sides. They are '
          + 'calling it The Last World. They want you to go.';
        go.textContent = 'Build the ship';
      } else {
        text.textContent = 'The ship is built for heat and cold at once. The longest flight yet' + (SL.People && SL.People.joined
          ? ', with the fisherman waving from the pier - he says half a planet on fire is not for him' : '')
          + '. Then the sea comes up beneath you: orange on one side, white on the other, blue in between. '
          + 'You land right where the three meet. If you see the Gigantaur, leave it alone.';
        go.textContent = 'Climb out';
      }
      el.dataset.step = n;
    };
    step(startAt || 0);
    el.querySelector('#lastStay').style.display = startAt ? 'none' : '';
    el.querySelector('#lastGo').addEventListener('click', () => {
      close(game, el);
      if (el.dataset.step === '0' && SL.Earth && SL.Earth.active) { game.enter(); SL.Earth.orderLastShip(); return; }
      game.goToLast();
    });
    el.querySelector('#lastStay').addEventListener('click', () => { close(game, el); game.enter(); });
    open(game, el);
    game.audio.craft();
  };

  SL.Ending = Ending;
})(window.SL);
