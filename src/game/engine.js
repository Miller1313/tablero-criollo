// Motor de reglas: funciones puras. Solo el jugador que tiene el turno aplica acciones
// y publica el nuevo estado; los demás reproducen los eventos para animarlos.
import {
  GRID, FINISH, LAST, DINERO, PUNTOS, cellType, ladderFrom, conductFrom,
  BOOSTERS, BOOSTER_KEYS, CARDS, START_MONEY, setMap, mapOf, ESCALERAS, BOOSTER, LOOT_KEYS,
} from "../data/board.js";

const clone = (o) => JSON.parse(JSON.stringify(o));
const rint = (rng, a, b) => a + Math.floor(rng() * (b - a + 1));

export function newGame(playerList, rng = Math.random, theme = "selva") {
  // playerList: [{uid, name, pawn, bot?}]
  setMap(mapOf(theme));
  const order = playerList.map((p) => p.uid);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const players = {};
  playerList.forEach((p) => {
    players[p.uid] = {
      name: p.name, pawn: p.pawn, dice: p.dice || "clasico", pos: 0, money: START_MONEY, points: 0, earned: 0, skip: 0,
      ...(p.bot ? { bot: true } : {}),
      boosters: Object.fromEntries(BOOSTER_KEYS.map((k) => [k, 0])),
      star: 0, shield: 0, hongo: false,
    };
  });
  return {
    seq: 1, gid: Math.floor(rng() * 1e9).toString(36) + Date.now().toString(36), map: mapOf(theme),
    status: "playing", order, turn: 0, turnUid: order[0], round: 1, theme, lootCd: 4,
    players, bananas: [], phase: "roll", pending: {}, question: null,
    winner: null, lastRoll: null, log: ["¡Comienza la partida!"],
    events: [{ t: "turn", uid: order[0] }],
  };
}

function log(s, text) {
  s.log = [...(s.log || []).slice(-24), text];
}
const nm = (s, uid) => s.players[uid].name;
const protectedByStar = (s, uid) => s.players[uid].star > 0;

export function cellPos(n) {
  return GRID[Math.max(0, Math.min(FINISH, n))];
}

function checkWin(s, uid, ev) {
  if (s.players[uid].pos >= FINISH) {
    s.players[uid].pos = FINISH;
    s.status = "ended";
    s.winner = uid;
    s.phase = "ended";
    ev.push({ t: "win", uid });
    log(s, `🏆 ¡${nm(s, uid)} llegó a la meta y ganó la partida!`);
    return true;
  }
  return false;
}

function jump(s, uid, to, kind, ev) {
  const from = s.players[uid].pos;
  to = Math.max(0, Math.min(FINISH, to));
  s.players[uid].pos = to;
  ev.push({ t: "jump", uid, from, to, kind });
}

// Casilla especial para un jugador que se movió fuera de su turno (tarjetas, bombas, lluvia…)
function otherLand(s, u, ev, rng) {
  for (let i = 0; i < 3; i++) {
    const o = s.players[u];
    if (!o || u === s.turnUid || o.pos <= 0 || o.pos >= FINISH) return;
    const ti = (s.traps || []).indexOf(o.pos);
    if (ti >= 0 && !protectedByStar(s, u)) {
      s.traps.splice(ti, 1); o.skip = (o.skip || 0) + 1;
      ev.push({ t: "trap", uid: u, cell: o.pos });
      log(s, `⏳ ${nm(s, u)} cayó en una trampa de arena: pierde su próximo turno`);
    }
    const bi = (s.bananas || []).indexOf(o.pos);
    if (bi >= 0 && !protectedByStar(s, u)) {
      s.bananas.splice(bi, 1);
      ev.push({ t: "slip", uid: u, cell: o.pos });
      jump(s, u, o.pos - 5, "banana", ev);
      log(s, `🍌 ${nm(s, u)} se resbaló con una banana y retrocede 5`);
      continue;
    }
    if (cellType(o.pos) !== "R") return;
    if (o.shield > 0 || protectedByStar(s, u)) { ev.push({ t: "shieldBlock", uid: u }); return; }
    const to = rint(rng, 1, LAST);
    ev.push({ t: "remolino", uid: u, to });
    jump(s, u, to, "remolino", ev);
    log(s, `🌀 ¡Remolino! ${nm(s, u)} sale disparado a la casilla ${to}`);
  }
}

// Avanza paso a paso; si cruza los proyectiles de otro jugador, lo golpean y retrocede 5
function walk(s, uid, steps, ev) {
  const p = s.players[uid];
  const from = p.pos;
  const path = [];
  let hit = null;
  for (let i = 1; i <= steps; i++) {
    const c = from + i;
    path.push(c);
    if (c >= FINISH || protectedByStar(s, uid)) continue;
    const [x, y] = cellPos(c);
    const pr = (s.projs || []).find((q) => q.owner !== uid && (q.x === x || q.y === y));
    if (pr) { hit = { cell: c, owner: pr.owner }; break; }
  }
  p.pos = path[path.length - 1];
  ev.push({ t: "move", uid, from, path });
  if (hit && p.mirror > 0) {
    // el espejo devuelve el proyectil: sigue su camino y retrocede el que disparó
    p.mirror = 0;
    for (let i = path.length + 1; i <= steps; i++) path.push(from + i);
    p.pos = path[path.length - 1];
    const ow = s.players[hit.owner];
    ev.push({ t: "mirror", uid, attacker: hit.owner, kind: "proj" });
    log(s, `🪞 ¡${nm(s, uid)} tenía un espejo! El proyectil le rebotó a ${nm(s, hit.owner)}`);
    if (ow) jump(s, hit.owner, Math.max(0, ow.pos - 5), "back", ev);
    hit = null;
  }
  if (hit) {
    ev.push({ t: "projHit", uid, cell: hit.cell, owner: hit.owner });
    log(s, `🎯 ${nm(s, uid)} cruzó los proyectiles de ${nm(s, hit.owner)} y retrocede 5`);
    jump(s, uid, Math.max(0, hit.cell - 5), "back", ev);
  }
  return hit;
}

