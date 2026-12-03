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
  const audio = new Audio();
  audio.autoplay = true;
  const entry = { pc, audio, speaking: false };
  peers.set(other, entry);
  stream.getTracks().forEach((t) => pc.addTrack(t, stream));
  pc.onicecandidate = (e) => { if (e.candidate) backend.sendSignal(roomCode, myUid, other, { type: "cand", cand: e.candidate.toJSON() }); };
  pc.ontrack = (e) => { audio.srcObject = e.streams[0]; audio.play().catch(() => {}); emit(); };
  pc.onconnectionstatechange = () => {
    if (["failed", "closed"].includes(pc.connectionState)) { closePeer(other); }
    emit();
  };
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
  peers.delete(uid);
  emit();
}

async function onSignal(from, msg) {
  if (!stream) return;
  try {
    if (msg.type === "offer") {
      const { pc } = await ensurePeer(from, false);
      await pc.setRemoteDescription({ type: "offer", sdp: msg.sdp });
      const ans = await pc.createAnswer();
      await pc.setLocalDescription(ans);
      backend.sendSignal(roomCode, myUid, from, { type: "answer", sdp: ans.sdp });
    } else if (msg.type === "answer") {
      const p = peers.get(from);
      if (p) await p.pc.setRemoteDescription({ type: "answer", sdp: msg.sdp });
    } else if (msg.type === "cand") {
      const p = peers.get(from);
      if (p) await p.pc.addIceCandidate(msg.cand).catch(() => {});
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
        if (ps[other].voice && !peers.has(other) && uid < other) ensurePeer(other, true);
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
};
