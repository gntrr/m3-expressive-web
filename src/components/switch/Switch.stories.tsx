import { useState, type CSSProperties } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import { createMaterialColorScheme } from '../../foundation/color/generator.js';
import { toMaterialColorCssVariables, toMaterialShapeCssVariables, toMaterialStateCssVariables } from '../../foundation/index.js';
import { Switch } from './Switch.js';
import './switch.css';

function Icon() { return <svg viewBox="0 0 16 16"><path d="M3 8l3 3 7-7" fill="none" stroke="currentColor" strokeWidth="2" /></svg>; }
async function checkDisabledColors(canvasElement: HTMLElement) {
  const canvas = within(canvasElement);
  for (const [label, checked] of [['Disabled off', false], ['Disabled on', true]] as const) {
    const input = canvas.getByRole('switch', { name: label });
    const visual = input.nextElementSibling as HTMLElement;
    const track = visual.querySelector('.md-switch__track') as HTMLElement;
    const thumb = visual.querySelector('.md-switch__thumb') as HTMLElement;
    const probe = document.createElement('span');
    probe.style.backgroundColor = `color-mix(in srgb, var(--md-sys-color-${checked ? 'on-surface' : 'surface-container-highest'}) 12%, var(--md-sys-color-surface))`;
    visual.appendChild(probe);
    await expect(getComputedStyle(track).backgroundColor).toBe(getComputedStyle(probe).backgroundColor);
    probe.style.backgroundColor = checked ? 'var(--md-sys-color-surface)' : 'color-mix(in srgb, var(--md-sys-color-on-surface) 38%, var(--md-sys-color-surface))';
    await expect(getComputedStyle(thumb).backgroundColor).toBe(getComputedStyle(probe).backgroundColor);
    probe.remove();
  }
}
function Example({ dark = false, rtl = false }: { dark?: boolean; rtl?: boolean }) {
  const [checked, setChecked] = useState(false);
  const styles = { ...toMaterialColorCssVariables(createMaterialColorScheme({ seed: '#6750A4', variant: 'tonalSpot', contrastLevel: 0, mode: dark ? 'dark' : 'light' })), ...toMaterialShapeCssVariables(), ...toMaterialStateCssVariables(), background: 'var(--md-sys-color-surface)', color: 'var(--md-sys-color-on-surface)', padding: 24 } as CSSProperties;
  return <div dir={rtl ? 'rtl' : 'ltr'} style={styles}>
    <p>The 52×32px track sits in a real 60×40px target. Labels can enlarge the touch target without overlap.</p>
    <form aria-label="Preferences"><fieldset><legend>Preferences</legend>
      <label><Switch checked={checked} name="notifications" required checkedIcon={<Icon />} uncheckedIcon={<Icon />} onCheckedChange={setChecked} />Notifications</label>
      <Switch aria-label="Independent switch" checked={false} onCheckedChange={() => {}} />
      <Switch checked id="switch-explicit" onCheckedChange={() => {}} /><label htmlFor="switch-explicit">Explicit label</label>
      <label><Switch checked={false} disabled onCheckedChange={() => {}} />Disabled off</label>
      <label><Switch checked disabled checkedIcon={<Icon />} onCheckedChange={() => {}} />Disabled on</label>
    </fieldset><fieldset disabled><legend>Unavailable</legend><label><Switch checked={false} onCheckedChange={() => {}} />Inherited disabled</label></fieldset></form>
  </div>;
}
const meta = { title: 'Components/Switch', tags: ['autodocs'] } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;
export const Controlled: Story = {
  render: () => <Example />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await checkDisabledColors(canvasElement);
    const control = canvas.getByRole('switch', { name: 'Notifications' });
    const form = control.closest('form')!;
    await expect(form.checkValidity()).toBe(false);
    await expect(control.getBoundingClientRect().width).toBe(60);
    const visual = control.nextElementSibling as HTMLElement;
    const track = visual.querySelector('.md-switch__track') as HTMLElement;
    const thumb = visual.querySelector('.md-switch__thumb') as HTMLElement;
    await expect(track.getBoundingClientRect().width).toBe(52);
    await expect(track.getBoundingClientRect().height).toBe(32);
    await expect(thumb.getBoundingClientRect().width).toBe(24);
    const plain = canvas.getByRole('switch', { name: 'Independent switch' });
    await expect(plain.nextElementSibling!.querySelector('.md-switch__thumb')!.getBoundingClientRect().width).toBe(16);
    await userEvent.click(control);
    await expect(control).toBeChecked();
    await expect(new FormData(form).get('notifications')).toBe('on');
    await expect(form.checkValidity()).toBe(true);
    control.focus();
    await userEvent.keyboard(' ');
    await expect(control).not.toBeChecked();
    await expect(canvas.getByRole('switch', { name: 'Inherited disabled' })).toBeDisabled();
    await userEvent.click(canvas.getByText('Explicit label'));
  },
};
export const DarkRtl: Story = {
  render: () => <Example dark rtl />,
  play: async ({ canvasElement }) => {
    await checkDisabledColors(canvasElement);
    const control = within(canvasElement).getByRole('switch', { name: 'Notifications' });
    const visual = control.nextElementSibling as HTMLElement;
    const track = visual.querySelector('.md-switch__track') as HTMLElement;
    const thumb = visual.querySelector('.md-switch__thumb') as HTMLElement;
    await expect(thumb.getBoundingClientRect().left).toBeGreaterThan(track.getBoundingClientRect().left + 20);
    await userEvent.click(control);
    await expect(thumb.getBoundingClientRect().left).toBeLessThan(track.getBoundingClientRect().left + 10);
  },
};
