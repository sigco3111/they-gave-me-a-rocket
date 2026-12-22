# They Gave Me a Rocket

A first-person destruction game in a rainy neon city. It runs in the browser.

**Made during OpenAI's 72-hour GPT-6.3 Astra challenge, on a regular ChatGPT subscription.** It took about 50 hours from the first idea to the submission, including the time I waited for my usage limit to reset.

**[Play it on itch.io](https://stickmanstartup.itch.io/they-gave-me-a-rocket)** · [Watch the 30-second trailer](https://www.youtube.com/watch?v=T4fu7Lsm0eE) · [See it in the gallery](https://gpt-6-3-astra-worlds.openai.chatgpt.site/projects/world-d4585be8136533e894153585c5126cc1951884f2)

<img src="images/gallery-first.png" width="100%" alt="The gallery sorted by most liked: They Gave Me a Rocket is first with 44 likes">

<img src="images/gameplay.gif" width="100%" alt="Gameplay: a rocket hits police cars, the helicopter comes down, and a whole tower collapses">

You have one rocket launcher. Hit a car and the police come. They go from one star to five: patrol cars, roadblocks, a helicopter you can shoot down, and an armoured vehicle. Buildings break, and one tower comes down completely. There is no blood and nobody dies.

It is the most liked of the 980 worlds in the GPT-6.3 Astra Worlds gallery, with 44 likes (checked on 22 December 2026, after voting closed). The picture shows 852 because more worlds were added after that.

## How to play

You need a computer with a mouse and keyboard. The first load takes about a minute (84 MB).

| Key | What it does |
|---|---|
| Mouse, left click | Aim, fire |
| W A S D, Shift | Move, run |
| Space | Jump |
| R | Start again |
| Esc | Free the mouse |

## How it was made

The challenge ran for 72 hours, from Friday to Monday. The game went through 16 versions. I didn't work the whole time: when I reached my usage limit, I had to stop and wait.

I came up with the idea, directed it, chose the 3D models and checked every version. **I didn't write the code. Codex with GPT-6.3 Astra wrote it.** Claude helped me write the instructions and check each version, and it edited the trailer.

![A police car at night, seen over the launcher](images/2-frenzy.jpg)

**The idea behind it:** you should understand it in one second. My first two ideas were a lighthouse and a farm. The farm worked, but it didn't stand out, so I dropped it.

**Replays:** the game saves what the player presses, not a video. The physics gives the same result every time, so the same presses play back the same scene. That is how the shots in the trailer were made. Press K to save a run, L to open one and P to play it again.

Built with Three.js, Rapier (physics at 60 steps a second) and Vite. The game is about 4,600 lines of JavaScript.

## Run it on your computer

```
npm install
npm run dev
```

## Credits

The ten 3D models come from Sketchfab under CC BY 4.0. Their authors are Ddiaz Design, DJMaesen, Roam_Man, Renderpeople, Alihan, Ded Makar, Jungle Jim, olofunot, Jainesh Pathak and m7md_3bdh. [CREDITS.md](CREDITS.md) has every link and what was changed.

Textures and sky are from Poly Haven (CC0). The sound and music in the trailer were made with ElevenLabs. The game itself has no sound.

This is an independent project. OpenAI does not endorse it.
