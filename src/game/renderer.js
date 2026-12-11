/**
 * Canvas drawing for the game. Converts world coordinates [m] to pixels.
 */
import { TARGET_RADIUS } from '../core/constants.js';

const VIEW = { xMin: -5, xMax: 100, yMin: 0, yMax: 50 };
const GROUND_PX = 40; // pixels reserved below y = 0 for the ground and labels
const COLORS = {
  ground: '#6aa84f',
  target: '#d93025',
  cannon: '#333a48',
  reference: 'rgba(60, 60, 60, 0.55)',
  player: '#2463eb',
  cpu: '#6b4fd8',
  wind: '#0b7285',
  text: '#1d2433',
};

export class Renderer {
  /** @param {HTMLCanvasElement} canvas */
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.scale = (canvas.width) / (VIEW.xMax - VIEW.xMin);
  }

  /** World x [m] -> pixel x. */
  px(x) { return (x - VIEW.xMin) * this.scale; }

  /** World y [m] -> pixel y. */
  py(y) { return this.canvas.height - GROUND_PX - y * this.scale; }

  clear() {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
  }

  drawGround() {
    const { ctx, canvas } = this;
    const y0 = this.py(0);
    ctx.fillStyle = COLORS.ground;
    ctx.fillRect(0, y0, canvas.width, GROUND_PX);
    ctx.fillStyle = '#fff';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'center';
    for (let x = 0; x <= VIEW.xMax; x += 10) {
      ctx.fillRect(this.px(x) - 0.5, y0, 1, 6);
      ctx.fillText(`${x} m`, this.px(x), y0 + 20);
    }
  }

  drawTarget(targetX) {
    const { ctx } = this;
    const left = this.px(targetX - TARGET_RADIUS);
    const width = this.px(targetX + TARGET_RADIUS) - left;
    const y0 = this.py(0);
    ctx.fillStyle = COLORS.target;
    ctx.fillRect(left, y0 - 6, width, 6);
    // flag
    ctx.fillRect(this.px(targetX) - 1, y0 - 40, 2, 34);
    ctx.beginPath();
    ctx.moveTo(this.px(targetX) + 1, y0 - 40);
    ctx.lineTo(this.px(targetX) + 22, y0 - 33);
    ctx.lineTo(this.px(targetX) + 1, y0 - 26);
    ctx.fill();
  }

  drawCannon(angleDeg) {
    const { ctx } = this;
    const th = (angleDeg * Math.PI) / 180;
    const x0 = this.px(0);
    const y0 = this.py(0);
    ctx.strokeStyle = COLORS.cannon;
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x0 + 34 * Math.cos(th), y0 - 34 * Math.sin(th));
    ctx.stroke();
    ctx.fillStyle = COLORS.cannon;
    ctx.beginPath();
    ctx.arc(x0, y0, 10, Math.PI, 0);
    ctx.fill();
  }

  /** Wind arrow in the top-left corner; length grows with wind speed. */
  drawWind(wind) {
    const { ctx } = this;
    const cx = 110;
    const cy = 30;
    const len = Math.min(80, Math.abs(wind) * 10);
    const dir = Math.sign(wind) || 1;
    ctx.strokeStyle = COLORS.wind;
    ctx.fillStyle = COLORS.wind;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - (dir * len) / 2, cy);
    ctx.lineTo(cx + (dir * len) / 2, cy);
    ctx.stroke();
    if (len > 0) {
      const tip = cx + (dir * len) / 2;
      ctx.beginPath();
      ctx.moveTo(tip, cy);
      ctx.lineTo(tip - dir * 10, cy - 6);
      ctx.lineTo(tip - dir * 10, cy + 6);
      ctx.fill();
    }
    ctx.font = '14px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`바람 ${wind >= 0 ? '→' : '←'} ${Math.abs(wind).toFixed(1)} m/s`, 12, 58);
  }

  /**
   * Draws a polyline through recorded [t, x, y] points, up to time `untilT`.
   * @param {number[][]} points
   * @param {{color:string, dashed?:boolean, untilT?:number, width?:number}} style
   */
  drawPath(points, { color, dashed = false, untilT = Infinity, width = 2.5 }) {
    const { ctx } = this;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.setLineDash(dashed ? [6, 5] : []);
    ctx.beginPath();
    let last = null;
    for (const [t, x, y] of points) {
      if (t > untilT) break;
      if (!last) ctx.moveTo(this.px(x), this.py(y));
      else ctx.lineTo(this.px(x), this.py(y));
      last = [x, y];
    }
    ctx.stroke();
    ctx.restore();
    return last;
  }

  /** Ball at the current head of the path. */
  drawBall(pos, color) {
    if (!pos) return;
    const { ctx } = this;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(this.px(pos[0]), this.py(pos[1]), 6, 0, 2 * Math.PI);
    ctx.fill();
  }

  /** Small marker on the ground where a shot landed. */
  drawLandingMark(x, color) {
    const { ctx } = this;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(this.px(x), this.py(0));
    ctx.lineTo(this.px(x) - 6, this.py(0) - 10);
    ctx.lineTo(this.px(x) + 6, this.py(0) - 10);
    ctx.fill();
  }
}

export { COLORS };
