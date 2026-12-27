# Rato Rath: Keep It Standing

A browser game about **Rato Machhindranath Jatra**, the great Rath (chariot) festival of Patan, Nepal.
Pull the ropes, feel the drums, and don't let the Rath fall.

### ▶ Play it now

- **[rahulmahasetha.github.io/rato-rath-jatra](https://rahulmahasetha.github.io/rato-rath-jatra/)**
- **[rato-rath-jatra.vercel.app](https://rato-rath-jatra.vercel.app/)** (the same game, in case the first link is slow)

It is free and works on a computer or a phone. There is nothing to install and no login.

![The title screen: a tall leafy Rath between two rope teams on a brick street in Patan](docs/screenshots/menu.webp)

## Contents

- [The idea](#the-idea)
- [Screenshots](#screenshots)
- [The festival](#the-festival)
- [How to play](#how-to-play)
- [Features](#features)
- [Technology](#technology)
- [Run it yourself](#run-it-yourself)
- [Project structure](#project-structure)
- [How it works](#how-it-works)
- [Tests](#tests)
- [Credits](#credits)
- [License](#license)

## The idea

Think of a tall tower made of wood and green branches. It stands on big wheels, and its top is always swaying.
People hold long ropes and pull it through the narrow streets of an old city.
Everyone is hoping for the same thing: *please don't let it fall.*

This is real. It happens every year in Patan, Nepal. The tower is called a **Rath**, and if it falls, people see it as a sign of bad luck.

I wanted you to feel that moment, so I made it into a game. **You lead the people who pull the ropes.**

- If the Rath leans to one side, pull it back from the other side.
- To move forward, press Pull Force with the beat of the drum.
- Go too fast and it can fall. Go with care and the whole town dances with you at the end.

There are only three buttons, so you can learn it in a few seconds. Keeping the Rath standing all the way is the hard part!

## Screenshots

**Watch the game:** the moving picture below shows a few moments. Click it to open the [full gameplay video](https://drive.google.com/file/d/1NBKFCCwEXiV97gt3-GCh1mnNyNYakNxN/view?usp=sharing) (6 minutes, with sound).

[![A short preview: the menu, the streets of Patan, a fall, the rain and the celebration](docs/assets/preview.webp)](https://drive.google.com/file/d/1NBKFCCwEXiV97gt3-GCh1mnNyNYakNxN/view?usp=sharing)

| | |
| --- | --- |
| ![Gameplay on the first level, with the balance arc above the spire](docs/screenshots/gameplay.webp) | ![Heavy rain on a street of old carved houses](docs/screenshots/storm.webp) |
| Leaving Pulchowk on a clear morning | Sundhara to Lagankhel: the old houses in the rain |
| ![Tall painted shop houses with striped awnings and marigold garlands](docs/screenshots/bazaar.webp) | ![Plastered houses with balconies and purple trees beside a wide road](docs/screenshots/road.webp) |
| Gabahal to Sundhara: the bazaar | Lagankhel to Jawalakhel: the wide road |
| ![The Rath lying across the street](docs/screenshots/fallen.webp) | ![The jewelled vest held up above a dancing crowd in Jawalakhel](docs/screenshots/bhoto-jatra.webp) |
| Oh no, the Rath has fallen! | The last stop: everyone is dancing in Jawalakhel |
| ![The street at night, lit by oil lamps, with a gilded Rath](docs/screenshots/night.webp) | ![The Styles panel, with four themes and four Rath designs](docs/screenshots/styles.webp) |
| Night of lamps, with the gilded Rath | Choosing a style |

![The game on a phone, with touch buttons](docs/screenshots/phone.webp)

## The festival

The festival is called **Rato Machhindranath Jatra**. The name is easier than it looks:

| Word | What it means |
| --- | --- |
| **Rato** | Red, the colour of the god's face |
| **Machhindranath** | The name of the god. People also call him Bunga Dyah |
| **Rath** | The tall wooden tower on wheels that carries him |
| **Jatra** | A street festival |

**Why do people celebrate it?** Farmers need rain to grow their food. People believe that Rato Machhindranath brings the rain and a good harvest.
So every year, before the rainy season, they put him on a tall Rath and pull him through the city. The festival goes on for a month or more. Families come out of their houses, light small oil lamps called *diyas*, and fold their hands to pray as he passes.

**Where does the Rath go?** It is built in Pulchowk and travels through the old city. You follow the same path in the game:

> Pulchowk → Gabahal → Sundhara → Lagankhel → Jawalakhel

| Part of the journey | What you will see |
| --- | --- |
| Pulchowk to Gabahal | Brick houses, trees and prayer flags |
| Gabahal to Sundhara | A busy market with colourful shops |
| Sundhara to Lagankhel | Old carved houses, stone water taps and heavy rain |
| Lagankhel to Jawalakhel | A wide road, purple trees and a big celebration at the end |

**How does it end?** The last day is called **Bhoto Jatra**. A black vest covered with jewels, the *bhoto*, is held up high so that everyone can see it.

There is a lovely old story behind it. A farmer cured the eyes of a snake king's queen, and the king gave him this vest to say thank you. Then a ghost stole it!
Later, at this very festival, the farmer saw the ghost wearing his vest. Both of them said, "It is mine!" Nobody could prove it, so the vest was left with Rato Machhindranath.
It is still shown every year, and it is still waiting for its real owner.

When you reach Jawalakhel in the game, look for the vest. It is there too.

The face of the god in the game follows the real one: a calm red face, white eyes, a gold crown and many garlands. I tried to show him with respect.

## How to play

Keep the tip of the spire inside the white part of the arc, and reach the next stop.

| Action | Keyboard | Touch |
| --- | --- | --- |
| Pull left | `←` or `A` | Pull left |
| Pull right | `→` or `D` | Pull right |
| Pull Force (move forward) | `Space`, `↑` or `W` | Pull Force |
| Pause | `Esc` or `P` | Pause button |

- **Pull against the lean.** If it leans right, pull left.
- **Pull Force on the drumbeat.** When the ring closes on the button, a Pull Force is stronger and hardly shakes the spire.
- **Rest your teams.** Pulling tires them, and tired teams pull weakly.
- **Read the street.** Slow down for potholes and turns, stand straight for wires, and lean on the rope when the wind blows.
- **Pass shrines upright** to be blessed: extra points and fresh teams.

The **Help** button in the game explains the controls, the points, the rules, and what waits on each stretch of the route.

### Points and penalties

| You gain | Points | You lose | Penalty |
| --- | --- | --- | --- |
| Each metre travelled | +10 | Hitting a pothole too fast | −60 |
| Standing straight | Distance points x2 to x4 | Catching the spire on a wire | −150 |
| A Pull Force on the beat, more for each in a row | +40 to +200 | Leaning into the red | Multiplier back to x1 |
| Saving a near fall | +250 | Pull Force off the beat | Streak back to zero |
| Passing a shrine upright | +400 | Letting the Rath fall | All points from the stretch |
| Slipping under a wire | +120 | | |
| Rolling gently over a pothole | +60 | | |

## Features

- An original balance mechanic built on real pendulum physics
- Rhythm: the crowd pulls to the dhimay drums, and timing matters
- Four stretches of Patan that never repeat: brick lanes around the Pulchowk stupa, a painted bazaar, the old quarter with its carved windows and stone taps, and the wide road of balconies and flowering trees
- Weather that belongs to the route: three dry stretches, and one monsoon between Sundhara and Lagankhel that grows from a light drizzle to a downpour, with puddles, darkness and thunder
- A grand arrival in Jawalakhel: temples, shrines, banners and a whole crowd dancing, clapping, cheering and praying around the Rath
- A living town: priests, musicians, bells, water spouts, prayer flags, lamps, incense and birds
- Devotees who arrive from both sides, stop near the Rath, turn to it and fold their hands, while families pray from their windows
- Wind that builds from a breeze to a gale, lifting scarves, flags, trees and leaves
- Rain that soaks the crowd and turns the street into a mirror: the Rath and the houses shine in the puddles, with rings where drops land
- Thick jute ropes tied with crimson and saffron cloth, simulated so they sag, swing and pull tight
- Clay oil lamps on the Rath, the ledges and the window sills: their flames lean and hurry in the wind, and rain puts out the ones in the open
- **Styles**: four themes, from festival day to a night of lamps, and four Rath designs
- A live distance counter in metres and a full in-game guide
- A crowd that gasps when the Rath tips, and cheers when you save it
- 3D sound for headphones, made entirely in code. Every sound has a cause you can see: bells ring as the Rath reaches them, crowds murmur as they gather, wind is heard only in gusts, the ropes creak louder and higher the harder you pull and fall silent when you let go, and each part of the town has its own voices
- Keyboard and touch controls, portrait and landscape
- Clear reasons for every fall, so each try teaches something
- Respects the "reduce motion" setting, works by keyboard alone, and remembers your best score

## Technology

| Tool | Used for |
| --- | --- |
| [Phaser 3](https://phaser.io) | Open-source HTML5 game engine: drawing, animation and particles |
| [TypeScript](https://www.typescriptlang.org) | All game code, in strict mode |
| [Vite](https://vite.dev) | Development server and production build |
| [Vitest](https://vitest.dev) | Automated tests |
| [sharp](https://sharp.pixelplumbing.com) | Packs the drawn art into sprite sheets |
| Web Audio API | Sound synthesis and 3D placement |
| GitHub Actions and Pages | Tests, builds and hosts every version |
| Vercel | Hosts a second copy of the game |

There is no server and no database, so nothing can go down but the page itself.

## Run it yourself

You need [Node.js](https://nodejs.org) 20 or newer.

```bash
git clone https://github.com/rahulmahasetha/rato-rath-jatra.git
cd rato-rath-jatra
npm install
npm run dev
```

Then open the address it prints.

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the game with live reload |
| `npm test` | Runs the tests |
| `npm run build` | Checks types and builds the site into `dist/` |
| `npm run preview` | Serves the built site |
| `npm run build:single` | Builds the whole game as one HTML file in `dist-single/` |
| `npm run art` | Redraws the sprite sheets after a change in `tools/art/` |

Every push to `main` is tested and published by [the workflow](.github/workflows/deploy.yml).

## Project structure

```
├── index.html             Page and all on-screen text
├── src/
│   ├── main.ts            Starts everything
│   ├── app/               Moves between screens; connects rules, picture and sound
│   ├── core/              The rules: physics, teams, hazards, score. No drawing, no browser
│   ├── world/             Draws the town, the Rath and the people
│   ├── audio/             3D sound engine and the synthesiser behind every sound
│   ├── input/             Keyboard and touch
│   ├── ui/                Menus, score display, styles and saved settings
│   └── assets/            Sprite sheets made by `npm run art`
├── tests/                 Tests for the rules, and full automatic playthroughs
├── tools/                 The art, drawn in code, and the tool that packs it
└── docs/                  Architecture notes, screenshots and the gameplay video
```

## How it works

The rules know nothing about the screen. Each frame flows one way:

```mermaid
flowchart LR
  Input[Keyboard and touch] --> Session
  Levels[Level data] --> Session
  Session[Session: the rules] -->|state| World[Town and Rath]
  Session -->|events| Sound[Sound]
  Session -->|events| World
  Session -->|state and events| Ui[Score and messages]
```

- **The spire is an upside-down pendulum.** The further it leans, the harder it falls, and speed makes it worse.
- **Physics runs 120 times a second**, whatever the screen's frame rate, so the game is equally fair on every device.
- **One file decides the feel:** every number is in [`tuning.ts`](src/core/tuning.ts), and every level is plain data in [`levels.ts`](src/core/levels.ts).

[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) explains the design, the performance work and how to add a level.

## Tests

The tests cover each rule, the ropes, the lamps, the rain and the sound, and an automatic player with human-like reactions also plays all four levels from start to finish. If a change ever makes a level impossible to win, or impossible to lose, the build fails and nothing is published.

## Credits

**Made by** Rahul Mahaseth for the Festival-Based Game Development Challenge (Round 2) by the Unstop Igniters Club, SRM University-AP, December 2026.

**AI tools.** The partial code, art and sound were developed with the help of Claude by Anthropic, which the challenge rules allow.

**Art and sound** are original and generated by code in this repository. No images, recordings or templates were taken from elsewhere. The chanting is wordless and is not a real mantra.

**Open-source work used**

- [Phaser](https://github.com/phaserjs/phaser), MIT License
- [Yatra One](https://fonts.google.com/specimen/Yatra+One) and [Mukta](https://fonts.google.com/specimen/Mukta) fonts, SIL Open Font License, packaged by [Fontsource](https://fontsource.org)
- Vite, Vitest, TypeScript and sharp, used for development only

**About the festival**

- [Rato Machindranath Jatra](https://en.wikipedia.org/wiki/Rato_Machindranath_Jatra), Wikipedia: the route and other names
- [Devotees pull chariot of Rato Machhindranath to Jawalakhel](https://thehimalayantimes.com/ampArticle/166984), The Himalayan Times: the procession and its places
- [Seasonal Travels of the Valley God](https://rubinmuseum.org/projecthimalayanart/essays/bunga-dya-bunga-lokeshvara-karunamaya-rato-macchendranath/), Rubin Museum, and [The Himalayan Times](https://thehimalayantimes.com/ampArticle/198027): the image of the deity
- [Rato Machhindranath mounted on chariot](https://risingnepaldaily.com/news/25745), The Rising Nepal: the sacred tree in Lagankhel
- [The story behind the ornamented vest](https://english.onlinekhabar.com/bhoto-dekhaune-jatra-learn-the-story-behind-ornamented-vest.html), OnlineKhabar: the farmer, the snake king and the ghost
- [Report on the Bhoto Jatra](https://en.setopati.com/social/166290), Setopati: the display of the jewelled vest

## License

[MIT](LICENSE)