function giveMoney(s, uid, d, ev) {
  const p = s.players[uid];
  const before = p.money;
  p.money = Math.max(0, p.money + d);
  ev.push({ t: "money", uid, d: p.money - before });
}

function givePoints(s, uid, d, ev) {
  s.players[uid].points += d;
  s.players[uid].earned = (s.players[uid].earned || 0) + d;
  ev.push({ t: "points", uid, d });
}

function lootVictims(s, thief, kind) {
  return s.order.filter((u) => {
    if (u === thief || !s.players[u] || protectedByStar(s, u)) return false;
    const p = s.players[u];
    if (kind === "booster") return BOOSTER_KEYS.some((k) => k !== "espejo" && p.boosters[k] > 0);
    if (kind === "puntos") return p.points > 0;
    return p.money > 0;
  });
}

function endTurn(s, ev, rng = Math.random) {
  const cur = s.players[s.turnUid];
  if (cur) {
    if (cur.star > 0) cur.star -= 1;
    cur.shield = 0;
    cur.hongo = false;
  }
  s.pending = {};
  s.question = null;
  s.chain = 0;
  s.resolvedAt = -1;
  // pasar al siguiente (saltando a quien perdió el turno)
  for (let guard = 0; guard < s.order.length + 1; guard++) {
    s.turn = (s.turn + 1) % s.order.length;
    if (s.turn === 0) s.round += 1;
    s.turnUid = s.order[s.turn];
    const np = s.players[s.turnUid];
    if (np && np.skip > 0) {
      np.skip -= 1;
      ev.push({ t: "skipTurn", uid: s.turnUid });
      log(s, `😴 ${nm(s, s.turnUid)} pierde este turno`);
      continue;
    }
    break;
  }
  s.phase = "roll";
  ev.push({ t: "turn", uid: s.turnUid });
  // los proyectiles de este jugador se apagan al volver su turno
  if ((s.projs || []).some((q) => q.owner === s.turnUid)) {
    s.projs = s.projs.filter((q) => q.owner !== s.turnUid);
    ev.push({ t: "projEnd", uid: s.turnUid });
  }
  // ¡Lluvia de cocos! (al azar)
  s.rainCd = (s.rainCd || 0) - 1;
  if (s.round >= 2 && s.rainCd <= 0 && rng() < 0.07) {
    s.rainCd = 8;
    const cols = [];
    while (cols.length < 3) { const c = rint(rng, 1, 22); if (!cols.includes(c)) cols.push(c); }
    const hits = s.order.filter((u) => { const o = s.players[u]; return o && o.pos > 0 && o.pos < FINISH && !protectedByStar(s, u) && cols.includes(cellPos(o.pos)[0]); });
    ev.push({ t: "rain", cols, hits });
    hits.forEach((u) => jump(s, u, 0, "rain", ev));
    log(s, hits.length ? `🌧️ ¡Lluvia de cocos! ${hits.map((u) => nm(s, u)).join(", ")} vuelve${hits.length > 1 ? "n" : ""} a la SALIDA` : `🌧️ ¡Lluvia de cocos! No le cayó a nadie`);
  }
  // Tormenta del clima del tablero: pasa por 2 filas o columnas y quien esté ahí retrocede 5
  s.stormCd = (s.stormCd || 0) - 1;
  if (s.round >= 2 && s.stormCd <= 0 && rng() < 0.08) {
    s.stormCd = 6;
    const axis = rng() < 0.5 ? "col" : "row";
    const vals = [...new Set(GRID.slice(1, FINISH).map((g) => (axis === "col" ? g[0] : g[1])))];
    const lines = [];
    while (lines.length < 2 && lines.length < vals.length) { const v = vals[rint(rng, 0, vals.length - 1)]; if (!lines.includes(v)) lines.push(v); }
    const hits = s.order.filter((u) => { const o = s.players[u]; if (!o || o.pos <= 0 || o.pos >= FINISH || protectedByStar(s, u)) return false; const c = cellPos(o.pos); return lines.includes(axis === "col" ? c[0] : c[1]); });
    ev.push({ t: "climaStorm", axis, lines, hits });
    hits.forEach((u) => jump(s, u, Math.max(0, s.players[u].pos - 5), "storm", ev));
    log(s, hits.length ? `🌪️ ¡Tormenta! ${hits.map((u) => nm(s, u)).join(", ")} retrocede${hits.length > 1 ? "n" : ""} 5` : `🌪️ Pasó una tormenta… sin víctimas`);
  }
  // ¡Se fue la luz! (una sola vez por partida): apaga columnas que cubren al menos el 40% del tablero
  if (!s.blackoutDone && s.round >= 3 && rng() < 0.05) {
    s.blackoutDone = true;
    const xs = [...new Set(GRID.slice(1, FINISH).map((g) => g[0]))];
    const cols = []; let covered = 0;
    while (covered < LAST * 0.4 && cols.length < xs.length) {
      const c = xs[rint(rng, 0, xs.length - 1)];
      if (cols.includes(c)) continue;
      cols.push(c);
      covered = GRID.slice(1, FINISH).filter((g) => cols.includes(g[0])).length;
    }
    const hits = s.order.filter((u) => { const o = s.players[u]; return o && o.pos > 0 && o.pos < FINISH && !protectedByStar(s, u) && cols.includes(cellPos(o.pos)[0]) && u !== s.turnUid; });
    hits.forEach((u) => { s.players[u].skip = (s.players[u].skip || 0) + 1; });
    ev.push({ t: "blackout", cols, hits });
    log(s, hits.length ? `💡 ¡Se fue la luz! ${hits.map((u) => nm(s, u)).join(", ")} pierde${hits.length > 1 ? "n" : ""} su próximo turno` : `💡 ¡Se fue la luz! Nadie quedó a oscuras`);
  }
  // ¿Tiempo de saqueo?
  s.lootCd = (s.lootCd || 0) - 1;
  if (s.order.length > 1 && s.round >= 2 && s.lootCd <= 0 && rng() < 0.1) {
    const kinds = LOOT_KEYS.filter((k) => lootVictims(s, s.turnUid, k).length);
    if (kinds.length) {
      const kind = kinds[Math.floor(rng() * kinds.length)];
      s.phase = "loot";
      s.pending = { loot: kind };
      s.lootCd = 10;
      ev.push({ t: "loot", uid: s.turnUid, kind });
      log(s, `🦝 ¡TIEMPO DE SAQUEO! ${nm(s, s.turnUid)} puede robar`);
    }
  }
}

