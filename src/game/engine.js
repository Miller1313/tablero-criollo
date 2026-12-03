// Motor de reglas: funciones puras. Solo el jugador que tiene el turno aplica acciones
// y publica el nuevo estado; los demás reproducen los eventos para animarlos.
import {
  GRID, FINISH, LAST, DINERO, PUNTOS, cellType, ladderFrom, conductFrom,
  BOOSTERS, BOOSTER_KEYS, CARDS, START_MONEY,
} from "../data/board.js";

const clone = (o) => JSON.parse(JSON.stringify(o));
const rint = (rng, a, b) => a + Math.floor(rng() * (b - a + 1));

export function newGame(playerList, rng = Math.random, theme = "selva") {
  // playerList: [{uid, name, pawn}]
  const order = playerList.map((p) => p.uid);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const players = {};
  playerList.forEach((p) => {
    players[p.uid] = {
      name: p.name, pawn: p.pawn, pos: 0, money: START_MONEY, points: 0, earned: 0,
      boosters: Object.fromEntries(BOOSTER_KEYS.map((k) => [k, 0])),
      star: 0, shield: 0, hongo: false,
    };
  });
  return {
    seq: 1, status: "playing", order, turn: 0, turnUid: order[0], round: 1, theme,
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

function endTurn(s, ev) {
  const cur = s.players[s.turnUid];
  if (cur) {
    if (cur.star > 0) cur.star -= 1;
    cur.shield = 0;
    cur.hongo = false;
  }
  s.turn = (s.turn + 1) % s.order.length;
  if (s.turn === 0) s.round += 1;
  s.turnUid = s.order[s.turn];
  s.phase = "roll";
  s.pending = {};
  s.question = null;
  ev.push({ t: "turn", uid: s.turnUid });
}

// Tras resolver la casilla: ofrecer atajo, luego la regla de los 3 puntos, luego fin de turno
function afterResolve(s, ev, rng) {
  if (s.status === "ended") return;
  const uid = s.turnUid, p = s.players[uid];
  s.pending = s.pending || {};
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
  endTurn(s, ev);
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
  }
  return false;
}

function drawCard(s, drawer, ev, rng) {
  const card = CARDS[rint(rng, 0, CARDS.length - 1)];
  return applyCard(s, drawer, card, ev, rng);
}

function resolveLanding(s, ev, rng, q) {
  const uid = s.turnUid, p = s.players[uid];
  const n = p.pos;
  s.pending = {};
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
      default: throw new Error("Nada que hacer");
    }
    const r = applyAction(state, t, a, rng, questionPicker);
    r.events.unshift({ t: "timeout", uid: t });
    return r;
  }
  if (action.type === "skip") {
    log(s, `⏭️ Se saltó el turno de ${nm(s, s.turnUid)}`);
    endTurn(s, ev);
    s.seq += 1;
    return s;
  }
  if (!canAct(s, uid)) throw new Error("No es tu turno");
  const p = s.players[uid];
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
        ev.push({ t: "use", uid, b }, { t: "coquito", uid, x: cx, y: cy, hits: hits.map((h) => h.uid), blocked });
        hits.forEach((h) => { s.players[h.uid].pos = 0; ev.push({ t: "jump", uid: h.uid, from: h.from, to: 0, kind: "killed" }); });
        log(s, hits.length ? `🥥 ¡${nm(s, uid)} lanzó un coquito y mandó a la SALIDA a ${hits.map((h) => nm(s, h.uid)).join(", ")}!` : `🥥 ${nm(s, uid)} lanzó un coquito… y no le dio a nadie`);
      } else throw new Error("Booster desconocido");
      p.boosters[b] -= 1;
      break;
    }
    case "roll": {
      if (s.phase !== "roll") throw new Error("Ahora no toca tirar");
      const v = action.v;
      const steps = v + (p.hongo ? 1 : 0);
      p.hongo = false;
      s.lastRoll = { v, steps, uid };
      ev.push({ t: "dice", uid, v, bonus: steps - v });
      if (p.pos + steps > FINISH) {
        const need = FINISH - p.pos;
        ev.push({ t: "noMove", uid, need, steps });
        log(s, `🎯 ${nm(s, uid)} sacó ${steps} pero necesita exactamente ${need} para llegar`);
        endTurn(s, ev);
        break;
      }
      const path = [];
      for (let i = 1; i <= steps; i++) path.push(p.pos + i);
      const from = p.pos;
      p.pos = Math.min(FINISH, p.pos + steps);
      ev.push({ t: "move", uid, from, path });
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
      log(s, `🛒 ${nm(s, uid)} compró ${b.icon} ${b.name}`);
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
