import type { MetaFunction } from 'react-router';
import { useState } from 'react';
import type { Route } from './+types/admin.integrations.import';
import { callTrpc } from '~/utils/trpc.server';
import { Card } from '~/components/ui/card';
import { Button } from '~/components/ui/button';
import { Input } from '~/components/ui/input';
import { Badge } from '~/components/ui/badge';
import { Upload, CheckCircle2, AlertCircle, Loader } from 'lucide-react';

export const meta: MetaFunction = () => {
  return [
    { title: 'Product Import - VapeHub Admin' },
    { name: 'description', content: 'Import product data from external sources' },
  ];
};

export async function loader({ request }: Route.LoaderArgs) {
  const caller = await callTrpc(request);
  const { user, isSignedIn } = await caller.auth.me();

  if (!isSignedIn || !user || user.role !== 'admin') {
    throw new Error('Unauthorized');
  }

  const history = await caller.integrations.getImportHistory({});
  return { history };
}

export default function ProductImportPage({ loaderData }: Route.ComponentProps) {
  const { history } = loaderData;
  const [sourceUrl, setSourceUrl] = useState('');
  const [isImporting, setIsImporting] = useState(false);
  const [selectedSchedule, setSelectedSchedule] = useState<'manual' | 'daily' | 'weekly'>('manual');

  const handleStartImport = async () => {
    if (!sourceUrl) {
      alert('Please enter a source URL');
      return;
    }

    setIsImporting(true);

    try {
      const response = await fetch('/api/trpc/integrations.startImport', {
        method: 'POST',
        body: JSON.stringify({
          sourceUrl,
        }),
      });

      if (response.ok) {
        setSourceUrl('');
        window.location.reload();
      }
    } finally {
      setIsImporting(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'bg-green-500/10 text-green-400 border-green-500/30';
      case 'failed':
        return 'bg-red-500/10 text-red-400 border-red-500/30';
      case 'processing':
        return 'bg-blue-500/10 text-blue-400 border-blue-500/30';
      default:
        return 'bg-amber-500/10 text-amber-400 border-amber-500/30';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircle2 className="w-4 h-4" />;
      case 'failed':
        return <AlertCircle className="w-4 h-4" />;
      case 'processing':
        return <Loader className="w-4 h-4 animate-spin" />;
      default:
        return <AlertCircle className="w-4 h-4" />;
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-bold text-white">Product Data Import</h2>
        <p className="text-slate-400 mt-2">Import and sync product data from external sources</p>
      </div>

      <div className="grid lg:grid-cols-3 gap-8">
        {/* Import Form */}
        <div className="lg:col-span-2 space-y-6">
          <Card className="bg-slate-800/50 border-slate-700/50 p-6">
            <h3 className="text-lg font-semibold text-white mb-4">Import Source</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-200 mb-2">
                  Source URL (CSV, JSON, or API)
                </label>
                <Input
                  type="url"
                  value={sourceUrl}
                  onChange={(e) => setSourceUrl(e.target.value)}
                  placeholder="https://api.example.com/products.csv"
                  className="bg-slate-800 border-slate-700 text-slate-100"
                />
                <p className="text-xs text-slate-500 mt-2">
                  Supports CSV, JSON, or direct API endpoints with product data
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-200 mb-2">
                  Import Schedule
                </label>
                <select
                  value={selectedSchedule}
                  onChange={(e) => setSelectedSchedule(e.target.value as any)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-slate-100"
                >
                  <option value="manual">Manual</option>
                  <option value="daily">Daily</option>
                  <option value="weekly">Weekly</option>
                </select>
              </div>

              <div className="pt-4 flex gap-2">
                <Button
                  onClick={handleStartImport}
                  disabled={isImporting || !sourceUrl}
                  className="bg-cyan-600 hover:bg-cyan-500 text-white"
                >
                  {isImporting ? (
                    <>
                      <Loader className="w-4 h-4 mr-2 animate-spin" />
                      Importing...
                    </>
                  ) : (
                    <>
                      <Upload className="w-4 h-4 mr-2" />
                      Start Import
                    </>
                  )}
                </Button>
              </div>
            </div>
          </Card>

          {/* File Format Guide */}
          <Card className="bg-slate-800/50 border-slate-700/50 p-6">
            <h3 className="text-lg font-semibold text-white mb-4">Supported Formats</h3>
            <div className="space-y-3 text-sm">
              <div className="bg-slate-700/50 p-3 rounded">
                <h4 className="font-medium text-white mb-2">CSV Format</h4>
                <code className="text-xs text-slate-300 break-all">
                  sku,name,description,price,stock,category
                </code>
              </div>

              <div className="bg-slate-700/50 p-3 rounded">
                <h4 className="font-medium text-white mb-2">JSON Format</h4>
                <pre className="text-xs text-slate-300 overflow-auto">
                  {`[{
  "sku": "PROD-001",
  "name": "Product Name",
  "price": 29.99,
  "stock": 100
}]`}
                </pre>
              </div>
            </div>
          </Card>
        </div>

        {/* Info */}
        <div className="space-y-6">
          <Card className="bg-slate-800/50 border-slate-700/50 p-6">
            <h3 className="text-lg font-semibold text-white mb-4">Import Guidelines</h3>
            <ul className="space-y-2 text-sm text-slate-400 list-disc list-inside">
              <li>Required fields: sku, name, price</li>
              <li>Optional: description, category, images, stock</li>
              <li>Maximum 5000 products per import</li>
              <li>File size limit: 50MB</li>
              <li>Processing time: ~1-5 minutes</li>
            </ul>
          </Card>
        </div>
      </div>

      {/* Import History */}
      <div>
        <h2 className="text-xl font-semibold text-white mb-4">Recent Imports</h2>
        {history.imports.length === 0 ? (
          <Card className="bg-slate-800/50 border-slate-700/50 p-6 text-center">
            <p className="text-slate-400">No imports yet</p>
          </Card>
        ) : (
          <div className="space-y-3">
            {history.imports.map((imp) => (
              <Card
                key={imp.id}
                className="bg-slate-800/50 border-slate-700/50 p-4 hover:border-slate-700 transition-colors"
              >
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      {getStatusIcon(imp.status)}
                      <h4 className="font-medium text-white">{imp.sourceUrl}</h4>
                      <Badge
                        variant="outline"
                        className={getStatusColor(imp.status)}
                      >
                        {imp.status}
                      </Badge>
                    </div>
                    <div className="flex gap-6 text-sm text-slate-400">
                      <span>Started: {new Date(imp.startedAt).toLocaleString()}</span>
                      {imp.totalRecords && (
                        <span>{imp.totalRecords} records</span>
                      )}
                      {imp.successRecords && (
                        <span className="text-green-400">
                          ✓ {imp.successRecords} imported
                        </span>
                      )}
                      {imp.failureRecords && (
                        <span className="text-red-400">
                          ✗ {imp.failureRecords} failed
                        </span>
                      )}
                    </div>
                    {imp.errorDetails && (
                      <p className="text-sm text-red-400 mt-2">{imp.errorDetails}</p>
                    )}
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
