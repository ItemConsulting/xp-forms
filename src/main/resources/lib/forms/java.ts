/**
 * The few Java calls the forms application makes from its scripts, for what Nashorn does not have: a random UUID (there
 * is no `crypto`) and a pause (there are no timers). This is the only module that uses Nashorn's `Java.type`, so the
 * functions that decide can stay pure, and the tests map this module to a stub.
 */

type JavaUuid = { randomUUID(): { toString(): string } };
type JavaThread = { sleep(ms: number): void };

/** Nashorn's bridge to Java classes, typed with only the classes used here */
declare const Java: {
  type(name: "java.util.UUID"): JavaUuid;
  type(name: "java.lang.Thread"): JavaThread;
};

/** A new random UUID, such as "3f0c8f2e-6a1d-4c39-9d43-2b7f4c1e8a90" */
export function newUuid(): string {
  return Java.type("java.util.UUID").randomUUID().toString();
}

/** Pauses the request's own thread. Other requests are served by other threads. */
export function sleep(ms: number): void {
  Java.type("java.lang.Thread").sleep(ms);
}
