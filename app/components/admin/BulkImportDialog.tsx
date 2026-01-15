import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '~/components/ui/dialog';
import { Button } from '~/components/ui/button';
import { AlertCircle, CheckCircle, Upload } from 'lucide-react';
import { Textarea } from '~/components/ui/textarea';

interface BulkImportDialogProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (csvData: string) => Promise<void>;
}

const CSV_TEMPLATE = `name,price,salePrice,category,brand,inventory,description,isFeatured,isOnSale,isNewArrival
Vape Device Pro,49.99,39.99,vape-devices,Brand1,50,High performance device,true,true,false
E-Liquid Flavor Pack,15.99,,e-liquids,Brand2,100,Assorted flavors,false,false,true`;

export function BulkImportDialog({ open, onClose, onSubmit }: BulkImportDialogProps) {
  const [csvData, setCsvData] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async () => {
    if (!csvData.trim()) {
      setError('Please paste CSV data');
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      await onSubmit(csvData);
      setSuccess(true);
      setTimeout(() => {
        setCsvData('');
        setSuccess(false);
        onClose();
      }, 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Import failed');
    } finally {
      setIsLoading(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const content = event.target?.result as string;
        setCsvData(content);
      };
      reader.readAsText(file);
    }
  };

  const downloadTemplate = () => {
    const element = document.createElement('a');
    element.setAttribute(
      'href',
      'data:text/csv;charset=utf-8,' + encodeURIComponent(CSV_TEMPLATE)
    );
    element.setAttribute('download', 'products_template.csv');
    element.style.display = 'none';
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="border-slate-700 bg-slate-900 max-w-2xl">
        <DialogHeader>
          <DialogTitle className="text-white">Bulk Import Products</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Instructions */}
          <div className="bg-cyan-500/10 border border-cyan-500/30 rounded-lg p-4">
            <p className="text-sm text-cyan-300">
              Import multiple products via CSV. Each row should contain: name, price, salePrice, category, brand,
              inventory, description, isFeatured, isOnSale, isNewArrival.
            </p>
          </div>

          {/* Success Message */}
          {success && (
            <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-4 flex gap-2">
              <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm text-green-300">Products imported successfully!</p>
              </div>
            </div>
          )}

          {/* Error Message */}
          {error && (
            <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4 flex gap-2">
              <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm text-red-300">{error}</p>
              </div>
            </div>
          )}

          {/* File Upload */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-300">Upload CSV File</label>
            <div className="border-2 border-dashed border-slate-600 rounded-lg p-6 text-center hover:border-slate-500 transition">
              <input
                type="file"
                accept=".csv,.txt"
                onChange={handleFileUpload}
                className="hidden"
                id="csv-upload"
              />
              <label htmlFor="csv-upload" className="cursor-pointer">
                <Upload className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                <p className="text-sm text-slate-400">
                  Click to upload or drag and drop
                </p>
                <p className="text-xs text-slate-500 mt-1">CSV or TXT files</p>
              </label>
            </div>
          </div>

          {/* CSV Data Input */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-300">Or paste CSV data</label>
            <Textarea
              placeholder={CSV_TEMPLATE}
              value={csvData}
              onChange={(e) => setCsvData(e.target.value)}
              className="h-40 bg-slate-800 border-slate-600 text-white font-mono text-sm"
            />
          </div>

          {/* Template Button */}
          <Button
            variant="outline"
            size="sm"
            className="border-slate-600 text-slate-300 hover:bg-slate-700 w-full"
            onClick={downloadTemplate}
          >
            Download CSV Template
          </Button>

          {/* Actions */}
          <div className="flex gap-3 justify-end pt-4">
            <Button
              variant="outline"
              className="border-slate-600 text-slate-300 hover:bg-slate-700"
              onClick={onClose}
              disabled={isLoading}
            >
              Cancel
            </Button>
            <Button
              className="bg-gradient-to-r from-purple-600 to-cyan-600 hover:from-purple-500 hover:to-cyan-500"
              onClick={handleSubmit}
              disabled={isLoading || !csvData.trim()}
            >
              {isLoading ? 'Importing...' : 'Import Products'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
