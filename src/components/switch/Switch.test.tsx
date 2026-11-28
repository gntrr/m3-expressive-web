import { createRef } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToString } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { Switch, type SwitchProps } from './index.js';

if (false) {
  const props: SwitchProps = { checked: false, onCheckedChange: () => {} };
  // @ts-expect-error type is owned by the component
  const invalidType: SwitchProps = { ...props, type: 'radio' };
  // @ts-expect-error no uncontrolled state
  const invalidDefault: SwitchProps = { ...props, defaultChecked: true };
  // @ts-expect-error native checked is the only state source
  const invalidAria: SwitchProps = { ...props, 'aria-checked': true };
  void [invalidType, invalidDefault, invalidAria];
}

describe('Switch', () => {
  it('routes ref, props, and original change event to the native input', () => {
    const ref = createRef<HTMLInputElement>();
    const onCheckedChange = vi.fn();
    const { container } = render(<label>Notifications<Switch checked={false} className="custom" data-testid="native" id="test" name="notify" onCheckedChange={onCheckedChange} ref={ref} style={{ color: 'red' }} value="yes" /></label>);
    const input = screen.getByRole('switch', { name: 'Notifications' });
    expect(input).toBe(ref.current);
    expect(input).toHaveAttribute('type', 'checkbox');
    expect(input).not.toHaveAttribute('aria-checked');
    expect(input).toHaveClass('custom');
    expect(input).toHaveStyle({ color: 'rgb(255, 0, 0)' });
    expect(container.querySelector('.md-switch__visual')).toHaveAttribute('aria-hidden', 'true');
    expect(container.querySelector('.md-switch')).not.toHaveAttribute('role');
    fireEvent.click(input);
    expect(onCheckedChange).toHaveBeenCalledTimes(1);
    expect(onCheckedChange.mock.calls[0]?.[0]).toBe(true);
    expect(onCheckedChange.mock.calls[0]?.[1].target).toBe(input);
    expect(input).not.toBeChecked();
  });

  it('renders only the current decorative icon and serializes checked SSR state', () => {
    const { rerender, container } = render(<Switch aria-label="Status" checked={false} onCheckedChange={() => {}} checkedIcon={<svg data-testid="on" />} uncheckedIcon={<svg data-testid="off" />} />);
    expect(screen.getByTestId('off')).toBeInTheDocument();
    expect(screen.queryByTestId('on')).not.toBeInTheDocument();
    expect(container.querySelector('.md-switch__visual')).toHaveAttribute('data-has-icon', 'true');
    rerender(<Switch aria-label="Status" checked onCheckedChange={() => {}} checkedIcon={<svg data-testid="on" />} />);
    expect(screen.getByTestId('on')).toBeInTheDocument();
    expect(renderToString(<Switch aria-label="Server" checked onCheckedChange={() => {}} />)).toContain('checked=""');
  });

  it('uses native labels, disabled fieldsets, form value and validity', async () => {
    const onCheckedChange = vi.fn();
    const { container } = render(<form><Switch checked id="allow" name="permission" onCheckedChange={onCheckedChange} required /><label htmlFor="allow">Allow</label><fieldset disabled><Switch aria-label="Disabled" checked name="disabled" onCheckedChange={onCheckedChange} /></fieldset></form>);
    const input = screen.getByRole('switch', { name: 'Allow' });
    expect(input).toBeChecked();
    expect(screen.getByRole('switch', { name: 'Disabled' })).toBeDisabled();
    const form = container.querySelector('form')!;
    expect(form.checkValidity()).toBe(true);
    expect(new FormData(form).get('permission')).toBe('on');
    expect(new FormData(form).has('disabled')).toBe(false);
    await userEvent.click(screen.getByRole('switch', { name: 'Disabled' }));
    expect(onCheckedChange).not.toHaveBeenCalled();
  });
});
