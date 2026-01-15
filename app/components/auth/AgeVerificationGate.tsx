import { useState } from 'react';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogHeader, AlertDialogTitle } from '~/components/ui/alert-dialog';
import { AlertCircle, Shield } from 'lucide-react';

interface AgeVerificationGateProps {
  onConfirm: () => void;
  isOpen?: boolean;
  onCancel?: () => void;
}

export function AgeVerificationGate({ onConfirm, isOpen = true, onCancel }: AgeVerificationGateProps) {
  const [confirmed, setConfirmed] = useState(false);

  const handleConfirm = () => {
    if (confirmed) {
      onConfirm();
    }
  };

  return (
    <AlertDialog open={isOpen}>
      <AlertDialogContent className="max-w-sm border-border/50 bg-card/95 backdrop-blur">
        <AlertDialogHeader>
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-lg bg-red-500/20 flex items-center justify-center">
              <Shield className="w-6 h-6 text-red-500" />
            </div>
            <AlertDialogTitle>Age Verification Required</AlertDialogTitle>
          </div>
        </AlertDialogHeader>
        <AlertDialogDescription className="space-y-4">
          <div className="flex items-start gap-3 text-sm">
            <AlertCircle className="w-5 h-5 text-amber-500 flex-shrink-0 mt-0.5" />
            <div className="space-y-2">
              <p className="text-foreground font-semibold">
                You must be 21 years of age or older to access this service.
              </p>
              <p className="text-muted-foreground">
                VapeHub sells age-restricted products. By confirming below, you attest that you are 21 years of age or older and will comply with all applicable laws and regulations.
              </p>
            </div>
          </div>

          <div className="bg-slate-500/10 border border-slate-500/20 rounded-lg p-3 text-xs text-muted-foreground space-y-2">
            <p className="font-medium text-foreground">By entering this site, you agree that:</p>
            <ul className="space-y-1 list-disc list-inside">
              <li>You are 21 years of age or older</li>
              <li>You will use these products responsibly</li>
              <li>You comply with local and federal laws</li>
            </ul>
          </div>

          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={confirmed}
              onChange={(e) => setConfirmed(e.target.checked)}
              className="mt-1 h-4 w-4 rounded border-border bg-transparent text-red-600 focus:ring-red-500 focus:ring-offset-0"
            />
            <span className="text-sm text-muted-foreground">
              I confirm I am 21 years of age or older
            </span>
          </label>
        </AlertDialogDescription>

        <div className="flex gap-3 pt-2">
          <AlertDialogCancel onClick={onCancel} className="flex-1">
            Exit
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={handleConfirm}
            disabled={!confirmed}
            className="flex-1 bg-gradient-to-r from-purple-600 to-cyan-600 hover:from-purple-500 hover:to-cyan-500 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            I Confirm
          </AlertDialogAction>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}
