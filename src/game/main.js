/**
 * Game controller: reads the controls, runs simulations and animates shots.
 */
import { makeParams } from '../core/physics.js';
import { INTEGRATORS } from '../core/integrators.js';
import { simulateShot, isHit } from '../core/simulate.js';
import { aim } from '../core/solver.js';
import { mulberry32, uniform, gaussian } from '../core/random.js';
import {
  TARGET_MIN_DISTANCE, TARGET_MAX_DISTANCE, WIND_STD, REFERENCE_DT, MAX_SPEED,
} from '../core/constants.js';
import { Renderer, COLORS } from './renderer.js';

const PLAYBACK_SPEED = 1.5; // animation runs 1.5x faster than real time
const CPU_START_SPEED = 30; // [m/s]
const CPU_SPEED_STEP = 2.5; // [m/s]

const $ = (id) => document.getElementById(id);
const ui = {
  angle: $('angle'), speed: $('speed'), method: $('method'), dt: $('dt'), showRef: $('showRef'),
  angleOut: $('angleOut'), speedOut: $('speedOut'),
  fire: $('fire'), cpu: $('cpu'), next: $('next'),
  stageInfo: $('stageInfo'), shotInfo: $('shotInfo'), score: $('score'),
};

const renderer = new Renderer($('field'));
// ?seed=123 in the URL replays the same stages (useful for demos); otherwise random.
const seedParam = Number(new URLSearchParams(window.location.search).get('seed'));
const rng = mulberry32(Number.isFinite(seedParam) && seedParam > 0 ? seedParam : Date.now() & 0xffffffff);
const score = { player: { shots: 0, hits: 0 }, cpu: { shots: 0, hits: 0 } };

let stage = null;
let lastShot = null; // { path, refPath, color, landingX, refLandingX }
let animating = false;

/** New random target distance and Gaussian wind. */
function newStage() {
  stage = {
    targetX: uniform(rng, TARGET_MIN_DISTANCE, TARGET_MAX_DISTANCE),
    wind: gaussian(rng, 0, WIND_STD),
  };
  lastShot = null;
  ui.stageInfo.textContent = `목표 거리 ${stage.targetX.toFixed(1)} m · 바람 ${stage.wind.toFixed(2)} m/s`;
  ui.shotInfo.textContent = '각도와 속도를 정하고 발사하세요. (←→ 각도, ↑↓ 속도)';
  draw();
}

function currentParams() {
  return makeParams({ wind: stage.wind });
}

/** Simulates a shot with the selected method and with the reference solver. */
function runShot(speed, angleDeg, methodKey, dt) {
  const params = currentParams();
  const shot = { speed, angleDeg };
  const sim = simulateShot(shot, params, INTEGRATORS[methodKey].step, dt, { record: true });
  const ref = simulateShot(shot, params, INTEGRATORS.rk4.step, REFERENCE_DT, { record: true });
  return {
    path: sim.points,
    refPath: thin(ref.points, 0.01),
    landingX: sim.landing ? sim.landing.x : null,
    refLandingX: ref.landing ? ref.landing.x : null,
    methodKey,
    dt,
  };
}

/** Keeps one point every `interval` seconds so the reference path draws quickly. */
function thin(points, interval) {
  const out = [];
  let nextT = 0;
  for (const p of points) {
    if (p[0] >= nextT) { out.push(p); nextT += interval; }
  }
  out.push(points[points.length - 1]);
  return out;
}

function draw(untilT = Infinity) {
  if (!stage) return;
  renderer.clear();
  renderer.drawGround();
  renderer.drawTarget(stage.targetX);
  renderer.drawWind(stage.wind);
  renderer.drawCannon(Number(ui.angle.value));
  if (!lastShot) return;
  if (ui.showRef.checked) renderer.drawPath(lastShot.refPath, { color: COLORS.reference, dashed: true, untilT });
  const head = renderer.drawPath(lastShot.path, { color: lastShot.color, untilT });
  renderer.drawBall(head, lastShot.color);
  if (untilT === Infinity) {
    if (lastShot.landingX !== null) renderer.drawLandingMark(lastShot.landingX, lastShot.color);
    if (ui.showRef.checked && lastShot.refLandingX !== null) renderer.drawLandingMark(lastShot.refLandingX, COLORS.reference);
  }
}

