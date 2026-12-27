import '@fontsource/yatra-one/latin-400.css';
import '@fontsource/mukta/latin-500.css';
import '@fontsource/mukta/latin-700.css';
import './ui/styles.css';
import type { Game } from './app/Game';
import { SoundEngine } from './audio/SoundEngine';
import { loadSaved } from './ui/storage';
import { Ui } from './ui/Ui';

let game: Game | null = null;

const sound = new SoundEngine(loadSaved().muted);
const ui = new Ui((action) => game?.act(action));
ui.setSound(!sound.isMuted);

// Browsers allow sound only after the player has touched the page.
for (const type of ['pointerdown', 'keydown'] as const) window.addEventListener(type, () => sound.unlock(), { capture: true });

// The title shows at once; the engine, the largest part, arrives after it.
try {
  const { Game: GameClass } = await import('./app/Game');
  game = new GameClass(ui, sound, document.querySelector<HTMLCanvasElement>('#stage')!);
} catch (error) {
  console.error(error);
  document.querySelector('.loading')!.textContent = 'The town could not be loaded. Check your connection and reload the page.';
}

// Lets automated playtests reach the game. Removed from the published build.
if (import.meta.env.DEV) Object.assign(window, { game });