// Tras resolver la casilla: ofrecer atajo, luego la regla de los 3 puntos, luego fin de turno
let curPicker = null;
function afterResolve(s, ev, rng) {
  if (s.status === "ended") return;
  const uid = s.turnUid, p = s.players[uid];
  s.pending = s.pending || {};
  // si una escalera, túnel, banana, tarjeta o pregunta te movió, se activa la casilla nueva
  if (p.pos !== s.resolvedAt && p.pos > 0 && p.pos < FINISH && (s.chain || 0) < 4) {
    s.chain = (s.chain || 0) + 1;
    const q = cellType(p.pos) === "P" && curPicker ? curPicker() : null;
    ev.push({ t: "chain", uid, cell: p.pos });
    return resolveLanding(s, ev, rng, q);
  }
  if (s.pending.shortcutAt !== p.pos && p.pos > 0 && p.pos < FINISH) {
    s.pending.shortcutAt = p.pos;
    const lad = ladderFrom(p.pos);
    if (lad) { s.phase = "ladder"; s.pending.to = lad[1]; return; }
    const con = conductFrom(p.pos);
    if (con) {
      if (p.money >= con[2]) { s.phase = "conduct"; s.pending.to = con[1]; s.pending.cost = con[2]; return; }
      ev.push({ t: "msg", text: `No te alcanza para el túnel (${con[2]}$)` });
    }
  }
  for (const u of [uid, ...s.order.filter((x) => x !== uid)]) {
    if (s.players[u].points >= 3) {
      s.phase = "pointsPick";
      s.pending.picker = u;
      return;
    }
  }
  endTurn(s, ev, rng);
}

function applyCard(s, drawer, card, ev, rng) {
  const p = s.players[drawer];
  ev.push({ t: "card", uid: drawer, card: card.id });
  log(s, `🃏 ${nm(s, drawer)}: ${card.text}`);
  switch (card.id) {
    case 1: jump(s, drawer, Math.max(0, p.pos - 3), "back", ev); break;
    case 2: jump(s, drawer, p.pos + 1, "fwd", ev); checkWin(s, drawer, ev); break;
    case 3:
    case 4: {
      const targets = s.order.filter((u) => u !== drawer && !protectedByStar(s, u));
      if (!targets.length) { ev.push({ t: "msg", text: "No hay con quién intercambiar" }); break; }
      s.phase = "cardTarget";
      s.pending.drawer = drawer;
      s.pending.card = card.id;
      return true;
    }
    case 5: {
      const k = BOOSTER_KEYS[rint(rng, 0, BOOSTER_KEYS.length - 1)];
      p.boosters[k] += 1;
      ev.push({ t: "gift", uid: drawer, b: k });
      break;
    }
    case 6: giveMoney(s, drawer, 20, ev); break;
    case 7: giveMoney(s, drawer, 10, ev); break;
    case 8: giveMoney(s, drawer, 5, ev); break;
    case 9: jump(s, drawer, 0, "start", ev); break;
    case 10:
    case 13: {
      const mode = card.id === 10 ? "x2" : "extra";
      if (drawer === s.turnUid && !s.players[drawer].bot) {
        s.phase = "cardDice";
        s.pending.drawer = drawer;
        s.pending.mode = mode;
        return true;
      }
      cardDice(s, drawer, mode, rint(rng, 1, 6), ev, rng);
      return s.phase !== "resolving";
    }
    case 11: {
      const starts = ESCALERAS.map(([a]) => a);
      const ahead = starts.filter((a) => a > p.pos).sort((a, b) => a - b);
      const behind = starts.filter((a) => a < p.pos).sort((a, b) => b - a);
      const to = ahead.length ? ahead[0] : behind[0];
      if (to == null || to === p.pos) { ev.push({ t: "msg", text: "Ya estás en una escalera" }); break; }
      jump(s, drawer, to, to > p.pos ? "fwd" : "back", ev);
      log(s, `🪜 ${nm(s, drawer)} se fue a la escalera de la casilla ${to}`);
      break;
    }
    case 12: ev.push({ t: "lucky", uid: drawer }); break;
    case 14: {
      if (p.pos + 3 > FINISH) { ev.push({ t: "msg", text: "No puede pasarse de la meta" }); break; }
      jump(s, drawer, p.pos + 3, "fwd", ev); checkWin(s, drawer, ev);
      break;
    }
    case 15: {
      if (p.money < 10) { jump(s, drawer, Math.max(0, p.pos - 5), "back", ev); log(s, `💀 ${nm(s, drawer)} no tenía plata: plomo, retrocede 5`); break; }
      if (drawer === s.turnUid && !p.bot) {
        s.phase = "plomo";
        s.pending.drawer = drawer;
        return true;
      }
      giveMoney(s, drawer, -10, ev);
      log(s, `💀 ${nm(s, drawer)} eligió plata: pagó 10$`);
      break;
    }
    case 16: p.skip = (p.skip || 0) + 1; ev.push({ t: "msg", text: `${nm(s, drawer)} pierde su próximo turno` }); break;
    case 17: {
      const ahead = BOOSTER.filter((a) => a > p.pos).sort((a, b) => a - b);
      const behind = BOOSTER.filter((a) => a <= p.pos).sort((a, b) => b - a);
      const to = ahead.length ? ahead[0] : behind[0];
      if (to != null && to !== p.pos) jump(s, drawer, to, to > p.pos ? "fwd" : "back", ev);
      const k = BOOSTER_KEYS[rint(rng, 0, BOOSTER_KEYS.length - 1)];
      p.boosters[k] += 1;
      ev.push({ t: "gift", uid: drawer, b: k });
      log(s, `⚔️ ${nm(s, drawer)} reclamó ${BOOSTERS[k].icon} en la Armería ${to}`);
      break;
    }
  }
  return false;
}

