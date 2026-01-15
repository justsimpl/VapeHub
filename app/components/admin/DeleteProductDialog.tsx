import { useState } from 'react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogHeader,
  AlertDialogTitle,
} from '~/components/ui/alert-dialog';
import { AlertTriangle } from 'lucide-react';

interface DeleteProductDialogProps {
  open: boolean;
  productName: string;
  onConfirm: () => Promise<void>;
  onCancel: () => void;
}

export function DeleteProductDialog({
  open,
  productName,
  onConfirm,
  onCancel,
}: DeleteProductDialogProps) {
  const [isLoading, setIsLoading] = useState(false);

  const handleConfirm = async () => {
    setIsLoading(true);
    try {
      await onConfirm();
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={(isOpen) => !isOpen && onCancel()}>
      <AlertDialogContent className="border-slate-700 bg-slate-900">
        <AlertDialogHeader>
          <div className="flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 text-red-500" />
            <AlertDialogTitle className="text-white">Delete Product</AlertDialogTitle>
          </div>
          <AlertDialogDescription className="text-slate-400 mt-2">
            Are you sure you want to delete <span className="font-semibold text-white">"{productName}"</span>?
            This action cannot be undone. All associated images and data will be permanently removed.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="flex gap-3 justify-end mt-4">
          <AlertDialogCancel
            disabled={isLoading}
            className="border-slate-600 text-slate-300 hover:bg-slate-700"
          >
            Cancel
          </AlertDialogCancel>
          <AlertDialogAction
            disabled={isLoading}
            onClick={handleConfirm}
            className="bg-red-600 hover:bg-red-500 text-white"
          >
            {isLoading ? 'Deleting...' : 'Delete'}
          </AlertDialogAction>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}
