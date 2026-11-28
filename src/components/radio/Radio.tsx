import type { ChangeEvent, ComponentPropsWithoutRef, Ref } from 'react';

export type RadioProps = Omit<ComponentPropsWithoutRef<'input'>,
  | 'type' | 'children' | 'checked' | 'defaultChecked' | 'onChange'
  | 'role' | 'aria-checked' | 'aria-disabled' | 'ref'
  | 'accept' | 'alt' | 'capture' | 'src' | 'formAction' | 'formEncType'
  | 'formMethod' | 'formNoValidate' | 'formTarget' | 'height' | 'width'
  | 'multiple' | 'min' | 'max' | 'step' | 'pattern' | 'placeholder'
  | 'readOnly'
> & {
  checked: boolean;
  name: string;
  value: string;
  onCheckedChange: (checked: boolean, event: ChangeEvent<HTMLInputElement>) => void;
  ref?: Ref<HTMLInputElement>;
};

/** Controlled native radio; its owner coordinates all members of the group. */
export function Radio({ checked, name, value, onCheckedChange, className, ref, ...props }: RadioProps) {
  const viteEnvironment = (import.meta as ImportMeta & { env?: { DEV?: boolean } }).env;
  const runtimeProcess = (globalThis as typeof globalThis & { process?: { env?: Record<string, string | undefined> } }).process;
  const nodeEnvironment = runtimeProcess?.env?.['NODE_ENV'];
  if ((viteEnvironment?.DEV === true || nodeEnvironment === 'development' || nodeEnvironment === 'test') && (!name?.trim() || !value?.trim())) {
    throw new Error('Radio requires a non-empty name and value.');
  }
  return (
    <span className="md-radio">
      <input
        {...props}
        aria-checked={undefined}
        aria-disabled={undefined}
        checked={checked}
        className={className ? `md-radio__input ${className}` : 'md-radio__input'}
        defaultChecked={undefined}
        name={name}
        onChange={(event) => onCheckedChange(event.currentTarget.checked, event)}
        ref={ref}
        role={undefined}
        type="radio"
        value={value}
      />
      <span aria-hidden="true" className="md-radio__visual">
        <span className="md-radio__indicator"><span className="md-radio__dot" /></span>
      </span>
    </span>
  );
}