// Dado de tarjeta: x2 o dado extra
function cardDice(s, uid, mode, v, ev, rng, q) {
  const p = s.players[uid];
  const steps = mode === "x2" ? v * 2 : v;
  ev.push({ t: "dice", uid, v, small: mode === "x2", x2: mode === "x2" });
  s.phase = "resolving";
  if (p.pos + steps > FINISH) {
    ev.push({ t: "noMove", uid, need: FINISH - p.pos, steps });
    log(s, `🎯 ${nm(s, uid)} sacó ${steps} pero necesita exactamente ${FINISH - p.pos}`);
    return;
  }
  walk(s, uid, steps, ev);
  log(s, mode === "x2" ? `✖️ ${nm(s, uid)} sacó ${v} ×2 = ${steps} → casilla ${p.pos}` : `🎲 ${nm(s, uid)} tiró otro dado: ${v} → casilla ${p.pos}`);
  checkWin(s, uid, ev);
}

function drawCard(s, drawer, ev, rng) {
  const card = CARDS[rint(rng, 0, CARDS.length - 1)];
  return applyCard(s, drawer, card, ev, rng);
}

function resolveLanding(s, ev, rng, q) {
  const uid = s.turnUid, p = s.players[uid];
  const n = p.pos;
  s.pending = {};
  s.resolvedAt = n;
  const ti = (s.traps || []).indexOf(n);
  if (ti >= 0 && !protectedByStar(s, uid)) {
    s.traps.splice(ti, 1); p.skip = (p.skip || 0) + 1;
    ev.push({ t: "trap", uid, cell: n });
    log(s, `⏳ ${nm(s, uid)} cayó en una trampa de arena: pierde su próximo turno`);
  }
  // banana
  const bi = s.bananas.indexOf(n);
  if (bi >= 0) {
    s.bananas.splice(bi, 1);
    if (protectedByStar(s, uid)) {
      ev.push({ t: "starBlock", uid, what: "banana" });
      log(s, `⭐ ${nm(s, uid)} aplastó una banana gracias a su estrella`);
    } else {
      ev.push({ t: "slip", uid, cell: n });
      jump(s, uid, n - 5, "banana", ev);
      log(s, `🍌 ${nm(s, uid)} se resbaló con una banana y retrocede 5`);
      return afterResolve(s, ev, rng);
    }
  }
  const t = cellType(n);
  switch (t) {
    case "plus":
    case "minus":
      giveMoney(s, uid, DINERO[n], ev);
      log(s, `${DINERO[n] > 0 ? "💰" : "💸"} ${nm(s, uid)} ${DINERO[n] > 0 ? "gana" : "pierde"} ${Math.abs(DINERO[n])}$`);
      break;
    case "pt":
      givePoints(s, uid, PUNTOS[n], ev);
      log(s, `🪙 ${nm(s, uid)} gana ${PUNTOS[n]} punto${PUNTOS[n] > 1 ? "s" : ""}`);
      break;
    case "T":
      if (drawCard(s, uid, ev, rng)) return;
      if (s.status === "ended") return;
      break;
    case "P":
      s.phase = "question";
      s.question = q ? { id: q.id, text: q.text, options: q.options, asker: uid, k: encodeAnswer(q.answer, q.id) } : null;
      ev.push({ t: "question", uid });
      return;
    case "B":
      s.phase = "shop";
      ev.push({ t: "shop", uid });
      return;
    case "X":
      if (p.money > 0) { s.phase = "bet"; ev.push({ t: "betOpen", uid }); return; }
      ev.push({ t: "msg", text: "Sin dinero para apostar" });
      break;
    case "R":
      if (p.shield > 0) {
        ev.push({ t: "shieldBlock", uid });
        log(s, `🛡️ El escudo de ${nm(s, uid)} lo salvó del remolino`);
      } else {
        const to = rint(rng, 1, LAST);
        ev.push({ t: "remolino", uid, to });
        jump(s, uid, to, "remolino", ev);
        log(s, `🌀 ¡Remolino! ${nm(s, uid)} sale disparado a la casilla ${to}`);
      }
      break;
  }
  afterResolve(s, ev, rng);
}

export function canAct(s, uid) {
  return s && s.status === "playing" && s.turnUid === uid;
}

