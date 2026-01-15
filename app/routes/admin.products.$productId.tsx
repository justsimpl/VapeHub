import type { MetaFunction } from 'react-router';
import { useNavigate } from 'react-router';
import { useState } from 'react';
import type { Route } from './+types/admin.products.$productId';
import { callTrpc } from '~/utils/trpc.server';
import { redirect } from 'react-router';
import { Button } from '~/components/ui/button';
import { Card } from '~/components/ui/card';
import { Input } from '~/components/ui/input';
import { Textarea } from '~/components/ui/textarea';
import { ArrowLeft, Trash2, Save } from 'lucide-react';
import { DeleteProductDialog } from '~/components/admin/DeleteProductDialog';
import { ProductImagesManager } from '~/components/admin/ProductImagesManager';
import { ProductPromotionsPanel } from '~/components/admin/ProductPromotionsPanel';

export const meta: MetaFunction = () => {
  return [
    { title: 'Edit Product - Admin - VapeHub' },
    { name: 'description', content: 'Edit product details' },
  ];
};

export async function loader({ request, params }: Route.LoaderArgs) {
  const caller = await callTrpc(request);
  const { user, isSignedIn } = await caller.auth.me();

  if (!isSignedIn || !user || user.role !== 'admin') {
    return redirect('/');
  }

  const productId = params.productId;
  if (productId === 'new') {
    return { user, product: null };
  }

  try {
    const product = await caller.admin.getProduct({ productId });
    return { user, product };
  } catch (error) {
    return redirect('/admin/products');
  }
}

export async function action({ request, params }: Route.ActionArgs) {
  const caller = await callTrpc(request);
  const { user, isSignedIn } = await caller.auth.me();

  if (!isSignedIn || !user || user.role !== 'admin') {
    return redirect('/');
  }

  const formData = await request.formData();
  const intent = formData.get('intent');
  const productId = params.productId;

  try {
    if (intent === 'delete' && productId !== 'new') {
      await caller.admin.deleteProduct({ productId });
      return redirect('/admin/products');
    }

    if (intent === 'save') {
      const name = formData.get('name') as string;
      const price = parseFloat(formData.get('price') as string);
      const category = (formData.get('category') as string) || null;
      const brand = (formData.get('brand') as string) || null;
      const inventory = parseInt(formData.get('inventory') as string, 10);
      const description = (formData.get('description') as string) || null;
      const thumbnailUrl = (formData.get('thumbnailUrl') as string) || '';
      const imageUrls = JSON.parse((formData.get('imageUrls') as string) || '[]');
      const isFeatured = formData.get('isFeatured') === 'true';
      const isOnSale = formData.get('isOnSale') === 'true';
      const salePrice = formData.get('salePrice')
        ? parseFloat(formData.get('salePrice') as string)
        : null;
      const isNewArrival = formData.get('isNewArrival') === 'true';

      if (productId === 'new') {
        // Create new product (stub for now)
        return { success: true, productId };
      } else {
        // Update promotions
        await caller.admin.setProductPromotions({
          productId,
          isFeatured,
          isOnSale,
          salePrice: salePrice || undefined,
          isNewArrival,
        });

        // Update images
        await caller.admin.updateProductImages({
          productId,
          imageUrls,
          thumbnailUrl,
        });
      }

      return { success: true };
    }
  } catch (error) {
    console.error('Action error:', error);
    return { error: error instanceof Error ? error.message : 'Operation failed' };
  }

  return null;
}