function animate(onDone) {
  animating = true;
  setButtons(false);
  const endT = lastShot.path[lastShot.path.length - 1][0];
  const start = performance.now();
  const frame = (now) => {
    const t = ((now - start) / 1000) * PLAYBACK_SPEED;
    if (t < endT) {
      draw(t);
      requestAnimationFrame(frame);
    } else {
      draw();
      animating = false;
      setButtons(true);
      onDone();
    }
  };
  requestAnimationFrame(frame);
}

function setButtons(enabled) {
  for (const b of [ui.fire, ui.cpu, ui.next]) b.disabled = !enabled;
}

const verdict = (hit) => (hit ? '<span class="hit">명중</span>' : '<span class="miss">빗나감</span>');

/** Text shown after a shot: landing point, reference landing and both verdicts. */
function reportShot(who, extra = '') {
  const s = lastShot;
  const hit = isHit(s.landingX, stage.targetX);
  const refHit = isHit(s.refLandingX, stage.targetX);
  const diff = s.landingX - s.refLandingX;
  score[who].shots += 1;
  if (hit) score[who].hits += 1;
  const name = INTEGRATORS[s.methodKey].name;
  const mismatch = hit !== refHit
    ? '<br><b>⚠ 적분법 오차 때문에 기준해와 판정이 다릅니다!</b>' : '';
  ui.shotInfo.innerHTML =
    `${who === 'cpu' ? '컴퓨터' : '플레이어'} · ${name}, dt=${s.dt} s → 착지 ${s.landingX.toFixed(2)} m ${verdict(hit)}<br>` +
    `기준해(RK4, dt=${REFERENCE_DT}) 착지 ${s.refLandingX.toFixed(2)} m ${verdict(refHit)} · ` +
    `오차 ${diff >= 0 ? '+' : ''}${diff.toFixed(3)} m${extra}${mismatch}`;
  ui.score.textContent =
    `점수 — 플레이어 ${score.player.hits}/${score.player.shots} · 컴퓨터 ${score.cpu.hits}/${score.cpu.shots}`;
}

function playerFire() {
  if (animating) return;
  lastShot = runShot(Number(ui.speed.value), Number(ui.angle.value), ui.method.value, Number(ui.dt.value));
  lastShot.color = COLORS.player;
  animate(() => reportShot('player'));
}

/** Computer aims with the selected integrator, raising speed until the target is reachable. */
function cpuFire() {
  if (animating) return;
  const methodKey = ui.method.value;
  const dt = Number(ui.dt.value);
  const params = currentParams();
  let speed = CPU_START_SPEED;
  let result = aim(stage.targetX, speed, params, { step: INTEGRATORS[methodKey].step, dt });
  while (!result.reachable && speed < MAX_SPEED) {
    speed = Math.min(MAX_SPEED, speed + CPU_SPEED_STEP);
    result = aim(stage.targetX, speed, params, { step: INTEGRATORS[methodKey].step, dt });
  }
  if (!result.reachable) {
    ui.shotInfo.textContent = '컴퓨터: 최대 속도로도 닿지 않는 목표입니다. 다음 스테이지로 넘어가세요.';
    return;
  }
  ui.angle.value = result.angle;
  ui.speed.value = speed;
  syncOutputs();
  lastShot = runShot(speed, result.angle, methodKey, dt);
  lastShot.color = COLORS.cpu;
  const extra = `<br>컴퓨터 계산: 각도 ${result.angle.toFixed(2)}°, 속도 ${speed} m/s, ` +
    `반복 ${result.iterations}회(뉴턴 ${result.newtonSteps}회)`;
  animate(() => reportShot('cpu', extra));
}

function syncOutputs() {
  ui.angleOut.textContent = Number(ui.angle.value).toFixed(1);
  ui.speedOut.textContent = Number(ui.speed.value).toFixed(1);
  if (!animating) draw();
}

function nudge(input, delta) {
  input.value = Number(input.value) + delta;
  syncOutputs();
}

ui.angle.addEventListener('input', syncOutputs);
ui.speed.addEventListener('input', syncOutputs);
ui.showRef.addEventListener('change', () => !animating && draw());
ui.fire.addEventListener('click', playerFire);
ui.cpu.addEventListener('click', cpuFire);
ui.next.addEventListener('click', newStage);
window.addEventListener('keydown', (e) => {
  const keys = { ArrowLeft: [ui.angle, 0.5], ArrowRight: [ui.angle, -0.5], ArrowUp: [ui.speed, 0.5], ArrowDown: [ui.speed, -0.5] };
  if (keys[e.key]) { e.preventDefault(); nudge(...keys[e.key]); }
  if (e.code === 'Space') { e.preventDefault(); playerFire(); }
});

newStage();
syncOutputs();
