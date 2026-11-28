import { createRef } from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { Radio } from './Radio.js';
import type { RadioProps } from './Radio.js';

if (false) {
  const valid: RadioProps = { checked: false, name: 'group', value: 'one', onCheckedChange: () => {} };
  // @ts-expect-error Native radio type is component-owned.
  const badType: RadioProps = { ...valid, type: 'checkbox' };
  // @ts-expect-error Controlled radios cannot specify defaultChecked.
  const uncontrolled: RadioProps = { ...valid, defaultChecked: true };
  // @ts-expect-error Native checked semantics cannot be overridden with ARIA.
  const badAria: RadioProps = { ...valid, 'aria-checked': true };
  void [badType, uncontrolled, badAria];
}

describe('Radio', () => {
  it('forwards native props and ref to a controlled native input', () => {
    const ref = createRef<HTMLInputElement>();
    const onCheckedChange = vi.fn();
    const { container } = render(<label>Choice<Radio checked={false} className="custom" data-testid="input" id="choice" name="group" onCheckedChange={onCheckedChange} ref={ref} required style={{ color: 'red' }} value="one" /></label>);
    const input = screen.getByRole('radio', { name: 'Choice' });
    expect(input).toBe(ref.current);
    expect(input).toHaveAttribute('type', 'radio');
    expect(input).toHaveClass('custom');
    expect(input).toHaveStyle({ color: 'rgb(255, 0, 0)' });
    expect(input).not.toBeChecked();
    expect(container.firstElementChild?.firstElementChild).not.toHaveAttribute('role');
    expect(container.querySelector('.md-radio__visual')).toHaveAttribute('aria-hidden', 'true');
    fireEvent.click(input);
    expect(onCheckedChange).toHaveBeenCalledTimes(1);
    expect(onCheckedChange.mock.calls[0]?.[0]).toBe(true);
    expect(onCheckedChange.mock.calls[0]?.[1].target).toBe(input);
    expect(input).not.toBeChecked();
  });

  it('resolves explicit labels, disabled controls, and server markup', () => {
    const change = vi.fn();
    render(<><Radio checked disabled id="disabled-radio" name="test" onCheckedChange={change} value="yes" /><label htmlFor="disabled-radio">Disabled</label></>);
    const input = screen.getByRole('radio', { name: 'Disabled' });
    expect(input).toBeChecked();
    expect(input).toBeDisabled();
    fireEvent.click(input);
    expect(change).not.toHaveBeenCalled();
    expect(renderToString(<Radio aria-label="Server" checked name="server" onCheckedChange={change} value="one" />)).toContain('checked=""');
  });

  it('rejects blank group names and values', () => {
    expect(() => render(<Radio checked={false} name=" " value="one" onCheckedChange={() => {}} />)).toThrow(/non-empty/);
    expect(() => render(<Radio checked={false} name="group" value=" " onCheckedChange={() => {}} />)).toThrow(/non-empty/);
  });

  it('preserves native form and disabled fieldset behavior', () => {
    const change = vi.fn();
    const { container } = render(<form><fieldset disabled><Radio aria-label="Unavailable" checked name="disabled" value="yes" onCheckedChange={change} /></fieldset><Radio aria-label="Selected" checked name="choice" value="one" required onCheckedChange={change} /><Radio aria-label="Other" checked={false} name="choice" value="two" onCheckedChange={change} /></form>);
    expect(screen.getByRole('radio', { name: 'Unavailable' })).toBeDisabled();
    const form = container.querySelector('form')!;
    expect(new FormData(form).get('choice')).toBe('one');
    expect(new FormData(form).has('disabled')).toBe(false);
    expect(form.checkValidity()).toBe(true);
  });
});
