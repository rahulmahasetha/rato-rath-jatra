# Architecture

## Goals

1. The rules can be read, tested and changed without touching the graphics.
2. The game runs smoothly on an ordinary phone.
3. Adding a level or adjusting the difficulty needs no new code.

## The parts

| Folder | Job | May use |
| --- | --- | --- |
| `core/` | The rules | Nothing else |
| `world/` | Draws a session with Phaser | `core`, `audio` |
| `audio/` | Makes and places sounds | `core/math` |
| `input/` | Turns keys and touches into three signals | `core` types |
| `ui/` | The page in front of the canvas | `core` types |
| `app/` | Connects all of the above | Everything |

`core/` never imports from another folder. That is what makes the automatic playthroughs possible: they run whole levels in milliseconds, with no browser.

## One frame

1. `Controls` reports what is held, and whether a heave was pressed.
2. `Session.advance` runs as many fixed physics steps as the elapsed time needs:
   - `BeatClock` keeps the drums' time
   - `RopeTeam` turns pulling into force, and tires
   - `Hazards` adds wind, turns, potholes and wires
   - `Chariot` moves the spire as an unstable pendulum
   - `Scoring` watches how well it goes
3. `Game` takes the events the session queued, such as `heave`, `near-fall` and `fallen`, and passes them to the sound, the town and the messages.
4. `TownScene.draw` reads the session's state and draws it.

Events flow one way. The view never changes the rules.

## The crowd

`Devotees` gives each person a small routine: enter from an edge, walk towards the chariot, stop at a distance of their own, turn to it, look up, then pray. People behind a moving chariot jog to catch up, and give up politely if they cannot. When it has passed out of sight, the same person enters again.

`townPlan.ts` places everyone else: onlookers along the street, who fold their hands as the chariot nears, and families at the windows. The window positions come from `facts.json`, which the art tool writes, so people always fit the drawings.

## Places

`places.ts` says what each stretch looks like: its set of buildings, its landmarks, its skyline, its shrine and the colour of its paving. `townPlan.ts` lays the street out from that. The street behind the start is planned from the last stretch and the street past the goal from the next one, so the chariot rolls out of one neighbourhood and into another. A test checks that no two stretches share a building or a shrine. The last stop has a street of its own, `festivalGround` in `townPlan.ts`.

## Weather

Each level names the weather at its start and at its end, and `Atmosphere` mixes the two by the distance travelled. Only the stretch from Sundhara to Lagankhel has any rain or wetness; a test checks that every other stretch is completely dry. There, rain, puddles, light, thunder and sound all grow together. `Sky` draws the rain as four sheets, from small scattered drops to long heavy ones, each fading in as the last one fills up.

`Atmosphere` holds one wind, one wetness and one sky for the whole town, and all of them change gradually.

- **Wind** starts in the rules (`Hazards.wind`), so what the player sees building up is what will push the spire. Flags, trees, scarves, hems, smoke, leaves, rain and sound all read the same number.
- **Loose clothes** are one pool of cloth sprites that turn from hanging to streaming (`WindCloth`).
- **Wet streets** use a small second picture (`Mirror`) of the sky, the houses, the chariot and the lamplight, and one shader pass (`WetStreet`) that shows it upside down in every pixel that has the colour of bare street. People are left out of the mirror: with a whole crowd in it, the street fills with dark broken shapes. Puddles spread as the wetness grows.
- **Shade** is soft and has no direction, as on an overcast day: a stretched strip at the foot of each building, and three ovals under the chariot. People cast none.

## The balance

```
lean acceleration = instability × sin(lean) × (1 + speed effect)
                  + right team − left team
                  + wind + turn
                  − damping × lean speed
```

Potholes, wires and heaves change the lean speed directly, as sudden knocks. All constants are in `core/tuning.ts`.

## Ropes, lamps and styles

- **Ropes** (`HangingRope`) are chains of 18 weighted points held at the spire and at the first pair of hands. A loose rope is simply a little longer than the gap it spans; pulling shortens it, so the sag, the swing and the snap come from the physics and are not animated. `GuideRope` bends one long drawing of jute along the points. Each rope is tied to its own side of the spire.
- **Lamps**: `flame.ts` decides how a flame burns from the wind, the wetness and how sheltered it is. It is a plain function, so it is tested without a browser. `Diyas` draws the result.
- **Themes** (`themes.ts`) recolour the weather's palette and tint the sprites, so every theme still has wind, rain and dusk. **Chariot designs** are drawn by `tools/art/chariot.mjs`; adding one there and in `themes.ts` is enough for it to appear in Styles.

