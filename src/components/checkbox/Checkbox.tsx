import type { ChangeEvent, ComponentPropsWithoutRef, Ref } from 'react';

/** Binary, controlled checkbox props. Mixed state is not supported. */
export type CheckboxProps = Omit<ComponentPropsWithoutRef<'input'>,
  | 'type' | 'children' | 'checked' | 'defaultChecked' | 'onChange'
  | 'role' | 'aria-checked' | 'aria-disabled' | 'ref'
  | 'accept' | 'alt' | 'capture' | 'src' | 'formAction' | 'formEncType'
  | 'formMethod' | 'formNoValidate' | 'formTarget' | 'height' | 'width'
  | 'multiple' | 'min' | 'max' | 'step' | 'pattern' | 'placeholder' | 'readOnly'
> & {
  checked: boolean;
  onCheckedChange: (checked: boolean, event: ChangeEvent<HTMLInputElement>) => void;
  ref?: Ref<HTMLInputElement>;
};

/** A binary controlled native checkbox. Consumers provide its accessible name. */
export function Checkbox({ checked, onCheckedChange, className, ref, ...props }: CheckboxProps) {
  return (
    <span className="md-checkbox">
      <input
        {...props}
        aria-checked={undefined}
        aria-disabled={undefined}
        checked={checked}
        className={className ? `md-checkbox__input ${className}` : 'md-checkbox__input'}
        defaultChecked={undefined}
        onChange={(event) => onCheckedChange(event.currentTarget.checked, event)}
        ref={ref}
        role={undefined}
        type="checkbox"
      />
      <span aria-hidden="true" className="md-checkbox__visual">
        <span className="md-checkbox__box">
          <svg className="md-checkbox__mark" viewBox="0 0 18 18" focusable="false">
            <path d="M4.5 9 L7.2 11.7 L13.5 5.4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square" />
          </svg>
        </span>
      </span>
    </span>
  );
}
