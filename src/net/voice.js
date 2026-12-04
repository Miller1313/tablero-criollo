// Chat de voz entre jugadores (WebRTC, de teléfono a teléfono).
// Firebase solo se usa para que los teléfonos se "presenten"; el audio va directo.
import { backend } from "./backend.js";
import { iceServers } from "../config.js";

const peers = new Map(); // uid -> {pc, audio}
let stream = null, unsubSig = null, unsubRoom = null, myUid = null, roomCode = null;
const listeners = new Set();

function emit() { listeners.forEach((f) => f()); }

async function ensurePeer(other, initiator) {
  if (peers.has(other)) return peers.get(other);
  const pc = new RTCPeerConnection({ iceServers });
  // el <audio> va dentro de la página: algunos teléfonos no reproducen audio "suelto"
  const audio = document.createElement("audio");
  audio.autoplay = true; audio.setAttribute("playsinline", "");
  audio.style.display = "none";
  document.body.appendChild(audio);
  const entry = { pc, audio, speaking: false, cands: [], ready: false };
  peers.set(other, entry);
  stream.getTracks().forEach((t) => pc.addTrack(t, stream));
  pc.onicecandidate = (e) => { if (e.candidate) backend.sendSignal(roomCode, myUid, other, { type: "cand", cand: e.candidate.toJSON() }); };
  pc.ontrack = (e) => {
    audio.srcObject = e.streams[0] || new MediaStream([e.track]);
    const tryPlay = () => audio.play().catch(() => setTimeout(tryPlay, 800));
    tryPlay();
    emit();
  };
  pc.onconnectionstatechange = () => {
    if (["failed", "closed"].includes(pc.connectionState)) { closePeer(other); }
    emit();
  };
  pc.oniceconnectionstatechange = () => { if (pc.iceConnectionState === "failed") { try { pc.restartIce(); } catch {} } };
  if (initiator) {
    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    backend.sendSignal(roomCode, myUid, other, { type: "offer", sdp: offer.sdp });
  }
  return entry;
}

function closePeer(uid) {
  const p = peers.get(uid);
  if (!p) return;
  try { p.pc.close(); } catch {}
  p.audio.srcObject = null;
  p.audio.remove();
  peers.delete(uid);
  emit();
}

// Los "candidatos" (rutas de conexión) pueden llegar antes que la oferta/respuesta:
// se guardan y se aplican cuando la conexión está lista (antes se perdían y la voz no conectaba).
async function flush(p) {
  p.ready = true;
  const list = p.cands; p.cands = [];
  for (const c of list) await p.pc.addIceCandidate(c).catch(() => {});
}
let chain = Promise.resolve();
function onSignal(from, msg) { chain = chain.then(() => handle(from, msg)).catch(() => {}); }
async function handle(from, msg) {
  if (!stream) return;
  try {
    if (msg.type === "offer") {
      if (peers.has(from)) closePeer(from);
      const p = await ensurePeer(from, false);
      await p.pc.setRemoteDescription({ type: "offer", sdp: msg.sdp });
      const ans = await p.pc.createAnswer();
      await p.pc.setLocalDescription(ans);
      backend.sendSignal(roomCode, myUid, from, { type: "answer", sdp: ans.sdp });
      await flush(p);
    } else if (msg.type === "answer") {
      const p = peers.get(from);
      if (p && p.pc.signalingState === "have-local-offer") { await p.pc.setRemoteDescription({ type: "answer", sdp: msg.sdp }); await flush(p); }
    } else if (msg.type === "cand") {
      const p = peers.get(from);
      if (!p) return;
      if (p.ready) await p.pc.addIceCandidate(msg.cand).catch(() => {});
      else p.cands.push(msg.cand);
    } else if (msg.type === "bye") closePeer(from);
  } catch (e) { console.warn("voz", e); }
}

export const voice = {
  get active() { return !!stream; },
  get muted() { return stream ? !stream.getAudioTracks()[0].enabled : false; },
  peerCount() { return [...peers.values()].filter((p) => p.pc.connectionState === "connected").length; },
  onChange(f) { listeners.add(f); return () => listeners.delete(f); },
  async join(code, uid) {
    if (stream) return;
    if (!navigator.mediaDevices || !window.RTCPeerConnection) throw new Error("Este teléfono no permite chat de voz");
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, video: false });
    } catch { throw new Error("Necesito permiso del micrófono para la voz"); }
    myUid = uid; roomCode = code;
    unsubSig = backend.onSignal(code, uid, onSignal);
    await backend.updatePlayer(code, uid, { voice: true });
    unsubRoom = backend.watchRoom(code, (room) => {
      if (!room || !stream) return;
      const ps = room.players || {};
      for (const other in ps) {
        if (other === uid) continue;
        if (ps[other].voice && ps[other].online !== false && !peers.has(other) && uid < other) ensurePeer(other, true).catch(() => {});
        if (!ps[other].voice && peers.has(other)) closePeer(other);
      }
    });
    emit();
  },
  leave() {
    if (!stream) return;
    for (const other of [...peers.keys()]) { backend.sendSignal(roomCode, myUid, other, { type: "bye" }); closePeer(other); }
    stream.getTracks().forEach((t) => t.stop());
    stream = null;
    unsubSig && unsubSig(); unsubRoom && unsubRoom();
    backend.updatePlayer(roomCode, myUid, { voice: false }).catch(() => {});
    emit();
  },
  async toggle(code, uid) { if (stream) this.leave(); else await this.join(code, uid); },
  setMuted(m) { if (stream) stream.getAudioTracks().forEach((t) => (t.enabled = !m)); emit(); },
  // reintenta reproducir el audio de los demás (se llama al tocar la pantalla)
  resume() { for (const p of peers.values()) if (p.audio.srcObject && p.audio.paused) p.audio.play().catch(() => {}); },
};

window.__voiceResume = () => voice.resume();
