import { useState, type CSSProperties } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import { createMaterialColorScheme } from '../../foundation/color/generator.js';
import { toMaterialColorCssVariables, toMaterialStateCssVariables } from '../../foundation/index.js';
import { Radio } from './Radio.js';
import './radio.css';

function Example({ dark = false, rtl = false }: { dark?: boolean; rtl?: boolean }) {
  const [value, setValue] = useState('email');
  const styles = { ...toMaterialColorCssVariables(createMaterialColorScheme({ seed: '#6750A4', variant: 'tonalSpot', contrastLevel: 0, mode: dark ? 'dark' : 'light' })), ...toMaterialStateCssVariables(), background: 'var(--md-sys-color-surface)', color: 'var(--md-sys-color-on-surface)', padding: 24 } as CSSProperties;
  return <div dir={rtl ? 'rtl' : 'ltr'} style={styles}>
    <p>The 40px target reserves layout space; applications should consider Material's 48dp touch guidance. Focus, hover and pressed feedback are immediate.</p>
    <form>
      <fieldset><legend>Notification</legend>
        <label><Radio checked={value === 'email'} name="notification" value="email" required onCheckedChange={() => setValue('email')} />Email notification with a long label that can wrap in a narrow container</label>
        <Radio checked={value === 'sms'} id="radio-sms" name="notification" value="sms" onCheckedChange={() => setValue('sms')} /><label htmlFor="radio-sms">SMS notification</label>
        <label><Radio checked={false} disabled name="notification" value="disabled" onCheckedChange={() => {}} />Disabled</label>
      </fieldset>
      <fieldset disabled><legend>Unavailable option</legend><label><Radio checked name="unavailable" value="yes" onCheckedChange={() => {}} />Disabled checked</label></fieldset>
      <Radio aria-label="Independent option" checked={false} name="independent" value="one" onCheckedChange={() => {}} />
      <output>{value}</output>
    </form>
  </div>;
}
const meta = { title: 'Components/Radio', tags: ['autodocs'] } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;
export const Controlled: Story = {
  render: () => <Example />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const email = canvas.getByRole('radio', { name: /Email notification/ });
    const sms = canvas.getByRole('radio', { name: 'SMS notification' });
    await expect(email).toBeChecked();
    await userEvent.click(sms);
    await expect(sms).toBeChecked();
    await expect(email).not.toBeChecked();
    await expect(new FormData(sms.closest('form')!).get('notification')).toBe('sms');
    await expect(sms.getBoundingClientRect().width).toBe(40);
    await expect(canvas.getByRole('radio', { name: 'Disabled checked' })).toBeDisabled();
    await expect(sms.closest('form')!.checkValidity()).toBe(true);
    sms.focus();
    await userEvent.keyboard('{ArrowLeft}');
    await expect(email).toBeChecked();
    await userEvent.keyboard('{ArrowRight}');
    await expect(sms).toBeChecked();
    await userEvent.keyboard(' ');
    await expect(sms).toBeChecked();
  },
};
export const DarkRtl: Story = { render: () => <Example dark rtl /> };
