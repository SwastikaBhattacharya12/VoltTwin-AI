import * as React from 'react';
import { cn } from '@/lib/utils';

// Simple Slot implementation without @radix-ui/react-slot dependency
interface SlotProps extends React.HTMLAttributes<HTMLElement> {
  children?: React.ReactNode;
}

const Slot = React.forwardRef<HTMLElement, SlotProps>(
  ({ children, ...props }, ref) => {
    if (React.isValidElement(children)) {
      return React.cloneElement(children, {
        ...props,
        ref: ref as React.Ref<HTMLElement>,
        className: cn(
          (props as { className?: string }).className,
          (children.props as { className?: string }).className
        ),
      } as React.HTMLAttributes<HTMLElement>);
    }
    return null;
  }
);
Slot.displayName = 'Slot';

export { Slot };

