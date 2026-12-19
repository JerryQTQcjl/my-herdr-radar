'use strict';

// Local addition (herdr-board): the `board` agent is pinned to the head of its
// workspace group, and of the flat list, without moving its workspace.

const test = require('node:test');
const assert = require('node:assert/strict');

const { Frame } = require('../lib/frame');

const MIN = 60000;

function frameWith(stamps) {
  const frame = new Frame('test');
  for (const [pane, minutes] of Object.entries(stamps)) frame.lastWorkingAt.set(pane, minutes * MIN);
  return frame;
}

const entry = (pane, workspace, tab, name) => ({ pane, workspace, tab, name, title: name });

test('the board tab sorts first inside its workspace group, however stale', () => {
  const frame = frameWith({ 'a:p1': 500, 'a:p2': 400, 'a:p3': 1 });
  const entries = [
    entry('a:p1', 'a', 'a:t1', 'claude'),
    entry('a:p2', 'a', 'a:t2', 'copilot'),
    entry('a:p3', 'a', 'a:t3', 'board'),
  ];
  const keys = frame.sortKeys(entries, new Map(), new Map());
  const order = frame.displayOrder(entries, 'grouped', keys).map((e) => e.pane);
  assert.deepEqual(order, ['a:p3', 'a:p1', 'a:p2']);
  assert.equal(keys.pinned.has('a:p3'), true);
});

test('pinning does not move the workspace: ws rank still follows real activity', () => {
  const frame = frameWith({ 'a:p1': 100, 'a:p2': 1, 'b:p1': 900 });
  const entries = [
    entry('a:p1', 'a', 'a:t1', 'claude'),
    entry('a:p2', 'a', 'a:t2', 'board'),
    entry('b:p1', 'b', 'b:t1', 'claude'),
  ];
  const keys = frame.sortKeys(entries, new Map(), new Map());
  const order = frame.displayOrder(entries, 'grouped', keys).map((e) => e.pane);
  // b is busier, so b's group stays first; inside a the board leads.
  assert.deepEqual(order, ['b:p1', 'a:p2', 'a:p1']);
});

test('without a board nothing changes', () => {
  const frame = frameWith({ 'a:p1': 5, 'a:p2': 9 });
  const entries = [entry('a:p1', 'a', 'a:t1', 'claude'), entry('a:p2', 'a', 'a:t2', 'codex')];
  const keys = frame.sortKeys(entries, new Map(), new Map());
  assert.equal(keys.pinned.size, 0);
  assert.deepEqual(
    frame.displayOrder(entries, 'grouped', keys).map((e) => e.pane),
    ['a:p2', 'a:p1'],
  );
});
