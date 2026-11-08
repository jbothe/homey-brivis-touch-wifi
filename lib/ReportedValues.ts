'use strict';

// Long enough to cover the echo, which can wait behind a write in flight -
// seen arriving up to five seconds after its report on real hardware. Short
// enough that a press of the same value made a little later is not mistaken
// for one.
const ECHO_WINDOW_MS = 10000;

/**
 * Values the app has reported to a capability, held briefly so that the same
 * value coming straight back as a listener call can be told apart from a
 * request.
 *
 * An integration that mirrors the device can send a reported setpoint back as
 * a set: with a zone on Homey's Matter bridge, a setpoint changed on the wall
 * controller came back to the listener a second after the app reported it. An
 * echo of a value the unit still holds is harmless. One that arrives after the
 * unit has moved on writes the old value back.
 *
 * This only catches a value repeated back. Apple Home went further and kept
 * re-sending values of its own after a burst of presses, which flipped the
 * unit for minutes regardless; the zones are kept off the bridge for that.
 *
 * Each report matches one echo. A value reported twice is expected back twice.
 */
export default class ReportedValues {
  private readonly reports: { value: number; at: number }[] = [];

  private readonly windowMs: number;

  constructor(windowMs = ECHO_WINDOW_MS) {
    this.windowMs = windowMs;
  }

  /** Record that `value` was just reported. */
  reported(value: number, now = Date.now()): void {
    this.expire(now);
    this.reports.push({ value, at: now });
  }

  /**
   * Whether `value` is an echo of a recent report. It is consumed if so, so
   * the same value arriving again is taken as a real request.
   */
  takeEcho(value: number, now = Date.now()): boolean {
    this.expire(now);
    const index = this.reports.findIndex((report) => report.value === value);
    if (index === -1) {
      return false;
    }
    this.reports.splice(index, 1);
    return true;
  }

  private expire(now: number): void {
    while (this.reports.length > 0 && now - this.reports[0].at > this.windowMs) {
      this.reports.shift();
    }
  }
}
