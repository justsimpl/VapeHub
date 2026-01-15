import { useState } from 'react';
import { Card } from '~/components/ui/card';
import { Button } from '~/components/ui/button';
import { Input } from '~/components/ui/input';
import { Trash2, Upload, X } from 'lucide-react';

interface ProductImagesManagerProps {
  thumbnailUrl: string;
  imageUrls: string[];
  onThumbnailChange: (url: string) => void;
  onImagesChange: (urls: string[]) => void;
}

export function ProductImagesManager({
  thumbnailUrl,
  imageUrls,
  onThumbnailChange,
  onImagesChange,
}: ProductImagesManagerProps) {
  const [newImageUrl, setNewImageUrl] = useState('');

  const addImage = () => {
    if (newImageUrl.trim()) {
      onImagesChange([...imageUrls, newImageUrl]);
      setNewImageUrl('');
    }
  };

  const removeImage = (index: number) => {
    const updated = imageUrls.filter((_, i) => i !== index);
    onImagesChange(updated);
  };

  const setThumbnail = (url: string) => {
    onThumbnailChange(url);
  };

  return (
    <div className="space-y-4">
      {/* Thumbnail */}
      <Card className="bg-slate-800/50 border-slate-700/50 p-4">
        <h3 className="text-sm font-semibold text-white mb-3">Thumbnail Image</h3>
        <div className="space-y-3">
          {thumbnailUrl && (
            <div className="relative inline-block">
              <img
                src={thumbnailUrl}
                alt="Thumbnail"
                className="w-32 h-32 rounded object-cover border border-slate-600"
              />
            </div>
          )}

          <div className="space-y-2">
            <Input
              placeholder="Enter thumbnail URL"
              className="bg-slate-700/50 border-slate-600 text-white placeholder:text-slate-500"
              value={thumbnailUrl}
              onChange={(e) => onThumbnailChange(e.target.value)}
            />
            <p className="text-xs text-slate-400">
              Paste the URL of the product thumbnail image
            </p>
          </div>
        </div>
      </Card>

      {/* Additional Images */}
      <Card className="bg-slate-800/50 border-slate-700/50 p-4">
        <h3 className="text-sm font-semibold text-white mb-3">Additional Images</h3>

        {/* Image Gallery */}
        {imageUrls.length > 0 && (
          <div className="mb-4">
            <p className="text-xs text-slate-400 mb-2">Uploaded images:</p>
            <div className="grid grid-cols-4 gap-2 mb-4">
              {imageUrls.map((url, index) => (
                <div key={index} className="relative group">
                  <img
                    src={url}
                    alt={`Product ${index}`}
                    className="w-full h-20 rounded object-cover border border-slate-600 group-hover:border-red-500"
                  />
                  <button
                    onClick={() => removeImage(index)}
                    className="absolute top-1 right-1 bg-red-600 hover:bg-red-500 p-1 rounded opacity-0 group-hover:opacity-100 transition"
                  >
                    <X className="w-3 h-3 text-white" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Add Image */}
        <div className="space-y-2">
          <label className="text-xs font-medium text-slate-300">Add Image URL</label>
          <div className="flex gap-2">
            <Input
              placeholder="https://example.com/image.jpg"
              className="bg-slate-700/50 border-slate-600 text-white placeholder:text-slate-500 flex-1"
              value={newImageUrl}
              onChange={(e) => setNewImageUrl(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && addImage()}
            />
            <Button
              size="sm"
              className="bg-cyan-600 hover:bg-cyan-500"
              onClick={addImage}
              disabled={!newImageUrl.trim()}
            >
              <Upload className="w-4 h-4" />
            </Button>
          </div>
          <p className="text-xs text-slate-400">
            Paste Cloudinary URLs. You can upload files via the API route.
          </p>
        </div>
      </Card>

      {/* Note */}
      <div className="bg-slate-700/20 border border-slate-600 rounded-lg p-3">
        <p className="text-xs text-slate-400">
          💡 To upload files directly, use the Cloudinary upload widget or configure signed uploads
        </p>
      </div>
    </div>
  );
}
