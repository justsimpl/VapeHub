import { useState } from 'react';
import { Input } from '~/components/ui/input';
import { Button } from '~/components/ui/button';
import { Label } from '~/components/ui/label';
import { Eye, EyeOff, Copy, Check } from 'lucide-react';

interface ApiKeyInputProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  isSecretKey?: boolean;
  isMasked?: boolean;
  onValidate?: (value: string) => boolean;
  helperText?: string;
}

export function ApiKeyInput({
  label,
  value,
  onChange,
  placeholder = 'Enter API key...',
  isSecretKey = false,
  isMasked = false,
  onValidate,
  helperText,
}: ApiKeyInputProps) {
  const [showKey, setShowKey] = useState(false);
  const [copied, setCopied] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    onChange(newValue);

    // Validate if validator function provided
    if (onValidate && newValue) {
      const isValid = onValidate(newValue);
      setValidationError(isValid ? null : `Invalid ${label}`);
    } else {
      setValidationError(null);
    }
  };

  const handleCopy = async () => {
    if (value) {
      try {
        await navigator.clipboard.writeText(value);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } catch {
        setValidationError('Failed to copy to clipboard');
      }
    }
  };

  const displayValue = isMasked && !showKey ? '••••••••••••••••' : value;
  const shouldShowRevealToggle = isMasked || isSecretKey;

  return (
    <div className="space-y-2">
      <Label className="text-slate-200">{label}</Label>
      <div className="flex gap-2">
        <div className="flex-1 relative">
          <Input
            type={shouldShowRevealToggle && !showKey ? 'password' : 'text'}
            value={displayValue}
            onChange={handleChange}
            placeholder={placeholder}
            className="bg-slate-800 border-slate-700 text-slate-100 placeholder:text-slate-500 focus:border-cyan-500 focus:ring-cyan-500/20"
          />
        </div>

        {/* Reveal/Hide button */}
        {shouldShowRevealToggle && value && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setShowKey(!showKey)}
            className="border-slate-600 hover:bg-slate-700"
          >
            {showKey ? (
              <EyeOff className="w-4 h-4" />
            ) : (
              <Eye className="w-4 h-4" />
            )}
          </Button>
        )}

        {/* Copy button */}
        {value && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleCopy}
            className="border-slate-600 hover:bg-slate-700"
          >
            {copied ? (
              <Check className="w-4 h-4 text-green-400" />
            ) : (
              <Copy className="w-4 h-4" />
            )}
          </Button>
        )}
      </div>

      {/* Helper text or error */}
      {validationError ? (
        <p className="text-sm text-red-400">{validationError}</p>
      ) : helperText ? (
        <p className="text-sm text-slate-400">{helperText}</p>
      ) : null}
    </div>
  );
}
