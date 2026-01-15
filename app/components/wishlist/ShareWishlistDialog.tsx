import { useState } from 'react';
import { Share2, Copy, Check } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '~/components/ui/dialog';
import { Button } from '~/components/ui/button';
import { Input } from '~/components/ui/input';
import { useWishlist } from '~/utils/wishlist';

interface Props {
  itemCount: number;
}

export function ShareWishlistDialog({ itemCount }: Props) {
  const wishlist = useWishlist();
  const [isOpen, setIsOpen] = useState(false);
  const [shareUrl, setShareUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);

  const generateLink = async () => {
    setIsGenerating(true);
    try {
      const result = await wishlist.generateShareLink(30);
      const fullUrl = `${window.location.origin}${result.shareUrl}`;
      setShareUrl(fullUrl);
    } catch (error) {
      console.error('Error generating share link:', error);
    } finally {
      setIsGenerating(false);
    }
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: 'Check out my wishlist',
        text: `I want to share my VapeHub wishlist with you!`,
        url: shareUrl,
      });
    } else {
      copyToClipboard();
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="gap-2">
          <Share2 className="w-4 h-4" />
          Share Wishlist
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Share Your Wishlist</DialogTitle>
          <DialogDescription>
            Share your wishlist with friends and family. They can view your
            items and add them to their own wishlists.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Wishlist Info */}
          <div className="bg-slate-800/50 border border-border/50 rounded-lg p-3">
            <p className="text-sm text-muted-foreground">
              <span className="font-semibold text-foreground">{itemCount}</span> items
            </p>
          </div>

          {/* Generate Link Button */}
          {!shareUrl ? (
            <Button
              onClick={generateLink}
              disabled={isGenerating}
              className="w-full"
            >
              {isGenerating ? 'Generating...' : 'Generate Share Link'}
            </Button>
          ) : (
            <>
              {/* Share URL */}
              <div className="flex gap-2">
                <Input
                  value={shareUrl}
                  readOnly
                  className="text-xs"
                />
                <Button
                  size="sm"
                  variant="outline"
                  onClick={copyToClipboard}
                  className="gap-2"
                >
                  {copied ? (
                    <>
                      <Check className="w-4 h-4" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      Copy
                    </>
                  )}
                </Button>
              </div>

              {/* Share Button */}
              <Button
                onClick={handleShare}
                variant="secondary"
                className="w-full"
              >
                <Share2 className="w-4 h-4 mr-2" />
                Share
              </Button>

              {/* Generate New Link */}
              <Button
                onClick={generateLink}
                variant="ghost"
                className="w-full text-xs"
              >
                Generate New Link
              </Button>
            </>
          )}

          {/* Info */}
          <p className="text-xs text-muted-foreground text-center">
            Shareable links expire after 30 days
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
