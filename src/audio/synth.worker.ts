import { makeLibrary } from './synth/library';

// Making the sounds takes about a second, so it happens away from the game's own thread.
const library = makeLibrary();
self.postMessage(library, { transfer: Object.values(library).map((sound) => sound.samples.buffer) });
