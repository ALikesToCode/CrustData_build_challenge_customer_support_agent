'use client';

import { Wiki } from '@/components/Wiki';
import Sidebar from '@/components/Sidebar';
import { useState } from 'react';

export default function DocsPage() {
  const [apiKey, setApiKey] = useState('');

  return (
    <>
      <Sidebar apiKey={apiKey} setApiKey={setApiKey} />
      <main className="flex-1 overflow-auto">
        <Wiki className="container mx-auto py-8" />
      </main>
    </>
  );
} 