import { useState } from 'react';
import { Button } from '~/components/ui/button';
import { Card } from '~/components/ui/card';
import { AlertCircle, CheckCircle2, Loader } from 'lucide-react';

interface ConnectionTestProps {
  onTest: () => Promise<{ success: boolean; message: string; error?: string }>;
  isLoading?: boolean;
}

export function ConnectionTest({ onTest, isLoading: externalLoading }: ConnectionTestProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<{
    success: boolean;
    message: string;
    timestamp: Date;
  } | null>(null);

  const handleTest = async () => {
    setIsLoading(true);
    setResult(null);

    try {
      const response = await onTest();
      setResult({
        success: response.success,
        message: response.message || response.error || 'Test failed',
        timestamp: new Date(),
      });
    } catch (error: any) {
      setResult({
        success: false,
        message: error.message || 'Connection test failed',
        timestamp: new Date(),
      });
    } finally {
      setIsLoading(false);
    }
  };

  const isTestLoading = isLoading || externalLoading;

  return (
    <div className="space-y-4">
      <Button
        onClick={handleTest}
        disabled={isTestLoading}
        className="w-full bg-cyan-600 hover:bg-cyan-500 text-white"
      >
        {isTestLoading ? (
          <>
            <Loader className="w-4 h-4 mr-2 animate-spin" />
            Testing Connection...
          </>
        ) : (
          'Test Connection'
        )}
      </Button>

      {result && (
        <Card
          className={`p-4 border-2 ${
            result.success
              ? 'bg-green-500/10 border-green-500/30'
              : 'bg-red-500/10 border-red-500/30'
          }`}
        >
          <div className="flex gap-3 items-start">
            {result.success ? (
              <CheckCircle2 className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
            )}
            <div className="flex-1">
              <p
                className={`font-medium ${
                  result.success ? 'text-green-300' : 'text-red-300'
                }`}
              >
                {result.success ? 'Connection Successful' : 'Connection Failed'}
              </p>
              <p className="text-sm text-slate-300 mt-1">{result.message}</p>
              <p className="text-xs text-slate-500 mt-2">
                {result.timestamp.toLocaleTimeString()}
              </p>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}
