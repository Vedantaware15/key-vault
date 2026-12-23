// Adapted from the shadcn/ui Radix Button, Input and Dialog component patterns (MIT).
import React from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { Slot } from '@radix-ui/react-slot';
import { cva } from 'class-variance-authority';
import { clsx } from 'clsx';
import { X } from 'lucide-react';

const buttonVariants = cva('button', {
  variants: { variant: { default: 'primary', outline: 'outline', ghost: 'ghost', danger: 'danger' }, size: { default: '', icon: 'icon-only' } },
  defaultVariants: { variant: 'default', size: 'default' },
});

export function Button({ className, variant, size, asChild = false, type = 'button', ...props }) {
  const Comp = asChild ? Slot : 'button';
  return <Comp {...(!asChild && { type })} data-slot="button" className={clsx(buttonVariants({ variant, size }), className)} {...props} />;
}

export function Input({ className, ...props }) {
  return <input data-slot="input" className={clsx('input', className)} {...props} />;
}

export const Dialog = DialogPrimitive.Root;
export const DialogTrigger = DialogPrimitive.Trigger;
export const DialogTitle = DialogPrimitive.Title;
export const DialogDescription = DialogPrimitive.Description;
export const DialogClose = DialogPrimitive.Close;
export function DialogContent({ children, busy = false, ...props }) {
  return <DialogPrimitive.Portal>
    <DialogPrimitive.Overlay className="dialog-backdrop" />
    <DialogPrimitive.Content className="dialog-content" onEscapeKeyDown={e => busy && e.preventDefault()} onPointerDownOutside={e => busy && e.preventDefault()} {...props}>
      {children}
      <DialogClose asChild><Button className="dialog-close" variant="ghost" size="icon" aria-label="Close dialog" disabled={busy}><X size={18} /></Button></DialogClose>
    </DialogPrimitive.Content>
  </DialogPrimitive.Portal>;
}