// action: {type, ...}. Devuelve nuevo estado con .events o lanza error.
export function applyAction(state, uid, action, rng = Math.random, questionPicker = null) {
  setMap(state.map || mapOf(state.theme));
  curPicker = questionPicker;
  const s = clone(state);
  const ev = [];
  s.events = ev;
  if (action.type === "auto") {
    const t = state.turnUid, st = state.players[t];
    let a;
    switch (state.phase) {
      case "roll": a = { type: "roll", v: action.v }; break;
      case "ladder": a = { type: "ladder", v: action.v }; break;
      case "conduct": a = { type: "conduct", pay: false }; break;
      case "question": a = { type: "answer", ok: false, choice: -1 }; break;
      case "bet": a = { type: "bet", amount: 0 }; break;
      case "shop": a = { type: "shopDone" }; break;
      case "pointsPick": a = { type: "pointsPick", target: (state.pending && state.pending.picker) || t }; break;
      case "cardTarget": a = { type: "cardTarget", target: state.order.find((u) => u !== state.pending.drawer && !(state.players[u].star > 0)) }; break;
      case "cardDice": a = { type: "cardRoll", v: action.v }; break;
      case "plomo": a = { type: "plomo", pay: state.players[t].money >= 10 }; break;
      case "loot": a = { type: "loot", target: lootVictims(state, t, state.pending.loot).sort((x, y) => state.players[y].money - state.players[x].money)[0] }; break;
      default: throw new Error("Nada que hacer");
    }
    let r = applyAction(state, t, a, rng, questionPicker);
    r.events.unshift({ t: "timeout", uid: t });
    // 3 turnos seguidos sin jugar → sale de la partida
    if (state.phase === "roll" && st && !st.bot && r.players[t]) {
      r.players[t].afk = (st.afk || 0) + 1;
      if (r.players[t].afk >= 3 && r.order.length > 1) {
        const who = nm(state, t);
        r = removePlayer(r, t);
        r.events.unshift({ t: "kicked", uid: t, name: who });
        log(r, `🚪 ${who} salió de la partida: 3 turnos sin jugar`);
      }
    }
    return r;
  }
  if (action.type === "skip") {
    log(s, `⏭️ Se saltó el turno de ${nm(s, s.turnUid)}`);
    endTurn(s, ev, rng);
    s.seq += 1;
    return s;
  }
  if (!canAct(s, uid)) throw new Error("No es tu turno");
  const p = s.players[uid];
  if (p.afk) p.afk = 0;
  switch (action.type) {
    case "use": {
      if (s.phase !== "roll") throw new Error("Solo antes de tirar el dado");
      const b = action.booster;
      if (!p.boosters[b]) throw new Error("No tienes ese booster");
      if (b === "banana") {
        const c = action.cell;
        if (!(c >= 1 && c <= LAST)) throw new Error("Elige una casilla del tablero");
        if (s.bananas.includes(c)) throw new Error("Ya hay una banana ahí");
        s.bananas.push(c);
        ev.push({ t: "use", uid, b }, { t: "banana", uid, cell: c });
        log(s, `🍌 ${nm(s, uid)} dejó una banana en la casilla ${c}`);
      } else if (b === "hongo") {
        if (p.hongo) throw new Error("Ya tienes el honguito activo");
        p.hongo = true;
        ev.push({ t: "use", uid, b });
        log(s, `🍄 ${nm(s, uid)} activó el honguito (+1 al dado)`);
      } else if (b === "escudo") {
        if (p.shield) throw new Error("El escudo ya está activo");
        p.shield = 1;
        ev.push({ t: "use", uid, b });
        log(s, `🛡️ ${nm(s, uid)} activó su escudo`);
      } else if (b === "estrella") {
        p.star = 3;
        ev.push({ t: "use", uid, b });
        log(s, `⭐ ${nm(s, uid)} es invencible durante 3 turnos`);
      } else if (b === "coquito") {
        const [cx, cy] = cellPos(p.pos);
        const hits = [], blocked = [];
        s.order.forEach((u) => {
          if (u === uid) return;
          const o = s.players[u];
          if (o.pos === 0) return;
          const [ox, oy] = cellPos(o.pos);
          if (ox === cx || oy === cy) {
            if (protectedByStar(s, u)) blocked.push(u);
            else hits.push({ uid: u, from: o.pos });
          }
        });
        const mir = hits.filter((h) => s.players[h.uid].mirror > 0).map((h) => h.uid);
        mir.forEach((u) => { s.players[u].mirror = 0; blocked.push(u); });
        const real = hits.filter((h) => !mir.includes(h.uid));
        hits.length = 0; hits.push(...real);
        ev.push({ t: "use", uid, b }, { t: "coquito", uid, x: cx, y: cy, hits: hits.map((h) => h.uid), blocked });
        hits.forEach((h) => { s.players[h.uid].pos = 0; ev.push({ t: "jump", uid: h.uid, from: h.from, to: 0, kind: "killed" }); });
        if (mir.length) {
          ev.push({ t: "mirror", uid: mir[0], attacker: uid, kind: "coquito" });
          log(s, `🪞 ¡${mir.map((u) => nm(s, u)).join(", ")} tenía un espejo! El coquito le rebotó a ${nm(s, uid)}`);
          if (p.pos > 0) { ev.push({ t: "jump", uid, from: p.pos, to: 0, kind: "killed" }); p.pos = 0; }
        }
        log(s, hits.length ? `🥥 ¡${nm(s, uid)} lanzó un coquito y mandó a la SALIDA a ${hits.map((h) => nm(s, h.uid)).join(", ")}!` : `🥥 ${nm(s, uid)} lanzó un coquito… y no le dio a nadie`);
      } else if (b === "cocoDir") {
        const t = action.target, o = s.players[t];
        if (!o || t === uid) throw new Error("Elige a quién lanzarle el coco");
        if (protectedByStar(s, t)) throw new Error("Esa ficha tiene estrella: es inmune");
        p.boosters[b] -= 1;
        if (o.mirror > 0) {
          o.mirror = 0;
          const to2 = Math.max(0, p.pos - 30);
          ev.push({ t: "use", uid, b }, { t: "cocoBomb", uid, target: t, from: o.pos, to: o.pos, mirrored: true }, { t: "mirror", uid: t, attacker: uid, kind: "bomb" });
          jump(s, uid, to2, "bomb", ev);
          log(s, `🪞 ¡${nm(s, t)} tenía un espejo! El coco-bomba le rebotó a ${nm(s, uid)}: retrocede 30`);
          break;
        }
        const from = o.pos, to = Math.max(0, from - 30);
        ev.push({ t: "use", uid, b }, { t: "cocoBomb", uid, target: t, from, to });
        jump(s, t, to, "bomb", ev);
        log(s, `💣 ${nm(s, uid)} le lanzó un coco-bomba a ${nm(s, t)}: retrocede 30`);
        otherLand(s, t, ev, rng);
        break;
      } else if (b === "proyectil") {
        if (p.pos <= 0) throw new Error("Sal de la SALIDA primero para disparar");
        const [x, y] = cellPos(p.pos);
        s.projs = (s.projs || []).filter((q) => q.owner !== uid);
        s.projs.push({ owner: uid, x, y });
        ev.push({ t: "use", uid, b }, { t: "proj", uid, x, y });
        log(s, `🎯 ${nm(s, uid)} disparó proyectiles por su fila y columna`);
      } else if (b === "iman") {
        const got = [];
        s.order.forEach((u) => {
          const o = s.players[u];
          if (u === uid || !o || protectedByStar(s, u) || Math.abs(o.pos - p.pos) > 5 || o.money <= 0) return;
          const d = Math.min(10, o.money);
          got.push({ u, d });
        });
        ev.push({ t: "use", uid, b }, { t: "magnet", uid, from: got.map((g) => g.u) });
        got.forEach((g) => { giveMoney(s, g.u, -g.d, ev); giveMoney(s, uid, g.d, ev); });
        log(s, got.length ? `🧲 ${nm(s, uid)} usó el imán y atrajo ${got.reduce((a, g) => a + g.d, 0)}$` : `🧲 ${nm(s, uid)} usó el imán… pero no había nadie cerca`);
      } else if (b === "bachaquero") {
        const t = action.target, o = s.players[t];
        if (!o || t === uid) throw new Error("Elige a quién robarle");
        if (protectedByStar(s, t)) throw new Error("Esa ficha tiene estrella: es inmune");
        const d = o.money > 0 ? Math.max(1, Math.floor(o.money / 2)) : 0;
        ev.push({ t: "use", uid, b }, { t: "bachaco", uid, target: t, amount: d });
        if (d) { giveMoney(s, t, -d, ev); giveMoney(s, uid, d, ev); }
        log(s, d ? `🐜 El bachaco de ${nm(s, uid)} le robó ${d}$ a ${nm(s, t)}` : `🐜 El bachaco de ${nm(s, uid)} fue donde ${nm(s, t)}… pero no tenía ni medio`);
      } else if (b === "trampa") {
        const c = action.cell;
        if (!(c >= 1 && c <= LAST)) throw new Error("Elige una casilla del tablero");
        s.traps = s.traps || [];
        if (s.traps.includes(c)) throw new Error("Ya hay una trampa ahí");
        s.traps.push(c);
        ev.push({ t: "use", uid, b }, { t: "trapSet", uid, cell: c });
        log(s, `⏳ ${nm(s, uid)} puso una trampa de arena en la casilla ${c}`);
      } else if (b === "turbo") {
        if (p.turbo) throw new Error("Ya tienes el turbo activo");
        p.turbo = true;
        ev.push({ t: "use", uid, b });
        log(s, `🥤 ${nm(s, uid)} se tomó un guarapo: tira dos dados`);
      } else if (b === "espejo") {
        if (p.mirror > 0) throw new Error("Ya tienes un espejo activo");
        p.mirror = 1;
        ev.push({ t: "useSecret", uid, b });
      } else if (b === "resortera") {
        if (p.pos + 10 > FINISH) throw new Error("Con la resortera te pasarías de la meta");
        p.boosters[b] -= 1;
        ev.push({ t: "use", uid, b }, { t: "sling", uid });
        log(s, `🏹 ${nm(s, uid)} usó la resortera: ¡10 casillas!`);
        s.phase = "resolving";
        walk(s, uid, 10, ev);
        if (checkWin(s, uid, ev)) break;
        const q = cellType(p.pos) === "P" && questionPicker ? questionPicker() : null;
        resolveLanding(s, ev, rng, q);
        break;
      } else throw new Error("Booster desconocido");
      p.boosters[b] -= 1;
      break;
    }
    case "roll": {
      if (s.phase !== "roll") throw new Error("Ahora no toca tirar");
      let v = action.v;
      if (p.turbo) {
        const v2 = rint(rng, 1, 6);
        ev.push({ t: "turbo", uid, a: v, b: v2 });
        v = Math.max(v, v2);
        p.turbo = false;
      }
      const steps = v + (p.hongo ? 1 : 0);
      p.hongo = false;
      s.lastRoll = { v, steps, uid };
      ev.push({ t: "dice", uid, v, bonus: steps - v });
      if (p.pos + steps > FINISH) {
        const need = FINISH - p.pos;
        ev.push({ t: "noMove", uid, need, steps });
        log(s, `🎯 ${nm(s, uid)} sacó ${steps} pero necesita exactamente ${need} para llegar`);
        endTurn(s, ev, rng);
        break;
      }
      walk(s, uid, steps, ev);
      log(s, `🎲 ${nm(s, uid)} sacó ${v}${steps > v ? " (+1 🍄)" : ""} → casilla ${Math.min(p.pos, FINISH)}`);
      if (checkWin(s, uid, ev)) break;
      const q = cellType(p.pos) === "P" && questionPicker ? questionPicker() : null;
      resolveLanding(s, ev, rng, q);
      break;
    }
    case "ladder": {
      if (s.phase !== "ladder") throw new Error("No hay escalera");
      if (action.skip) {
        ev.push({ t: "msg", text: "Decidiste no subir" });
      } else {
        const v = action.v;
        const ok = v >= 4;
        ev.push({ t: "dice", uid, v, small: true }, { t: "ladderTry", uid, v, ok, to: s.pending.to });
        if (ok) {
          jump(s, uid, s.pending.to, "ladder", ev);
          log(s, `🪜 ${nm(s, uid)} sacó ${v} y subió la escalera hasta ${s.pending.to}`);
        } else log(s, `🪜 ${nm(s, uid)} sacó ${v}: no pudo pasar la escalera`);
      }
      s.phase = "resolving";
      afterResolve(s, ev, rng);
      break;
    }
    case "conduct": {
      if (s.phase !== "conduct") throw new Error("No hay túnel");
      if (action.pay) {
        const cost = s.pending.cost;
        giveMoney(s, uid, -cost, ev);
        ev.push({ t: "tunnel", uid, from: p.pos, to: s.pending.to });
        jump(s, uid, s.pending.to, "tunnel", ev);
        log(s, `🚇 ${nm(s, uid)} pagó ${cost}$ y tomó el túnel hasta ${s.pending.to}`);
      }
      s.phase = "resolving";
      afterResolve(s, ev, rng);
      break;
    }
    case "answer": {
      if (s.phase !== "question") throw new Error("No hay pregunta");
      ev.push({ t: "answer", uid, ok: !!action.ok, choice: action.choice ?? null });
      if (action.ok) log(s, `✅ ${nm(s, uid)} respondió bien`);
      else {
        log(s, `❌ ${nm(s, uid)} falló la pregunta y retrocede 3`);
        jump(s, uid, Math.max(0, p.pos - 3), "back", ev);
      }
      s.question = null;
      s.phase = "resolving";
      afterResolve(s, ev, rng);
      break;
    }
    case "bet": {
      if (s.phase !== "bet") throw new Error("No hay apuesta");
      const amount = Math.floor(action.amount || 0);
      if (amount > 0) {
        if (amount > p.money) throw new Error("No tienes tanto dinero");
        const v = action.v;
        const lose = v === 2 || v === 4;
        ev.push({ t: "dice", uid, v, small: true }, { t: "bet", uid, amount, v, win: !lose });
        giveMoney(s, uid, lose ? -amount : amount, ev);
        log(s, lose ? `🎰 ${nm(s, uid)} apostó ${amount}$, sacó ${v} y lo perdió` : `🎰 ${nm(s, uid)} apostó ${amount}$, sacó ${v} y ganó el doble`);
      } else ev.push({ t: "msg", text: "No apostaste" });
      s.phase = "resolving";
      afterResolve(s, ev, rng);
      break;
    }
    case "buy": {
      if (s.phase !== "shop") throw new Error("La tienda está cerrada");
      const b = BOOSTERS[action.booster];
      if (!b) throw new Error("Booster desconocido");
      if (p.money < b.price) throw new Error("No te alcanza el dinero");
      giveMoney(s, uid, -b.price, ev);
      p.boosters[action.booster] += 1;
      ev.push({ t: "buy", uid, b: action.booster });
      log(s, action.booster === "espejo" ? `🛒 ${nm(s, uid)} compró algo` : `🛒 ${nm(s, uid)} compró ${b.icon} ${b.name}`);
      break;
    }
    case "shopDone": {
      if (s.phase !== "shop") throw new Error("La tienda está cerrada");
      s.phase = "resolving";
      afterResolve(s, ev, rng);
      break;
    }
    case "cardTarget": {
      if (s.phase !== "cardTarget") throw new Error("Nada que elegir");
      const d = s.pending.drawer, t = action.target;
      if (!s.players[t] || t === d || protectedByStar(s, t)) throw new Error("Jugador no válido");
      if (s.pending.card === 3) {
        const a = s.players[d].pos, b = s.players[t].pos;
        jump(s, d, b, "swap", ev);
        jump(s, t, a, "swap", ev);
        ev.push({ t: "swap", a: d, b: t, kind: "pos" });
        log(s, `🔄 ${nm(s, d)} cambió de lugar con ${nm(s, t)}`);
        if (checkWin(s, d, ev) || checkWin(s, t, ev)) break;
        otherLand(s, t, ev, rng); otherLand(s, d, ev, rng);
      } else {
        const tmp = s.players[d].boosters;
        s.players[d].boosters = s.players[t].boosters;
        s.players[t].boosters = tmp;
        ev.push({ t: "swap", a: d, b: t, kind: "boosters" });
        log(s, `🎒 ${nm(s, d)} intercambió boosters con ${nm(s, t)}`);
      }
      s.phase = "resolving";
      afterResolve(s, ev, rng);
      break;
    }
    case "cardRoll": {
      if (s.phase !== "cardDice") throw new Error("No hay dado de tarjeta");
      const d = s.pending.drawer || uid;
      cardDice(s, d, s.pending.mode, action.v, ev, rng);
      if (s.status === "ended") break;
      if (s.pending.mode === "extra" && d === s.turnUid) {
        const q = cellType(s.players[d].pos) === "P" && questionPicker ? questionPicker() : null;
        resolveLanding(s, ev, rng, q);
        break;
      }
      s.pending = { shortcutAt: -1 };
      afterResolve(s, ev, rng);
      break;
    }
    case "plomo": {
      if (s.phase !== "plomo") throw new Error("Nada que decidir");
      const d = s.pending.drawer || uid;
      if (action.pay && s.players[d].money >= 10) {
        giveMoney(s, d, -10, ev);
        log(s, `💵 ${nm(s, d)} eligió plata: pagó 10$`);
      } else {
        jump(s, d, Math.max(0, s.players[d].pos - 5), "back", ev);
        log(s, `💀 ${nm(s, d)} eligió plomo: retrocede 5`);
      }
      s.phase = "resolving";
      s.pending = {};
      afterResolve(s, ev, rng);
      break;
    }
    case "loot": {
      if (s.phase !== "loot") throw new Error("No hay saqueo");
      const kind = s.pending.loot, t = action.target;
      if (!lootVictims(s, uid, kind).includes(t)) throw new Error("No puedes robarle a ese jugador");
      const v = s.players[t];
      const e = { t: "lootDone", uid, target: t, kind };
      if (kind === "booster") {
        const ks = BOOSTER_KEYS.filter((k) => k !== "espejo" && v.boosters[k] > 0);
        const k = ks[rint(rng, 0, ks.length - 1)];
        v.boosters[k] -= 1; p.boosters[k] += 1; e.b = k;
        log(s, `🦝 ${nm(s, uid)} le robó ${BOOSTERS[k].icon} a ${nm(s, t)}`);
      } else if (kind === "puntos") {
        e.amount = v.points; p.points += v.points; v.points = 0;
        log(s, `🦝 ${nm(s, uid)} le quitó ${e.amount} punto(s) a ${nm(s, t)}`);
      } else {
        const amt = kind === "dinero" ? v.money : Math.min(20, v.money);
        e.amount = amt; v.money -= amt; p.money += amt;
        log(s, `🦝 ${nm(s, uid)} le quitó ${amt}$ a ${nm(s, t)}`);
      }
      ev.push(e);
      s.phase = "roll";
      s.pending = {};
      break;
    }
    case "pointsPick": {
      if (s.phase !== "pointsPick") throw new Error("Nada que elegir");
      const picker = s.pending.picker || uid;
      const t = action.target;
      if (!s.players[t]) throw new Error("Jugador no válido");
      s.players[picker].points -= 3;
      ev.push({ t: "pointsPick", uid: picker, target: t });
      log(s, `🪙 ${nm(s, picker)} usó 3 puntos: ${t === picker ? "se toca a sí mismo" : nm(s, t)} saca una tarjeta`);
      s.phase = "resolving";
      s.pending = { shortcutAt: s.players[s.turnUid].pos };
      if (drawCard(s, t, ev, rng)) break;
      if (s.status === "ended") break;
      otherLand(s, t, ev, rng);
      afterResolve(s, ev, rng);
      break;
    }
    default:
      throw new Error("Acción desconocida");
  }
  s.seq += 1;
  return s;
}

