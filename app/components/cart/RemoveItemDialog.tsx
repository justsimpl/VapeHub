import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogHeader,
  AlertDialogTitle,
} from '~/components/ui/alert-dialog';
import { useState, useEffect } from 'react';
import { toast } from 'sonner';

interface RemoveItemDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  productName: string;
}

export function RemoveItemDialog({
  isOpen,
  onClose,
  onConfirm,
  productName,
}: RemoveItemDialogProps) {
  const [undoTime, setUndoTime] = useState(10);
  const [showUndo, setShowUndo] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setShowUndo(false);
      setUndoTime(10);
    }
  }, [isOpen]);

  const handleConfirm = () => {
    onConfirm();
    setShowUndo(true);
    setUndoTime(10);

    // Toast with undo button
    const toastId = toast.custom((t) => (
      <div className="bg-slate-800 border border-slate-700 text-white px-4 py-3 rounded-lg flex items-center justify-between">
        <span>Item removed. You can undo for {undoTime} seconds</span>
        <button
          onClick={() => {
            toast.dismiss(t);
            setShowUndo(false);
          }}
          className="ml-4 text-cyan-400 hover:text-cyan-300 font-semibold text-sm"
        >
          Undo
        </button>
      </div>
    ), {
      duration: 10000,
    });

    // Start countdown
    const interval = setInterval(() => {
      setUndoTime((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          setShowUndo(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    onClose();
  };

  return (
    <AlertDialog open={isOpen} onOpenChange={onClose}>
      <AlertDialogContent className="border-slate-700 bg-slate-900">
        <AlertDialogHeader>
          <AlertDialogTitle className="text-white">Remove Item</AlertDialogTitle>
          <AlertDialogDescription className="text-slate-400">
            Are you sure you want to remove <span className="text-cyan-400 font-semibold">{productName}</span> from your cart?
          </AlertDialogDescription>
        </AlertDialogHeader>
        <div className="flex justify-end gap-3">
          <AlertDialogCancel className="border-slate-600 text-slate-300 hover:bg-slate-800/50">
            Keep Item
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={handleConfirm}
            className="bg-red-600/20 hover:bg-red-600/30 text-red-400 border border-red-600/50"
          >
            Remove
          </AlertDialogAction>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}
