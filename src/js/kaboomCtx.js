import kaboom from 'kaboom';

const canvas = document.getElementById('game');

/*
 * WebGL can disappear under the game: browsers drop the context after sleep, when a phone puts the
 * tab in the background, on a GPU/driver reset or when too many tabs use WebGL. Kaboom can't rebuild
 * its textures and shaders afterwards, so the canvas would stay transparent: a white page. Instead
 * we reload the game (once the tab is visible), and show a message if it keeps happening.
 */
const RELOADS_KEY = 'game:gl-reloads';

function showGraphicsError(message) {
   canvas.style.visibility = 'hidden';
   const box = document.getElementById('gl-error');
   if (!box) return;
   box.querySelector('[data-message]').textContent = message;
   box.classList.remove('hidden');
   box.querySelector('button').onclick = () => {
      sessionStorage.removeItem(RELOADS_KEY);
      location.reload();
   };
}

function reloadGame() {
   const now = Date.now();
   const recent = JSON.parse(sessionStorage.getItem(RELOADS_KEY) || '[]').filter((t) => now - t < 60_000);
   // Don't loop: after two automatic reloads in a minute, let the visitor decide.
   if (recent.length >= 2) {
      showGraphicsError('Your browser keeps resetting the game’s graphics.');
      return;
   }
   sessionStorage.setItem(RELOADS_KEY, JSON.stringify([...recent, now]));
   location.reload();
}

canvas.addEventListener('webglcontextlost', (event) => {
   event.preventDefault();
   // A canvas with a lost context paints as a white rectangle over the page: hide it.
   canvas.style.visibility = 'hidden';
   if (document.visibilityState === 'visible') {
      reloadGame();
      return;
   }
   // Lost in the background (sleep, tab switch): reload as soon as the visitor comes back.
   document.addEventListener('visibilitychange', function onVisible() {
      if (document.visibilityState !== 'visible') return;
      document.removeEventListener('visibilitychange', onVisible);
      reloadGame();
   });
});

let ctx;
try {
   ctx = kaboom({
      global: false,
      touchToMouse: true,
      canvas,
   });
} catch (error) {
   // No WebGL at all (disabled, blocklisted GPU, too many contexts): say so instead of a blank page.
   showGraphicsError('Your browser couldn’t start the game’s graphics (WebGL).');
   throw error;
}

export const k = ctx;