export default function ProductDetailPage({ loaderData }: Route.ComponentProps) {
  const navigate = useNavigate();
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  // Form state
  const [name, setName] = useState(loaderData.product?.name || '');
  const [price, setPrice] = useState(loaderData.product?.price?.toString() || '');
  const [category, setCategory] = useState(loaderData.product?.category || '');
  const [brand, setBrand] = useState(loaderData.product?.brand || '');
  const [inventory, setInventory] = useState(loaderData.product?.inventory?.toString() || '');
  const [description, setDescription] = useState(loaderData.product?.description || '');
  const [thumbnailUrl, setThumbnailUrl] = useState(loaderData.product?.thumbnailUrl || '');
  const [imageUrls, setImageUrls] = useState<string[]>(loaderData.product?.imageUrls || []);
  const [isFeatured, setIsFeatured] = useState(loaderData.product?.isFeatured || false);
  const [isOnSale, setIsOnSale] = useState(loaderData.product?.isOnSale || false);
  const [salePrice, setSalePrice] = useState(loaderData.product?.salePrice || null);
  const [isNewArrival, setIsNewArrival] = useState(loaderData.product?.isNewArrival || false);
  const [isSaving, setIsSaving] = useState(false);

  const isNewProduct = !loaderData.product;

  const handleDeleteClick = async () => {
    const formData = new FormData();
    formData.append('intent', 'delete');

    try {
      const response = await fetch(`/admin/products/${loaderData.product?.id}`, {
        method: 'POST',
        body: formData,
      });

      if (response.ok) {
        navigate('/admin/products');
      }
    } catch (error) {
      console.error('Delete error:', error);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    try {
      const formData = new FormData();
      formData.append('intent', 'save');
      formData.append('name', name);
      formData.append('price', price);
      formData.append('category', category);
      formData.append('brand', brand);
      formData.append('inventory', inventory);
      formData.append('description', description);
      formData.append('thumbnailUrl', thumbnailUrl);
      formData.append('imageUrls', JSON.stringify(imageUrls));
      formData.append('isFeatured', isFeatured.toString());
      formData.append('isOnSale', isOnSale.toString());
      formData.append('salePrice', salePrice?.toString() || '');
      formData.append('isNewArrival', isNewArrival.toString());

      const response = await fetch(
        `/admin/products/${loaderData.product?.id || 'new'}`,
        {
          method: 'POST',
          body: formData,
        }
      );

      if (response.ok) {
        navigate('/admin/products');
      }
    } catch (error) {
      console.error('Save error:', error);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate('/admin/products')}
            className="p-2 hover:bg-slate-700/50 rounded transition"
          >
            <ArrowLeft className="w-5 h-5 text-slate-400" />
          </button>
          <div>
            <h1 className="text-3xl font-bold text-white">
              {isNewProduct ? 'Add Product' : 'Edit Product'}
            </h1>
            <p className="text-slate-400 mt-1">
              {isNewProduct ? 'Create a new product' : `Managing ${loaderData.product?.name}`}
            </p>
          </div>
        </div>

        {!isNewProduct && (
          <Button
            variant="destructive"
            className="gap-2"
            onClick={() => setShowDeleteDialog(true)}
          >
            <Trash2 className="w-4 h-4" />
            Delete Product
          </Button>
        )}
      </div>

      {/* Form */}
      <form onSubmit={handleSave} className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column - Main Info */}
          <div className="lg:col-span-2 space-y-4">
            {/* Basic Info */}
            <Card className="bg-slate-800/50 border-slate-700/50 p-6">
              <h2 className="text-lg font-semibold text-white mb-4">Basic Information</h2>
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-slate-300 block mb-2">
                    Product Name *
                  </label>
                  <Input
                    required
                    placeholder="e.g. Vape Device Pro"
                    className="bg-slate-700/50 border-slate-600 text-white placeholder:text-slate-500"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-slate-300 block mb-2">
                      Price *
                    </label>
                    <Input
                      required
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="0.00"
                      className="bg-slate-700/50 border-slate-600 text-white"
                      value={price}
                      onChange={(e) => setPrice(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-slate-300 block mb-2">
                      Inventory *
                    </label>
                    <Input
                      required
                      type="number"
                      min="0"
                      placeholder="0"
                      className="bg-slate-700/50 border-slate-600 text-white"
                      value={inventory}
                      onChange={(e) => setInventory(e.target.value)}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-slate-300 block mb-2">
                      Category
                    </label>
                    <Input
                      placeholder="e.g. vape-devices"
                      className="bg-slate-700/50 border-slate-600 text-white placeholder:text-slate-500"
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-slate-300 block mb-2">
                      Brand
                    </label>
                    <Input
                      placeholder="e.g. Brand Name"
                      className="bg-slate-700/50 border-slate-600 text-white placeholder:text-slate-500"
                      value={brand}
                      onChange={(e) => setBrand(e.target.value)}
                    />
                  </div>
                </div>

                <div>
                  <label className="text-sm font-medium text-slate-300 block mb-2">
                    Description
                  </label>
                  <Textarea
                    placeholder="Product description..."
                    className="h-24 bg-slate-700/50 border-slate-600 text-white placeholder:text-slate-500"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                  />
                </div>
              </div>
            </Card>

            {/* Images */}
            <ProductImagesManager
              thumbnailUrl={thumbnailUrl}
              imageUrls={imageUrls}
              onThumbnailChange={setThumbnailUrl}
              onImagesChange={setImageUrls}
            />
          </div>

          {/* Right Column - Promotions */}
          <div>
            <ProductPromotionsPanel
              isFeatured={isFeatured}
              isOnSale={isOnSale}
              salePrice={salePrice}
              isNewArrival={isNewArrival}
              onFeatureChange={setIsFeatured}
              onSaleChange={setIsOnSale}
              onSalePriceChange={setSalePrice}
              onNewArrivalChange={setIsNewArrival}
            />
          </div>
        </div>

        {/* Save Button */}
        <div className="flex gap-3 justify-end">
          <Button
            type="button"
            variant="outline"
            className="border-slate-600 text-slate-300 hover:bg-slate-700"
            onClick={() => navigate('/admin/products')}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={isSaving}
            className="bg-gradient-to-r from-purple-600 to-cyan-600 hover:from-purple-500 hover:to-cyan-500 gap-2"
          >
            <Save className="w-4 h-4" />
            {isSaving ? 'Saving...' : 'Save Product'}
          </Button>
        </div>
      </form>

      {/* Delete Dialog */}
      {!isNewProduct && (
        <DeleteProductDialog
          open={showDeleteDialog}
          productName={loaderData.product?.name || 'Product'}
          onConfirm={handleDeleteClick}
          onCancel={() => setShowDeleteDialog(false)}
        />
      )}
    </div>
  );
}
