/** Tiny signal so the hero can play its entrance right as the intro loader lifts. */
let done = false;
export const INTRO_EVENT = "ris:intro-done";
export function markIntroDone() {
  done = true;
  window.dispatchEvent(new Event(INTRO_EVENT));
}
export function isIntroDone() {
  return done;
}
