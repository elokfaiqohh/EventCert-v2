import type { ButtonHTMLAttributes, PropsWithChildren } from 'react';

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md';
  icon?: React.ReactNode;
};

export function Button({ children, variant = 'primary', size = 'md', icon, className = '', ...props }: PropsWithChildren<ButtonProps>) {
  return (
    <button className={`button button-${variant} button-${size} ${className}`} {...props}>
      {icon}{children}
    </button>
  );
}
