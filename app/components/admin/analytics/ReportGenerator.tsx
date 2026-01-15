import { useState } from 'react';
import { Download, FileText, Loader2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '~/components/ui/card';
import { Button } from '~/components/ui/button';

interface ReportGeneratorProps {
  onGenerateReport: (options: ReportOptions) => Promise<any>;
  isLoading?: boolean;
}

export interface ReportOptions {
  startDate?: Date;
  endDate?: Date;
  reportType: 'activity' | 'sales' | 'products';
  format: 'csv';
}

export function ReportGenerator({ onGenerateReport, isLoading = false }: ReportGeneratorProps) {
  const [options, setOptions] = useState<ReportOptions>({
    reportType: 'activity',
    format: 'csv',
  });
  const [generating, setGenerating] = useState(false);

  const handleGenerateReport = async () => {
    setGenerating(true);
    try {
      const result = await onGenerateReport(options);
      if (result) {
        // Generate CSV download
        generateAndDownloadCSV(result);
      }
    } finally {
      setGenerating(false);
    }
  };

  const generateAndDownloadCSV = (data: any) => {
    if (!data.csvData || data.csvData.length === 0) {
      alert('No data to export');
      return;
    }

    // Get headers from first object
    const headers = Object.keys(data.csvData[0]);

    // Create CSV content
    const csvContent = [
      headers.join(','),
      ...data.csvData.map((row: any) =>
        headers
          .map((header) => {
            const value = row[header];
            // Escape quotes and wrap in quotes if contains comma
            if (typeof value === 'string' && (value.includes(',') || value.includes('"'))) {
              return `"${value.replace(/"/g, '""')}"`;
            }
            return value;
          })
          .join(',')
      ),
    ].join('\n');

    // Create blob and download
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);

    const filename = `vapehub-${options.reportType}-report-${new Date().toISOString().split('T')[0]}.csv`;
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <Card className="bg-slate-800/50 border-slate-700/50">
      <CardHeader>
        <CardTitle className="text-white flex items-center gap-2">
          <FileText className="w-5 h-5 text-cyan-400" />
          Generate Report
        </CardTitle>
        <CardDescription className="text-slate-400">
          Export analytics data in CSV format
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-6">
          {/* Report Type Selection */}
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-3">Report Type</label>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {[
                { value: 'activity', label: 'Activity Log', description: 'User actions and events' },
                { value: 'sales', label: 'Sales Report', description: 'Orders and revenue' },
                { value: 'products', label: 'Product Report', description: 'Performance metrics' },
              ].map((type) => (
                <button
                  key={type.value}
                  onClick={() => setOptions({ ...options, reportType: type.value as any })}
                  className={`p-4 rounded-lg border transition-colors text-left ${
                    options.reportType === type.value
                      ? 'bg-cyan-500/20 border-cyan-500/50'
                      : 'bg-slate-700/30 border-slate-600 hover:bg-slate-700/50'
                  }`}
                >
                  <div className="font-medium text-slate-200">{type.label}</div>
                  <div className="text-xs text-slate-400 mt-1">{type.description}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Date Range */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">Start Date (Optional)</label>
              <input
                type="date"
                value={options.startDate ? options.startDate.toISOString().split('T')[0] : ''}
                onChange={(e) => {
                  const newOptions = { ...options };
                  if (e.target.value) {
                    newOptions.startDate = new Date(e.target.value + 'T00:00:00');
                  } else {
                    delete newOptions.startDate;
                  }
                  setOptions(newOptions);
                }}
                className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-slate-200 placeholder-slate-500 focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">End Date (Optional)</label>
              <input
                type="date"
                value={options.endDate ? options.endDate.toISOString().split('T')[0] : ''}
                onChange={(e) => {
                  const newOptions = { ...options };
                  if (e.target.value) {
                    newOptions.endDate = new Date(e.target.value + 'T23:59:59');
                  } else {
                    delete newOptions.endDate;
                  }
                  setOptions(newOptions);
                }}
                className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-slate-200 placeholder-slate-500 focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500"
              />
            </div>
          </div>

          {/* Format Selection */}
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Format</label>
            <select
              value={options.format}
              disabled
              className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-slate-200 disabled:opacity-50"
            >
              <option value="csv">CSV (.csv)</option>
            </select>
            <p className="text-xs text-slate-500 mt-1">Currently only CSV format is supported</p>
          </div>

          {/* Generate Button */}
          <Button
            onClick={handleGenerateReport}
            disabled={generating || isLoading}
            className="w-full bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-600 hover:to-blue-600 text-white font-medium py-2 rounded-lg flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {generating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Generating...
              </>
            ) : (
              <>
                <Download className="w-4 h-4" />
                Download CSV Report
              </>
            )}
          </Button>

          {/* Info */}
          <div className="bg-slate-700/20 border border-slate-600/50 rounded-lg p-3">
            <p className="text-xs text-slate-400">
              <strong>Note:</strong> The report will include all data matching your selected filters. Large datasets may take a few seconds to generate.
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
