import React, { StrictMode, useLayoutEffect, useRef, useState } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server.browser';
import { flushSync } from 'react-dom';

// Experiment only: not an implementation or public component.
window.spike = { log: [], options: {}, set: null, root: null, refs: [] };
function Probe() {
  const opts = window.spike.options;
  const [state, set] = useState({ checked: !!opts.checked, mixed: !!opts.mixed });
  const [refMode, setRefMode] = useState('object');
  const node = useRef(null);
  const consumerObject = useRef(null);
  const consumerCallback = useRef(element => {
    window.spike.refs.push(element ? 'consumer-attach' : 'consumer-null');
    return element ? () => window.spike.refs.push('consumer-cleanup') : undefined;
  });
  const committed = useRef(state);
  useLayoutEffect(() => {
    committed.current = state;
    if (node.current) node.current.indeterminate = state.mixed;
    window.spike.log.push(['layout', state.checked, state.mixed]);
  });
  window.spike.set = set;
  window.spike.setRefMode = setRefMode;
  window.spike.consumerObject = consumerObject;
  return <form id="form" onClickCapture={e => { if (opts.cancel === 'capture') e.preventDefault(); }} onClick={e => { if (opts.cancel === 'bubble') e.preventDefault(); }}>
    <label id="wrap">Wrap <input id="input" type="checkbox" name="value" required disabled={opts.disabled} checked={state.checked}
      ref={element => {
        if (!element) return;
        node.current = element;
        element.indeterminate = state.mixed;
        const external = refMode === 'object' ? consumerObject : consumerCallback.current;
        let cleanup;
        if (typeof external === 'function') cleanup = external(element);
        else external.current = element;
        window.spike.refs.push('attach');
        return () => {
          window.spike.refs.push('cleanup');
          if (typeof external === 'function') {
            if (typeof cleanup === 'function') cleanup(); else external(null);
          } else external.current = null;
          if (node.current === element) node.current = null;
        };
      }}
      onChange={event => {
        const element = event.currentTarget;
        const next = element.checked;
        window.spike.log.push(['change', next, element.indeterminate, event.type, event.nativeEvent.type]);
        const apply = () => {
          if (opts.mode === 'clear') set({ checked: next, mixed: false });
          if (opts.mode === 'retain') set({ checked: next, mixed: true });
          if (opts.mode === 'mixed-only') set(s => ({ ...s, mixed: false }));
        };
        if (opts.flush) flushSync(apply); else apply();
        if (opts.strategy !== 'effect-only' && node.current === element) element.indeterminate = committed.current.mixed;
        window.spike.log.push(['restore', element.checked, element.indeterminate]);
      }} />
    </label><label id="explicit" htmlFor="input">Explicit</label><button type="reset">Reset</button>
  </form>;
}
window.mount = options => {
  if (window.spike.root) window.spike.root.unmount();
  window.spike.options = options;
  window.spike.log = [];
  window.spike.refs = [];
  window.spike.root = createRoot(document.getElementById('root'));
  flushSync(() => window.spike.root.render(options.strict ? <StrictMode><Probe /></StrictMode> : <Probe />));
};
window.serverMarkup = options => {
  window.spike.options = options;
  return renderToString(<Probe />);
};
window.hydrateProbe = options => {
  window.spike.options = options;
  window.spike.root = hydrateRoot(document.getElementById('root'), <Probe />);
};
