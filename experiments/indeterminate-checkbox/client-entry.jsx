'use client';

import React, { useLayoutEffect, useRef } from 'react';

// Isolated packaging probe, not production API.
export function ClientProbe({ checked, indeterminate, onChange }) {
  const input = useRef(null);
  useLayoutEffect(() => { if (input.current) input.current.indeterminate = indeterminate; }, [indeterminate]);
  return <input ref={input} type="checkbox" checked={checked} onChange={onChange} />;
}