## Performance

| Choice | Why |
| --- | --- |
| People and buildings are drawn in code, then packed into three sprite sheets by `npm run art` | The graphics card draws the whole street from three pictures, so it rarely has to switch |
| `Town` keeps only what is on screen and reuses its sprites | A level has many hundreds of people, houses and lamps, but only those in view exist |
| The spire is 12 overlapping slices on a curve | It bends smoothly without any mesh calculations |
| Hills, clouds, paving and rain are repeating pictures that slide | The whole background costs a handful of draws |
| Sounds are made in a web worker | The game never stutters while the bells are cast |
| The title appears before the engine loads | The largest file does not hold up the first view |
| `Ui` remembers what it last wrote | The page is touched only when something changes |
| `Quality` watches the frame rate | Slow devices get fewer pixels, fewer walkers and no reflections, automatically |

Measured in the game's own code, updating and preparing one frame took a median of 0.9 milliseconds on a two-core test machine, out of the 16 available. This leaves out the graphics card's own work.

## Art

`tools/art/` draws everything as SVG: `human.mjs` poses people by placing their hands and feet and working out the joints between; `people.mjs` defines who lives in the town and how they move; `town.mjs`, `chariot.mjs`, `deity.mjs`, `rope.mjs` and `props.mjs` draw the rest. `build-art.mjs` turns the drawings into sprite sheets, which are committed, so a normal build does not need this step.

## Sound

`audio/synth/` makes every sound from mathematics: bells from the uneven overtones of cast metal, voices from throat pulses shaped by the resonances of each vowel. `SoundEngine` places each one around the listener with the browser's 3D audio. Best with headphones.

Nothing plays by itself. Every sound needs a cause the player can see:

| Sound | Cause |
| --- | --- |
| Ropes | Only while the player pulls. Soft fibres first, then creaks, then a groan (`RopeTension`) |
| Pulling call | Pull Force |
| Clapping, cheers and dance drums | The feast at the end of the journey |
| Drums | The beat the player pulls to. Softer while the chariot stands still |
| Temple bell, conch | The moving chariot comes near the bell or the conch player. They wait for each other |
| Chanting | A priest chanting close to the chariot. The crowd lowers its voice |
| Crowd murmur | A group gathers. It talks for about five seconds, then watches quietly (`Gathering`) |
| Wind, roof bells | A gust. Breezes are silent |
| Rain, thunder | The amount of rain, and lightning in heavy rain |
| Birds | A flock on the screen, before the rain drives it away |
| Traders and brass workers, water spouts, tea glasses | Only in the bazaar, the old quarter and on the Jawalakhel road |

The ropes are built from a model of twisted strands that stick and slip (`synth/rope.ts`). Three layers fade into each other as the strain rises, the pitch rises with them, and all of them stop within a twentieth of a second when the rope is let go.

`soundscape.ts` turns the moment into the loudness of each lasting sound. It is a plain function, so the tests can prove that an empty street is silent. `Ambience` finds the causes in the town, and `SoundEngine` really stops a lasting sound when it is no longer heard.

## Adding a level

Add an entry to `LEVELS` in `core/levels.ts`:

```ts
{
  id: 'my-stretch',
  from: 'Here',
  to: 'There',
  length: 150,            // metres
  weather: ['clear', 'cloudy'], // at each end: clear, cloudy, drizzle, downpour or golden
  breeze: 0.2,            // wind between gusts, 0 to 1
  instability: 1.1,       // 0.8 is gentle, 1.3 is hard
  hazards: [{ kind: 'pothole', at: 40 }],
  gusts: [{ at: 20, duration: 2, direction: 1, force: 12 }],
}
```

The route line and the tests pick it up by themselves. To give it a street of its own, add an entry with the same `id` in `world/places.ts`; without one it looks like Pulchowk. Run `npm test` to check that it can be won.
