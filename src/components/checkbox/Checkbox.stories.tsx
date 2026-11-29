import { useState, type CSSProperties } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import { createMaterialColorScheme } from '../../foundation/color/generator.js';
import { toMaterialColorCssVariables, toMaterialStateCssVariables } from '../../foundation/index.js';
import { Checkbox } from './Checkbox.js';
import './checkbox.css';

async function checkDisabledColors(canvasElement: HTMLElement) {
  const canvas = within(canvasElement);
  for (const [label, checked] of [['Disabled off', false], ['Disabled on', true]] as const) {
    const control = canvas.getByRole('checkbox', { name: label });
    const visual = control.nextElementSibling as HTMLElement;
    const box = visual.querySelector('.md-checkbox__box') as HTMLElement;
    const probe = document.createElement('span');
    probe.style.color = 'color-mix(in srgb, var(--md-sys-color-on-surface) 38%, transparent)';
    visual.appendChild(probe);
    await expect(checked ? getComputedStyle(box).backgroundColor : getComputedStyle(box).borderTopColor).toBe(getComputedStyle(probe).color);
    probe.remove();
  }
}

function Example({ dark = false, rtl = false }: { dark?: boolean; rtl?: boolean }) {
  const [checked, setChecked] = useState(false);
  const style = { ...toMaterialColorCssVariables(createMaterialColorScheme({ seed: '#6750A4', variant: 'tonalSpot', contrastLevel: 0, mode: dark ? 'dark' : 'light' })), ...toMaterialStateCssVariables(), background: 'var(--md-sys-color-surface)', color: 'var(--md-sys-color-on-surface)', padding: 24 } as CSSProperties;
  return <div dir={rtl ? 'rtl' : 'ltr'} style={style}>
    <p>Binary only. The 40px target reserves space; a label may enlarge it toward Material's 48dp touch guidance. Mixed state is not supported.</p>
    <form aria-label="Preferences"><fieldset><legend>Preferences</legend>
      <label><Checkbox checked={checked} name="updates" required onCheckedChange={setChecked} />Receive updates with a long label that can reflow</label>
      <Checkbox checked id="checkbox-explicit" onCheckedChange={() => {}} /><label htmlFor="checkbox-explicit">Explicit label</label>
      <Checkbox aria-label="Independent checkbox" checked={false} onCheckedChange={() => {}} />
      <label><Checkbox checked={false} disabled onCheckedChange={() => {}} />Disabled off</label>
      <label><Checkbox checked disabled onCheckedChange={() => {}} />Disabled on</label>
    </fieldset><fieldset disabled><legend>Unavailable</legend><label><Checkbox checked={false} onCheckedChange={() => {}} />Inherited disabled</label></fieldset></form>
  </div>;
}
const meta = { title: 'Components/Checkbox', tags: ['autodocs'] } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;
export const Controlled: Story = {
  render: () => <Example />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await checkDisabledColors(canvasElement);
    const control = canvas.getByRole('checkbox', { name: /Receive updates/ });
    const form = control.closest('form')!;
    const box = control.nextElementSibling!.querySelector('.md-checkbox__box')!;
    await expect(form.checkValidity()).toBe(false);
    await expect(control.getBoundingClientRect().width).toBe(40);
    await expect(box.getBoundingClientRect().width).toBe(18);
    await expect(getComputedStyle(box).borderRadius).toBe('2px');
    await expect(getComputedStyle(box).borderTopWidth).toBe('2px');
    await userEvent.click(control);
    await expect(control).toBeChecked();
    await expect(form.checkValidity()).toBe(true);
    await expect(new FormData(form).get('updates')).toBe('on');
    control.focus();
    await userEvent.keyboard(' ');
    await expect(control).not.toBeChecked();
    await expect(canvas.getByRole('checkbox', { name: 'Inherited disabled' })).toBeDisabled();
  },
};
export const DarkRtl: Story = { render: () => <Example dark rtl />, play: async ({ canvasElement }) => { await checkDisabledColors(canvasElement); } };
