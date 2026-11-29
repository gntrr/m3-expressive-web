import { createRef } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToString } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { Checkbox, type CheckboxProps } from './index.js';

if (false) {
  const props: CheckboxProps = { checked: false, onCheckedChange: () => {} };
  // @ts-expect-error Binary only.
  const mixed: CheckboxProps = { ...props, indeterminate: true };
  // @ts-expect-error Native checked owns the state.
  const aria: CheckboxProps = { ...props, 'aria-checked': 'mixed' };
  // @ts-expect-error No uncontrolled state.
  const uncontrolled: CheckboxProps = { ...props, defaultChecked: true };
  // @ts-expect-error The native type is component-owned.
  const type: CheckboxProps = { ...props, type: 'radio' };
  void [mixed, aria, uncontrolled, type];
}

describe('Checkbox', () => {
  it('forwards safe props and ref and reports the original native change once', () => {
    const ref = createRef<HTMLInputElement>();
    const onCheckedChange = vi.fn();
    const { container } = render(<label>Updates<Checkbox checked={false} className="extra" data-testid="native" id="updates" name="updates" onCheckedChange={onCheckedChange} ref={ref} style={{ color: 'red' }} /></label>);
    const input = screen.getByRole('checkbox', { name: 'Updates' });
    expect(input).toBe(ref.current);
    expect(input).toHaveAttribute('type', 'checkbox');
    expect(input).not.toHaveAttribute('role');
    expect(input).not.toHaveAttribute('aria-checked');
    expect(input).toHaveClass('extra');
    expect(input).toHaveStyle({ color: 'rgb(255, 0, 0)' });
    expect(container.querySelector('.md-checkbox')).not.toHaveAttribute('tabindex');
    expect(container.querySelector('.md-checkbox__visual')).toHaveAttribute('aria-hidden', 'true');
    expect(container.querySelector('path')).toHaveAttribute('d', 'M4.5 9 L7.2 11.7 L13.5 5.4');
    fireEvent.click(input);
    expect(onCheckedChange).toHaveBeenCalledTimes(1);
    expect(onCheckedChange.mock.calls[0]?.[0]).toBe(true);
    expect(onCheckedChange.mock.calls[0]?.[1].target).toBe(input);
    expect(input).not.toBeChecked();
  });

  it('preserves native validity, external form association and disabled fieldsets', async () => {
    const change = vi.fn();
    const { container, rerender } = render(<><form id="form" /><Checkbox checked={false} form="form" id="agree" name="agree" onCheckedChange={change} required /><label htmlFor="agree">Agree</label><fieldset disabled><Checkbox aria-label="Unavailable" checked name="disabled" onCheckedChange={change} /></fieldset></>);
    const form = container.querySelector('form')!;
    expect(form.checkValidity()).toBe(false);
    expect(new FormData(form).has('agree')).toBe(false);
    await userEvent.click(screen.getByRole('checkbox', { name: 'Unavailable' }));
    expect(change).not.toHaveBeenCalled();
    rerender(<><form id="form" /><Checkbox checked form="form" id="agree" name="agree" onCheckedChange={change} required /><label htmlFor="agree">Agree</label></>);
    expect(form.checkValidity()).toBe(true);
    expect(new FormData(form).get('agree')).toBe('on');
    expect(renderToString(<Checkbox aria-label="Server" checked onCheckedChange={change} />)).toContain('checked=""');
  });
});
