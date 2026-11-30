import React, { useLayoutEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { Checkbox } from '../../src/components/checkbox/Checkbox';
import { Radio } from '../../src/components/radio/Radio';
import { Switch } from '../../src/components/switch/Switch';
import { SingleSelectSegmentedButtonGroup } from '../../src/components/segmented-button/SingleSelectSegmentedButtonGroup';
import { MultiSelectSegmentedButtonGroup } from '../../src/components/segmented-button/MultiSelectSegmentedButtonGroup';

const state = window.phase2 = { options: {}, log: [], committed: false, callbacks: 0, root: null };
function stamp(stage, event) {
  const el = document.querySelector('input');
  state.log.push({ stage, checked: el?.checked, mixed: el?.indeterminate, committed: state.committed,
    callbacks: state.callbacks, trusted: event?.isTrusted, prevented: event?.defaultPrevented, phase: event?.eventPhase });
}
function Harness() {
  const o = state.options;
  const [checked, setChecked] = useState(false);
  const node = useRef(null);
  const committed = useRef({ checked: false, mixed: true });
  useLayoutEffect(() => {
    state.committed = checked;
    committed.current = { checked, mixed: !checked };
    if (o.kind === 'mixed' && node.current) node.current.indeterminate = !checked;
    stamp('layout');
  }, [checked]);
  const change = (next, event) => {
    state.callbacks++;
    stamp('synthetic-change', event?.nativeEvent);
    const update = () => { if (o.accept) setChecked(next); };
    if (o.flush) flushSync(update); else update();
    stamp('consumer-update', event?.nativeEvent);
    const element = node.current;
    if (o.kind === 'mixed' && element) element.indeterminate = committed.current.mixed;
    if (o.candidate === 'microtask') queueMicrotask(() => { stamp('microtask-before'); if (node.current === element && element) { element.checked = committed.current.checked; if (o.kind === 'mixed') element.indeterminate = committed.current.mixed; } stamp('microtask-after'); });
    if (o.candidate === 'task') setTimeout(() => { stamp('task-before'); if (node.current === element && element) { element.checked = committed.current.checked; if (o.kind === 'mixed') element.indeterminate = committed.current.mixed; } stamp('task-after'); }, 0);
    stamp('handler-end', event?.nativeEvent);
  };
  const common = { name: 'probe', value: 'yes', 'aria-label': 'Probe', ref: node, onInput: e => stamp('react-input', e.nativeEvent) };
  const raw = { ...common, checked, onChange: e => change(e.currentTarget.checked, e) };
  const segments = [{ value: 'a', label: 'Alpha' }, { value: 'b', label: 'Beta' }];
  let control;
  if (o.kind === 'checkbox' || o.kind === 'mixed') control = <input {...raw} type="checkbox" />;
  if (o.kind === 'radio') control = <input {...raw} type="radio" />;
  if (o.kind === 'switch') control = <input {...raw} type="checkbox" role="switch" />;
  if (o.kind === 'lib-checkbox') control = <Checkbox {...common} checked={checked} onCheckedChange={change} />;
  if (o.kind === 'lib-radio') control = <Radio {...common} checked={checked} onCheckedChange={change} />;
  if (o.kind === 'lib-switch') control = <Switch {...common} checked={checked} onCheckedChange={change} />;
  if (o.kind === 'single') control = <SingleSelectSegmentedButtonGroup name="probe" legend="Probe" segments={segments} value={checked ? 'a' : 'b'} onValueChange={v => change(v === 'a')} />;
  if (o.kind === 'multi') control = <MultiSelectSegmentedButtonGroup name="probe" legend="Probe" segments={segments} value={checked ? ['a'] : []} onValueChange={v => change(v.includes('a'))} />;
  return <form id="form" onReset={e => { if (o.reset === 'cancel') e.preventDefault(); if (o.reset === 'controlled') setChecked(false); }} onClickCapture={e => { stamp('react-capture', e.nativeEvent); if (o.cancel === 'capture') e.preventDefault(); }} onClick={e => { stamp('react-bubble', e.nativeEvent); if (o.cancel === 'bubble') e.preventDefault(); }}>
    <label id="wrap">Wrap {control}</label><label id="explicit" htmlFor="raw-input">Explicit</label>
    <button type="reset">Reset</button>
  </form>;
}
window.mountPhase2 = options => {
  if (state.root) state.root.unmount();
  state.options = options; state.log = []; state.callbacks = 0; state.committed = false;
  state.root = createRoot(document.getElementById('root'));
  flushSync(() => state.root.render(<Harness />));
  const form = document.querySelector('#form');
  const input = document.querySelector('input');
  input.id = 'raw-input';
  for (const type of ['click', 'input', 'change']) {
    form.addEventListener(type, e => { stamp('native-capture-' + type, e); if (type === 'click') { queueMicrotask(() => stamp('capture-microtask', e)); requestAnimationFrame(() => stamp('raf', e)); } }, true);
    input.addEventListener(type, e => stamp('native-target-' + type, e));
    form.addEventListener(type, e => stamp('native-bubble-' + type, e));
  }
  stamp('before');
};
window.snapshotPhase2 = () => {
  const input = document.querySelector('input');
  return { checked: input?.checked, mixed: input?.indeterminate, committed: state.committed, callbacks: state.callbacks,
    form: input ? new FormData(input.form).getAll('probe') : [], valid: input?.validity.valid, log: state.log };
};
