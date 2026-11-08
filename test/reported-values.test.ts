'use strict';

import test from 'node:test';
import assert from 'node:assert';
import ReportedValues from '../lib/ReportedValues';

// The zone device reports each setpoint change to Homey, and an integration
// mirroring the device (seen with Homey's Matter bridge) can send it straight
// back as a set. These pin what counts as that echo, and that a real request
// is never mistaken for one.

test('a reported value coming back is an echo, once', () => {
  const reported = new ReportedValues(5000);
  reported.reported(16, 1000);

  assert.equal(reported.takeEcho(16, 2000), true);
  assert.equal(reported.takeEcho(16, 2500), false,
    'the second 16 is a request: only one report was made');
});

test('a value that was not reported is a request', () => {
  const reported = new ReportedValues(5000);
  reported.reported(21, 1000);

  assert.equal(reported.takeEcho(23, 2000), false);
  assert.equal(reported.takeEcho(21, 2000), true, 'the 21 report is still waiting');
});

test('an echo too late to be one is a request', () => {
  const reported = new ReportedValues(5000);
  reported.reported(22, 1000);

  assert.equal(reported.takeEcho(22, 7000), false);
});

test('each of several reports is matched by its own echo', () => {
  // Two writes landing close together are both reported, and both come back.
  // Treated as requests, the late one rewrites the value the unit just left;
  // dropped, the last write stands.
  const reported = new ReportedValues(5000);
  reported.reported(21, 0);
  reported.reported(23, 2000);

  assert.equal(reported.takeEcho(21, 1000), true);
  assert.equal(reported.takeEcho(23, 3000), true);
});
