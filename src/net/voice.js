// Chat de voz entre jugadores (WebRTC, de teléfono a teléfono).
// Escuchar y hablar son cosas separadas: puedes oír a los demás con tu micrófono apagado.
import { backend } from "./backend.js";
import { iceServers } from "../config.js";

const peers = new Map(); // uid -> {pc, audio, sender, cands, ready}
const mutedPeers = new Set();
let joined = false, micStream = null, micOn = false, speakerOn = true;
let unsubSig = null, unsubRoom = null, myUid = null, roomCode = null;
const listeners = new Set();
function emit() { listeners.forEach((f) => f()); }
const micTrack = () => (micStream && micOn ? micStream.getAudioTracks()[0] : null);

function setupTransceiver(entry) {
  const pc = entry.pc;
  let tr = pc.getTransceivers().find((t) => t.receiver && t.receiver.track && t.receiver.track.kind === "audio");
  if (!tr) tr = pc.addTransceiver("audio", { direction: "sendrecv" });
  try { tr.direction = "sendrecv"; } catch {}
  entry.sender = tr.sender;
  entry.sender.replaceTrack(micTrack()).catch(() => {});
}

function ensurePeer(other, initiator) {
  if (peers.has(other)) return peers.get(other);
  const pc = new RTCPeerConnection({ iceServers });
  const audio = document.createElement("audio");
  audio.autoplay = true; audio.setAttribute("playsinline", ""); audio.style.display = "none";
  audio.muted = !speakerOn || mutedPeers.has(other);
  document.body.appendChild(audio);
  const entry = { pc, audio, sender: null, cands: [], ready: false };
  peers.set(other, entry);
  pc.onicecandidate = (e) => { if (e.candidate) backend.sendSignal(roomCode, myUid, other, { type: "cand", cand: e.candidate.toJSON() }); };
  pc.ontrack = (e) => {
    audio.srcObject = e.streams[0] || new MediaStream([e.track]);
    const tryPlay = () => audio.play().catch(() => setTimeout(tryPlay, 800));
    tryPlay(); emit();
  };
  pc.onconnectionstatechange = () => { if (["failed", "closed"].includes(pc.connectionState)) closePeer(other); emit(); };
  if (initiator) {
    setupTransceiver(entry);
    pc.createOffer().then((o) => pc.setLocalDescription(o).then(() => backend.sendSignal(roomCode, myUid, other, { type: "offer", sdp: o.sdp }))).catch(() => {});
  }
  return entry;
}

function closePeer(uid) {
  const p = peers.get(uid);
  if (!p) return;
  try { p.pc.close(); } catch {}
  p.audio.srcObject = null; p.audio.remove();
  peers.delete(uid);
  emit();
}

async function flush(p) {
  p.ready = true;
  const list = p.cands; p.cands = [];
  for (const c of list) await p.pc.addIceCandidate(c).catch(() => {});
}
let chain = Promise.resolve();
function onSignal(from, msg) { chain = chain.then(() => handle(from, msg)).catch(() => {}); }
async function handle(from, msg) {
  if (!joined) return;
  try {
    if (msg.type === "offer") {
      if (peers.has(from)) closePeer(from);
      const p = ensurePeer(from, false);
      await p.pc.setRemoteDescription({ type: "offer", sdp: msg.sdp });
      setupTransceiver(p);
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
  get active() { return joined; },
  get micOn() { return micOn; },
  get speakerOn() { return speakerOn; },
  get muted() { return !micOn; },
  peerCount() { return [...peers.values()].filter((p) => p.pc.connectionState === "connected").length; },
  onChange(f) { listeners.add(f); return () => listeners.delete(f); },
  // conectarse para escuchar (no pide micrófono)
  async join(code, uid) {
    if (joined && roomCode === code) return;
    if (joined) this.leave();
    if (!window.RTCPeerConnection) return;
    joined = true; myUid = uid; roomCode = code;
    unsubSig = backend.onSignal(code, uid, onSignal);
    await backend.updatePlayer(code, uid, { voice: true }).catch(() => {});
    unsubRoom = backend.watchRoom(code, (room) => {
      if (!room || !joined) return;
      const ps = room.players || {};
      for (const other in ps) {
        if (other === uid || ps[other].bot) continue;
        if (ps[other].voice && ps[other].online !== false && !peers.has(other) && uid < other) ensurePeer(other, true);
        if (!ps[other].voice && peers.has(other)) closePeer(other);
      }
    });
    emit();
  },
  // encender / apagar MI micrófono
  async setMic(on, code, uid) {
    if (on) {
      if (!joined) await this.join(code, uid);
      if (!micStream) {
        if (!navigator.mediaDevices) throw new Error("Este teléfono no permite usar el micrófono");
        try { micStream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, video: false }); }
        catch { throw new Error("Necesito permiso del micrófono"); }
      }
      micOn = true;
      micStream.getAudioTracks().forEach((t) => (t.enabled = true));
    } else {
      micOn = false;
      if (micStream) { micStream.getTracks().forEach((t) => t.stop()); micStream = null; }
    }
    for (const p of peers.values()) if (p.sender) p.sender.replaceTrack(micTrack()).catch(() => {});
    emit();
  },
  // escuchar / silenciar a los demás
  isPeerMuted(uid) { return mutedPeers.has(uid); },
  setPeerMuted(uid, on) {
    on ? mutedPeers.add(uid) : mutedPeers.delete(uid);
    const p = peers.get(uid);
    if (p) { p.audio.muted = !speakerOn || on; if (!p.audio.muted) p.audio.play().catch(() => {}); }
  },
  setSpeaker(on) {
    speakerOn = on;
    for (const [u, p] of peers) { p.audio.muted = !on || mutedPeers.has(u); if (on) p.audio.play().catch(() => {}); }
    emit();
  },
  async toggle(code, uid) { await this.setMic(!micOn, code, uid); },
  setMuted(m) { this.setMic(!m, roomCode, myUid).catch(() => {}); },
  leave() {
    if (!joined) return;
    for (const other of [...peers.keys()]) { backend.sendSignal(roomCode, myUid, other, { type: "bye" }); closePeer(other); }
    if (micStream) { micStream.getTracks().forEach((t) => t.stop()); micStream = null; }
    micOn = false; joined = false;
    unsubSig && unsubSig(); unsubRoom && unsubRoom();
    backend.updatePlayer(roomCode, myUid, { voice: false }).catch(() => {});
    emit();
  },
  resume() { for (const p of peers.values()) if (p.audio.srcObject && p.audio.paused && speakerOn) p.audio.play().catch(() => {}); },
};
window.__voiceResume = () => voice.resume();
