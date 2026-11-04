import assert from 'node:assert/strict';
import test from 'node:test';
import {
  chooseVideo2xScaleFactor,
  didVideo2xStepSucceed,
  VIDEO2X_OUTPUT_LINE_SEPARATOR,
} from '../src/lib/video2x-output-rules.ts';

test('scale factor never rounds a whole multiplier up', () => {
  assert.equal(chooseVideo2xScaleFactor(2), 2);
  assert.equal(chooseVideo2xScaleFactor(3), 3);
  assert.equal(chooseVideo2xScaleFactor(4), 4);
  assert.equal(chooseVideo2xScaleFactor(1.5), 2);
  assert.equal(chooseVideo2xScaleFactor(2.5), 3);
  assert.equal(chooseVideo2xScaleFactor(3.2), 4);
});

test('a crash only counts as success after the output was written', () => {
  assert.equal(didVideo2xStepSucceed(0, false), true);
  assert.equal(didVideo2xStepSucceed(3221225477, true), true);
  assert.equal(didVideo2xStepSucceed(139, true), true);
  assert.equal(didVideo2xStepSucceed(3221225477, false), false);
  assert.equal(didVideo2xStepSucceed(139, false), false);
  assert.equal(didVideo2xStepSucceed(1, true), false);
});

test('progress lines separated by carriage returns are split', () => {
  const chunk = 'frame=3/120 (2.50%)\r\x1b[Kframe=9/120 (7.50%)\r\nOutput written to: a.mkv\n';
  assert.equal(chunk.split(VIDEO2X_OUTPUT_LINE_SEPARATOR).filter(Boolean).length, 3);
});
