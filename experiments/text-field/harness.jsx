import React, { useState } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';

function Field({ id = 'field', label = 'Account', variant = 'outlined', type = 'text',
  value, defaultValue, onChange, disabled, readOnly, error, placeholder, form }) {
  return <div className={'field ' + variant} data-error={error || undefined}>
    <div className="control">
      <input id={id} type={type} value={value} defaultValue={defaultValue}
        onChange={onChange} disabled={disabled} readOnly={readOnly} form={form}
        name="account" placeholder={placeholder ?? ' '} autoComplete="email"
        aria-invalid={error || undefined} aria-describedby="help external" />
      <label htmlFor={id}>{label}</label>
      {variant === 'outlined' && <fieldset aria-hidden="true" className="outline"><legend><span>{label}</span></legend></fieldset>}
    </div>
    <div id="help">{error ? 'Check the value.' : 'Supporting information.'}</div>
    <div id="external">External description.</div>
  </div>;
}
function App({ controlled = false, initial = '', ...props }) {
  const [value, setValue] = useState(initial);
  window.probeSet = setValue;
  const onChange = e => { window.probeEvents.push([e.type, e.target.value]); if (controlled) setValue(e.target.value); };
  return <form id="form" onReset={() => { if (controlled) setValue(initial); }}>
    <Field {...props} {...(controlled ? { value, onChange } : { defaultValue: initial, onChange })} />
    <button type="reset">Reset</button>
  </form>;
}
let root;
window.probeEvents = [];
window.mount = options => {
  if (root) root.unmount();
  document.querySelector('#root').innerHTML = '';
  root = createRoot(document.querySelector('#root'));
  root.render(<App {...options} />);
};
window.markup = options => renderToString(<App {...options} />);
window.unmountProbe = () => { if (root) root.unmount(); root = undefined; };
window.hydrate = options => { root = hydrateRoot(document.querySelector('#root'), <App {...options} />); };
