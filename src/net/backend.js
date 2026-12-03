import { firebaseConfig } from "../config.js";
import { local } from "./local.js";

export let backend = local;
export const isLocalMode = () => backend.name === "local";

export async function initBackend() {
  const forceLocal = /[?&]local\b/.test(location.search);
  if (firebaseConfig.apiKey && firebaseConfig.databaseURL && !forceLocal) {
    const { firebase } = await import("./firebase.js");
    backend = firebase;
  }
  await backend.init();
  return backend;
}
