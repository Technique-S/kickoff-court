// Painting: the pitch and its markings, the two goals and their nets, the players, the ball, the
// scoreboard and clock, and the four screens (title, play, paused, full time) with the goal flash.
import { W, H, L, R, T, B, GOAL, TEAMS, MATCH_SECONDS, GOAL_PAUSE_SECONDS, CX, CY } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'fulltime';

const LINE = 'rgba(255,255,255,0.82)';
const LINE_FAINT = 'rgba(255,255,255,0.35)';

function rr(ctx, x, y, w, h, r) {
  if (ctx.roundRect) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    return;
  }
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let ballAngle = 0;

  function drawPitch() {
    // The surround around the pitch, then the pitch itself with mowing stripes.
    ctx.fillStyle = '#0b0e14';
    ctx.fillRect(0, 0, W, H);

    const stripes = 10;
    const sw = (R - L) / stripes;
    for (let i = 0; i < stripes; i += 1) {
      ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.05)';
      ctx.fillRect(L + i * sw, T, sw, B - T);
    }
    const g = ctx.createLinearGradient(0, T, 0, B);
    g.addColorStop(0, '#1f8a4e');
    g.addColorStop(1, '#1a7a45');
    ctx.fillStyle = g;
    ctx.fillRect(L, T, R - L, B - T);

    // A soft vignette so the middle reads as the playing area.
    const vig = ctx.createRadialGradient(CX, CY, (B - T) * 0.25, CX, CY, (R - L) * 0.8);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(0,0,0,0.3)');
    ctx.fillStyle = vig;
    ctx.fillRect(L, T, R - L, B - T);

    // Markings.
    ctx.strokeStyle = LINE;
    ctx.lineWidth = 3;
    ctx.strokeRect(L + 1.5, T + 1.5, R - L - 3, B - T - 3);
    ctx.beginPath();
    ctx.moveTo(CX, T);
    ctx.lineTo(CX, B);
    ctx.moveTo(CX - 70, CY);
    ctx.arc(CX, CY, 70, 0, Math.PI * 2);
    ctx.moveTo(CX + 4, CY);
    ctx.lineTo(CX + 40, CY);
    ctx.stroke();

    // Penalty areas and spots.
    const boxW = 190;
    const boxH = 300;
    for (const side of [L, R]) {
      const x = side === L ? L : R - boxW;
      ctx.strokeRect(x + 1.5, CY - boxH / 2, boxW, boxH);
      ctx.beginPath();
      ctx.arc(side === L ? L + boxW : R - boxW, CY, 40, side === L ? -Math.PI / 2 : Math.PI / 2, side === L ? Math.PI / 2 : Math.PI * 1.5);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(side === L ? L + boxW : R - boxW, CY, 4, 0, Math.PI * 2);
      ctx.fillStyle = LINE;
      ctx.fill();
    }

    // Goals and nets, inside the pitch.
    for (const side of [L, R]) {
      const left = side === L;
      const gx = left ? L : R - GOAL.depth;
      ctx.fillStyle = 'rgba(255,255,255,0.10)';
      ctx.fillRect(gx, GOAL.cy - GOAL.halfHeight, GOAL.depth, GOAL.halfHeight * 2);
      ctx.strokeStyle = 'rgba(255,255,255,0.9)';
      ctx.lineWidth = 4;
      ctx.strokeRect(gx, GOAL.cy - GOAL.halfHeight, GOAL.depth, GOAL.halfHeight * 2);
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 1;
      for (let i = 1; i < 6; i += 1) {
        const x = gx + (GOAL.depth * i) / 6;
        ctx.beginPath(); ctx.moveTo(x, GOAL.cy - GOAL.halfHeight); ctx.lineTo(x, GOAL.cy + GOAL.halfHeight); ctx.stroke();
      }
      for (let i = 1; i < 8; i += 1) {
        const y = GOAL.cy - GOAL.halfHeight + (GOAL.halfHeight * 2 * i) / 8;
        ctx.beginPath(); ctx.moveTo(gx, y); ctx.lineTo(gx + GOAL.depth, y); ctx.stroke();
      }
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(gx, GOAL.cy - GOAL.halfHeight);
      ctx.lineTo(gx, GOAL.cy + GOAL.halfHeight);
      ctx.stroke();
    }
  }

  function drawPlayer(p) {
    const kit = p.kit;
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + p.r * 0.9, p.r * 1.05, p.r * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fillStyle = kit.shirt;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.stroke();

    ctx.fillStyle = kit.shorts;
    ctx.beginPath();
    ctx.arc(p.x, p.y + p.r * 0.55, p.r * 0.72, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = kit.socks;
    ctx.beginPath();
    ctx.arc(p.x - p.r * 0.45, p.y + p.r * 0.95, p.r * 0.3, 0, Math.PI * 2);
    ctx.arc(p.x + p.r * 0.45, p.y + p.r * 0.95, p.r * 0.3, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.font = `bold ${Math.round(p.r * 0.95)}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(p.num), p.x, p.y + 1);

    if (p.dirX || p.dirY) {
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x + p.dirX * p.r * 0.9, p.y + p.dirY * p.r * 0.9);
      ctx.stroke();
    }
  }

  function drawBall(b) {
    ballAngle += 0.18;
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(b.x, b.y + b.r * 0.8, b.r * 1.1, b.r * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fillStyle = '#f7f7f2';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = 'rgba(20,20,20,0.8)';
    ctx.stroke();
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(ballAngle);
    ctx.fillStyle = '#1b1b1b';
    ctx.beginPath();
    ctx.arc(b.r * 0.45, 0, b.r * 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(-b.r * 0.4, 0, b.r * 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawScoreboard(state) {
    const panelW = 450;
    const panelH = 104;
    const x = (W - panelW) / 2;
    const y = 16;
    ctx.fillStyle = 'rgba(8,12,20,0.78)';
    rr(ctx, x, y, panelW, panelH, 14);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const home = TEAMS.home;
    const away = TEAMS.away;
    ctx.fillStyle = home.shirt;
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText(home.name, x + 104, y + 26);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 34px system-ui, sans-serif';
    ctx.fillText(`${state.score.home} - ${state.score.away}`, x + panelW / 2, y + 52);
    ctx.fillStyle = away.shirt;
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText(away.name, x + panelW - 104, y + 26);

    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.font = 'bold 30px system-ui, sans-serif';
    const mm = String(Math.floor(state.clock / 60)).padStart(2, '0');
    const ss = String(Math.floor(state.clock % 60)).padStart(2, '0');
    ctx.fillText(`${mm}:${ss}`, x + panelW / 2, y + 80);
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.fillText(state.phase === 'fulltime' ? 'FULL TIME' : 'MATCH TIME', x + panelW / 2, y + 96);
  }

  function drawOverlays(state, screen) {
    if (state.phase === 'goal') {
      const t = 1 - state.phaseTimer / GOAL_PAUSE_SECONDS;
      const last = state.events[state.events.length - 1];
      const name = last && last.team === 'home' ? TEAMS.home.name : TEAMS.away.name;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = `rgba(0,0,0,${0.35 * (1 - t * 0.5)})`;
      ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = Math.min(1, t * 2);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 84px system-ui, sans-serif';
      ctx.fillText('GOAL', W / 2, H / 2 - 40);
      ctx.font = 'bold 34px system-ui, sans-serif';
      ctx.fillStyle = last && last.team === 'home' ? '#ff9a6b' : '#7fb2ff';
      ctx.fillText(name, W / 2, H / 2 + 34);
      ctx.globalAlpha = 1;
      ctx.strokeStyle = 'rgba(255,255,255,0.8)';
      ctx.lineWidth = 4;
      for (let i = 0; i < 3; i += 1) {
        const r = (t * 260 + i * 40) % 300;
        ctx.globalAlpha = 0.6 * (1 - t);
        ctx.beginPath();
        ctx.arc(W / 2, H / 2, r, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    if (state.phase === 'fulltime') {
      ctx.fillStyle = 'rgba(6,10,18,0.82)';
      ctx.fillRect(0, 0, W, H);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 64px system-ui, sans-serif';
      ctx.fillText('FULL TIME', W / 2, H / 2 - 120);
      ctx.font = 'bold 96px system-ui, sans-serif';
      ctx.fillStyle = state.score.home > state.score.away ? '#ff9a6b' : state.score.away > state.score.home ? '#7fb2ff' : '#ffffff';
      ctx.fillText(`${state.score.home} - ${state.score.away}`, W / 2, H / 2 - 20);
      const winner = state.score.home > state.score.away ? 'SCORCH' : state.score.away > state.score.home ? 'TIDELINE' : 'DRAW';
      ctx.font = 'bold 44px system-ui, sans-serif';
      ctx.fillStyle = '#ffd166';
      ctx.fillText(winner === 'DRAW' ? 'IT IS A DRAW' : `${winner} WIN`, W / 2, H / 2 + 70);
      ctx.font = '24px system-ui, sans-serif';
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      ctx.fillText('Press R to play again', W / 2, H / 2 + 140);
    }

    if (screen === SCREEN_TITLE) {
      ctx.fillStyle = 'rgba(6,10,18,0.55)';
      ctx.fillRect(0, 0, W, H);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 92px system-ui, sans-serif';
      ctx.fillText('KICKOFF COURT', W / 2, H / 2 - 150);
      ctx.font = 'bold 34px system-ui, sans-serif';
      ctx.fillStyle = '#ffd166';
      ctx.fillText('SCORCH  vs  TIDELINE', W / 2, H / 2 - 80);
      ctx.font = '24px system-ui, sans-serif';
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.fillText('WASD / arrows move · mouse aims · hold LMB to charge a shot', W / 2, H / 2 - 10);
      ctx.fillText('Space chips · Shift sprints · P pauses · R restarts', W / 2, H / 2 + 30);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 34px system-ui, sans-serif';
      ctx.globalAlpha = 0.6 + 0.4 * Math.sin(state.time * 4);
      ctx.fillText('Press Space to start', W / 2, H / 2 + 140);
      ctx.globalAlpha = 1;
    }

    if (screen === SCREEN_PAUSED) {
      ctx.fillStyle = 'rgba(6,10,18,0.6)';
      ctx.fillRect(0, 0, W, H);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 72px system-ui, sans-serif';
      ctx.fillText('PAUSED', W / 2, H / 2);
    }
  }

  return {
    draw(state, screen) {
      drawPitch();
      for (const p of [state.home.striker, state.home.goalie, state.away.striker, state.away.goalie]) drawPlayer(p);
      drawBall(state.ball);
      drawScoreboard(state);
      drawOverlays(state, screen);
    },
  };
}