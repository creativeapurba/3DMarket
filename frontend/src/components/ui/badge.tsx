import * as React from 'react';
import { cn } from '@/lib/utils';

const Badge = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div
      ref={ref}
      className={cn(
        'inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold bg-gradient-to-r from-cyan-500 to-teal-500 text-white shadow-md',
        className
      )}
      {...props}
    />
  )
);
Badge.displayName = 'Badge';

export { Badge };