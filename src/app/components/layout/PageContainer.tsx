import type { ReactNode } from 'react';

export function PageContainer({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`mx-auto w-full max-w-6xl 2xl:max-w-[1440px] ${className}`.trim()}>
      {children}
    </div>
  );
}
