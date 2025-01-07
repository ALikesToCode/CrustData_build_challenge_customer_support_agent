"use client"

import { useState, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';

interface ApiKeyInputProps {
  onApiKeyChange: (apiKey: string) => void;
}

export function ApiKeyInput({ onApiKeyChange }: ApiKeyInputProps) {
  const [apiKey, setApiKey] = useState('');
  const [showKey, setShowKey] = useState(false);

  // Load saved API key from localStorage
  useEffect(() => {
    const savedKey = localStorage.getItem('crustdata_api_key');
    if (savedKey) {
      setApiKey(savedKey);
      onApiKeyChange(savedKey);
    }
  }, [onApiKeyChange]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    localStorage.setItem('crustdata_api_key', apiKey);
    onApiKeyChange(apiKey);
  };

  const handleClear = () => {
    setApiKey('');
    localStorage.removeItem('crustdata_api_key');
    onApiKeyChange('');
  };

  return (
    <div className="space-y-4 p-4 bg-card rounded-lg border">
      <h3 className="text-lg font-semibold text-foreground">Crustdata API Key (Optional)</h3>
      
      <form onSubmit={handleSubmit} className="space-y-2">
        <div className="flex gap-2">
          <Input
            type={showKey ? 'text' : 'password'}
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder="Enter your Crustdata API key"
            className="flex-1"
          />
          <Button
            type="button"
            variant="outline"
            onClick={() => setShowKey(!showKey)}
          >
            {showKey ? 'Hide' : 'Show'}
          </Button>
        </div>

        <div className="flex gap-2">
          <Button
            type="submit"
            className="flex-1"
          >
            Save API Key
          </Button>
          {apiKey && (
            <Button
              type="button"
              variant="destructive"
              onClick={handleClear}
            >
              Clear
            </Button>
          )}
        </div>
      </form>

      <p className="text-sm text-muted-foreground mt-2">
        Your API key is stored securely in your browser and is only used to make requests to the Crustdata API.
      </p>
    </div>
  );
} 