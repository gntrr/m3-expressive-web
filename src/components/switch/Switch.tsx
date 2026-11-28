import type { ChangeEvent, ComponentPropsWithoutRef, ReactElement, Ref } from 'react';

export type SwitchProps = Omit<ComponentPropsWithoutRef<'input'>,
  | 'type' | 'children' | 'checked' | 'defaultChecked' | 'onChange'
  | 'role' | 'aria-checked' | 'aria-disabled' | 'ref'
  | 'accept' | 'alt' | 'capture' | 'src' | 'formAction' | 'formEncType'
  | 'formMethod' | 'formNoValidate' | 'formTarget' | 'height' | 'width'
  | 'multiple' | 'min' | 'max' | 'step' | 'pattern' | 'placeholder' | 'readOnly'
> & {
  checked: boolean;
  onCheckedChange: (checked: boolean, event: ChangeEvent<HTMLInputElement>) => void;
  checkedIcon?: ReactElement;
  uncheckedIcon?: ReactElement;
  ref?: Ref<HTMLInputElement>;
};

/** A controlled checkbox-backed switch. Its label and state belong to the consumer. */
export function Switch({ checked, onCheckedChange, checkedIcon, uncheckedIcon, className, ref, ...props }: SwitchProps) {
  const icon = checked ? checkedIcon : uncheckedIcon;
  return (
    <span className="md-switch">
      <input
        {...props}
        aria-checked={undefined}
        aria-disabled={undefined}
        checked={checked}
        className={className ? `md-switch__input ${className}` : 'md-switch__input'}
        defaultChecked={undefined}
        onChange={(event) => onCheckedChange(event.currentTarget.checked, event)}
        ref={ref}
        role="switch"
        type="checkbox"
      />
      <span aria-hidden="true" className="md-switch__visual" data-has-icon={icon != null ? 'true' : 'false'}>
        <span className="md-switch__track" />
        <span className="md-switch__layer"><span className="md-switch__thumb">
          {icon != null ? <span className="md-switch__icon">{icon}</span> : null}
        </span></span>
      </span>
    </span>
  );
}
