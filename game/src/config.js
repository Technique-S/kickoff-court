// Every number the game is tuned by, in one place: the field, the two kits, the players, the ball,
// the clock and the fixed step the simulation advances on.
export const W = 1280;
export const H = 720;

// The playfield is inset from the canvas by M on every side, so the goals and the touchlines sit
// inside the frame and the surround around them is visible.
export const M = 16;
export const L = M;
export const R = W - M;
export const T = M;
export const B = H - M;
export const CX = (L + R) / 2;
export const CY = (T + B) / 2;

// The goals: a mouth on each short line, centred vertically, with a net that sits inside the pitch.
export const GOAL = { halfHeight: 95, depth: 30, cy: CY };

export const PLAYER = { r: 13, speed: 225, sprint: 340, accel: 2600, carry: 20, kick: 620 };

export const BALL = { r: 7, friction: 0.985, maxSpeed: 980, carrySpeed: 190 };

export const GOALIE = { r: 12, speed: 290 };

export const MATCH_SECONDS = 90;
export const GOAL_PAUSE_SECONDS = 1.6;
export const STEP = 1 / 60;

// The two teams: home (left goal) in orange, away (right goal) in blue.
export const TEAMS = {
  home: { name: 'SCORCH', shirt: '#ff6b35', shirtShade: '#c9471c', shorts: '#231a17', socks: '#ffffff', num: 9 },
  away: { name: 'TIDELINE', shirt: '#2f7cf6', shirtShade: '#1c4f9e', shorts: '#101a2b', socks: '#dce7ff', num: 7 },
};

export const USER_TEAM = 'home';
export const AI_TEAM = 'away';