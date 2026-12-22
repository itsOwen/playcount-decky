import { useState, CSSProperties, ReactNode } from 'react';
import { Focusable } from '@decky/ui';

interface ChoiceButtonProps {
  role: 'radio' | 'tab';
  label?: string;
  isSelected: boolean;
  onSelect: () => void;
  // Choose this option as soon as the controller reaches it, without pressing A
  selectOnFocus?: boolean;
  getStyle: (isSelected: boolean, isFocused: boolean) => CSSProperties;
  children: ReactNode | ((isFocused: boolean) => ReactNode);
}

/**
 * One option of a group, usable with mouse, touch and controller
 */
export const ChoiceButton = ({ role, label, isSelected, onSelect, selectOnFocus, getStyle, children }: ChoiceButtonProps) => {
  const [isFocused, setFocused] = useState(false);

  return (
    <Focusable
      role={role}
      aria-label={label}
      {...(role === 'tab' ? { 'aria-selected': isSelected } : { 'aria-checked': isSelected })}
      noFocusRing
      preferredFocus={isSelected}
      onActivate={onSelect}
      onClick={onSelect}
      onGamepadFocus={() => {
        setFocused(true);
        if (selectOnFocus) onSelect();
      }}
      onGamepadBlur={() => setFocused(false)}
      style={{ cursor: 'pointer', ...getStyle(isSelected, isFocused) }}
    >
      {typeof children === 'function' ? children(isFocused) : children}
    </Focusable>
  );
};