export function removePlayer(state, uid) {
  const s = clone(state);
  if (!s.players[uid]) return s;
  const wasTurn = s.turnUid === uid;
  const idx = s.order.indexOf(uid);
  s.order.splice(idx, 1);
  delete s.players[uid];
  s.events = [{ t: "msg", text: "Un jugador salió de la partida" }];
  if (s.order.length === 0) { s.status = "ended"; s.phase = "ended"; return s; }
  if (idx < s.turn || (wasTurn && s.turn >= s.order.length)) s.turn = s.turn % s.order.length;
  if (idx < s.turn) s.turn -= 1;
  s.turn = Math.max(0, s.turn) % s.order.length;
  s.turnUid = s.order[s.turn];
  if (wasTurn) { s.phase = "roll"; s.pending = {}; s.question = null; s.events.push({ t: "turn", uid: s.turnUid }); }
  if (s.order.length === 1 && s.status === "playing") {
    s.status = "ended"; s.phase = "ended"; s.winner = s.order[0];
    s.events.push({ t: "win", uid: s.order[0] });
  }
  s.seq += 1;
  return s;
}

export function encodeAnswer(i, id) {
  let h = 7; for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) % 9973;
  return (h * 4 + i) % 9973 + 10000 * ((h % 7) + 1);
}
export function checkAnswer(q, i) {
  return q && encodeAnswer(i, q.id) === q.k;
}

