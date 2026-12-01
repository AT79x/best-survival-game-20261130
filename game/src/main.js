// PULAU TERPENCIL — boot and the one loop. Fixed 1/60 s steps, screens:
// title, play, paused, win, game over. ?shot=day|night|build|escape
// (with &seed=N) stages that scene instead of running the loop, paints it
// twice and sets window.__shotReady for a screenshot.
import { STEP } from './config.js';
import { createRandom } from './rng.js';
import { createWorld, EVENT_CRAFT, EVENT_GATHER, EVENT_HURT, EVENT_NIGHT, EVENT_OVER, EVENT_WIN } from './world.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function announce(message) {
  status.textContent = message;
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, performance.now() / 1000, world);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let accumulator = 0;
  let last = performance.now();

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Bermain. Bertahan 5 hari — lalu bangun rakit di pantai.');
  }

  function endGame(won) {
    screen = won ? SCREEN_WIN : SCREEN_OVER;
    announce(won ? 'Selamat! Kamu lolos dari pulau.' : `Game over. Bertahan sampai hari ${world.state.day}.`);
  }

  function handleActions(keys) {
    if (keys.has('Enter') || keys.has(' ')) {
      if (screen === SCREEN_TITLE || screen === SCREEN_WIN || screen === SCREEN_OVER) {
        audio.unlock();
        startGame();
        return;
      }
    }
    if (keys.has('p') || keys.has('P')) {
      if (screen === SCREEN_PLAY) { screen = SCREEN_PAUSED; announce('Jeda.'); }
      else if (screen === SCREEN_PAUSED) { screen = SCREEN_PLAY; announce('Bermain.'); }
    }
    if (keys.has('m') || keys.has('M')) {
      const muted = audio.toggleMute();
      announce(muted ? 'Suara mati.' : 'Suara hidup.');
    }
  }

  function step(keys) {
    const events = world.step(STEP, input, keys);
    if (events & EVENT_GATHER) audio.pickup();
    if (events & EVENT_CRAFT) audio.craft();
    if (events & EVENT_HURT) audio.hurt();
    if (events & EVENT_NIGHT) audio.night();
    if (events & EVENT_WIN) { audio.win(); endGame(true); }
    else if (events & EVENT_OVER) { audio.lose(); endGame(false); }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    // Pressed keys are read once per frame and handed to the first step;
    // later catch-up steps in the same frame get an empty set.
    const frameKeys = input.takePressed();
    handleActions(frameKeys);
    if (screen === SCREEN_PLAY) {
      let first = true;
      while (accumulator >= STEP && screen === SCREEN_PLAY) {
        step(first ? frameKeys : new Set());
        first = false;
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, now / 1000, world);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Jeda.');
    }
  });

  // Test/debug hook: the play-test harness reads state and stages time.
  window.__island = {
    world,
    state: world.state,
    get screen() { return screen; },
    start: startGame,
    debug: world.debug,
  };

  announce('Pulau Terpencil. Tekan Enter untuk mulai.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
