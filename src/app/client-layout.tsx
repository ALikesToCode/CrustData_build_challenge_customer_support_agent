'use client';

import { useEffect, useState } from 'react';

export default function ClientLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Return children on initial render to prevent layout shift
  if (!mounted) {
    return <div className="w-full min-h-full">{children}</div>;
  }

  return (
    <div className="w-full min-h-full">
      {children}
    </div>
  );
} 