// ---------- Jugadores de la máquina (bots) ----------
// Decide la acción del bot que tiene el turno. El teléfono del anfitrión la ejecuta.
export function botAction(state, rng = Math.random) {
  setMap(state.map || mapOf(state.theme));
  const uid = state.turnUid, p = state.players[uid];
  const others = state.order.filter((u) => u !== uid && state.players[u]);
  const leader = others.slice().sort((a, b) => state.players[b].pos - state.players[a].pos)[0];
  const d6 = () => 1 + Math.floor(rng() * 6);
  switch (state.phase) {
    case "roll": {
      const b = p.boosters || {};
      if (b.coquito > 0) {
        const [cx, cy] = cellPos(p.pos);
        const hits = others.filter((u) => { const o = state.players[u]; if (!o.pos || o.star > 0) return false; const [x, y] = cellPos(o.pos); return x === cx || y === cy; });
        if (hits.length) return { type: "use", booster: "coquito" };
      }
      if (b.cocoDir > 0 && leader && state.players[leader].pos > p.pos && !(state.players[leader].star > 0) && rng() < 0.6) return { type: "use", booster: "cocoDir", target: leader };
      if (b.resortera > 0 && p.pos + 10 <= FINISH && rng() < 0.4) return { type: "use", booster: "resortera" };
      if (b.proyectil > 0 && p.pos > 0 && !(state.projs || []).some((q) => q.owner === uid) && rng() < 0.35) return { type: "use", booster: "proyectil" };
      if (b.bachaquero > 0) { const rich = others.filter((u) => state.players[u].money >= 6 && !(state.players[u].star > 0)).sort((a, c) => state.players[c].money - state.players[a].money)[0]; if (rich && rng() < 0.6) return { type: "use", booster: "bachaquero", target: rich }; }
      if (b.espejo > 0 && !p.mirror) return { type: "use", booster: "espejo" };
      if (b.turbo > 0 && !p.turbo && rng() < 0.5) return { type: "use", booster: "turbo" };
      if (b.iman > 0 && others.some((u) => Math.abs(state.players[u].pos - p.pos) <= 5 && state.players[u].money > 0)) return { type: "use", booster: "iman" };
      if (b.trampa > 0 && leader && rng() < 0.4) { const c = state.players[leader].pos + 3; if (c >= 1 && c <= LAST && !(state.traps || []).includes(c)) return { type: "use", booster: "trampa", cell: c }; }
      if (b.hongo > 0 && !p.hongo && rng() < 0.5) return { type: "use", booster: "hongo" };
      if (b.estrella > 0 && !(p.star > 0) && rng() < 0.3) return { type: "use", booster: "estrella" };
      if (b.escudo > 0 && !p.shield && rng() < 0.25) return { type: "use", booster: "escudo" };
      if (b.banana > 0 && leader && rng() < 0.4) {
        const lp = state.players[leader].pos;
        for (let k = 2; k <= 6; k++) {
          const c = lp + k;
          if (c >= 1 && c <= LAST && !(state.bananas || []).includes(c)) return { type: "use", booster: "banana", cell: c };
        }
      }
      return { type: "roll", v: d6() };
    }
    case "ladder": return { type: "ladder", v: d6() };
    case "conduct": return { type: "conduct", pay: p.money >= state.pending.cost + 5 || state.pending.cost <= 10 };
    case "question": return { type: "answer", ok: rng() < 0.6, choice: -1 };
    case "bet": return p.money > 0 && rng() < 0.55 ? { type: "bet", amount: Math.min(p.money, 5 + 5 * Math.floor(rng() * 2)), v: d6() } : { type: "bet", amount: 0 };
    case "shop": {
      const total = BOOSTER_KEYS.reduce((a, k) => a + (p.boosters[k] || 0), 0);
      const can = BOOSTER_KEYS.filter((k) => BOOSTERS[k].price + 5 <= p.money);
      if (total < 3 && can.length && rng() < 0.6) return { type: "buy", booster: can[Math.floor(rng() * can.length)] };
      return { type: "shopDone" };
    }
    case "pointsPick": return { type: "pointsPick", target: rng() < 0.6 ? (state.pending.picker || uid) : (leader || uid) };
    case "cardTarget": {
      const ok = state.order.filter((u) => state.players[u] && u !== state.pending.drawer && !(state.players[u].star > 0));
      const by = state.pending.card === 3
        ? ok.sort((a, b) => state.players[b].pos - state.players[a].pos)
        : ok.sort((a, b) => BOOSTER_KEYS.reduce((x, k) => x + state.players[b].boosters[k], 0) - BOOSTER_KEYS.reduce((x, k) => x + state.players[a].boosters[k], 0));
      return { type: "cardTarget", target: by[0] };
    }
    case "cardDice": return { type: "cardRoll", v: d6() };
    case "plomo": return { type: "plomo", pay: p.money >= 10 };
    case "loot": {
      const v = lootVictims(state, uid, state.pending.loot).sort((a, b) => state.players[b].money + state.players[b].pos - state.players[a].money - state.players[a].pos);
      return { type: "loot", target: v[0] };
    }
  }
  return null;
}
