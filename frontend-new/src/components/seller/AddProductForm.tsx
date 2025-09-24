'use client';

import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { useToast } from '@/components/ui/Toast';
import { ArrowLeft, Upload, X, Plus } from 'lucide-react';

// Types for category-specific fields
type FashionFields = {
  productType: string;
  gender: string;
  size: string;
  color: string;
  material: string;
};

type GamingFields = {
  platform: string;
  genre: string;
  multiplayer?: boolean;
  languageSupport?: string;
};

type ElectronicsFields = {
  model: string;
  warranty: string;
  specifications?: string;
  compatibility?: string;
  powerRequirements?: string;
  ram?: string;
  color?: string;
};

type BeautyFields = {
  productType: string;
  color?: string;
};

type ComputerFields = {
  operatingSystem: string;
  ram: string;
  memory: string;
  gpu?: string;
  processor: string;
  warranty: string;
  screenSize?: string;
  screenType?: string;
};

type MobileFields = {
  screenSize: string;
  memory: string;
  screenType: string;
  operatingSystem: string;
};

type SportsFields = {
  size: string;
  color: string;
  type: string;
};

type AutomotiveFields = {
  jenis: string;
  brand: string;
};

type HouseholdFields = {
  jenis: string;
};

type ElectronicsNewFields = {
  jenis: string;
  garansi: string;
  warna?: string;
  ukuran?: string;
  dayaListrik?: string;
};

type CategorySpecificFields = {
  fashion?: FashionFields;
  gaming?: GamingFields;
  electronics?: ElectronicsFields;
  beauty?: BeautyFields;
  computer?: ComputerFields;
  mobile?: MobileFields;
  sports?: SportsFields;
  automotive?: AutomotiveFields;
  household?: HouseholdFields;
  electronicsNew?: ElectronicsNewFields;
};

type FormState = {
  name: string;
  price: string;
  description: string;
  categoryId: string;
  stock: string;
  weight: string;
  brand: string;
  customBrand: string;
  useCustomBrand: boolean;
  condition: string;
  highlights: string;
  images: File[];
  imagePreviewUrls: string[];
  categoryFields: CategorySpecificFields;
};

interface AddProductFormProps {
  onBack: () => void;
  onSubmit: (product: any) => void;
}

export default function AddProductForm({ onBack, onSubmit }: AddProductFormProps) {
  const [form, setForm] = useState<FormState>({
    name: '',
    price: '',
    description: '',
    categoryId: '',
    stock: '',
    weight: '',
    brand: '',
    customBrand: '',
    useCustomBrand: false,
    condition: 'new',
    highlights: '',
    images: [],
    imagePreviewUrls: [],
    categoryFields: {}
  });

  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  // Mock categories - in real app, this would come from API
  const categories = [
    { id: '1', name: 'Elektronik' },
    { id: '2', name: 'Fashion' },
    { id: '3', name: 'Gaming' },
    { id: '4', name: 'Kecantikan' },
    { id: '5', name: 'Laptop' },
    { id: '6', name: 'Handphone' },
    { id: '7', name: 'Olahraga' },
    { id: '8', name: 'Perlengkapan Otomotif' },
    { id: '9', name: 'Rumah Tangga' }
  ];

  const brands = ['Apple', 'Samsung', 'Sony', 'Nike', 'Adidas', 'Lainnya'];

  const handleChange = (key: keyof FormState, val: any) => {
    if (key === 'categoryId') {
      const newCategoryFields = initializeCategoryFields(val);
      setForm((s) => ({ 
        ...s, 
        [key]: val,
        brand: "", 
        customBrand: "", 
        useCustomBrand: false,
        categoryFields: newCategoryFields
      }));
    } else {
      setForm((s) => ({ ...s, [key]: val }));
    }
  };

  const initializeCategoryFields = (categoryId: string) => {
    const categoryName = Array.isArray(categories) ? categories.find(cat => cat.id === categoryId)?.name?.toLowerCase() : undefined;
    
    if (categoryName?.includes('fashion') || categoryName?.includes('pakaian')) {
      return {
        fashion: {
          productType: '',
          gender: '',
          size: '',
          color: '',
          material: ''
        }
      };
    } else if (categoryName?.includes('gaming') || categoryName?.includes('game')) {
      return {
        gaming: {
          platform: '',
          genre: '',
          multiplayer: false,
          languageSupport: ''
        }
      };
    } else if (categoryName?.includes('handphone') || categoryName?.includes('smartphone')) {
      return {
        mobile: {
          screenSize: '',
          memory: '',
          screenType: '',
          operatingSystem: ''
        }
      };
    } else if (categoryName?.includes('elektronik')) {
      return {
        electronics: {
          model: '',
          warranty: '',
          specifications: '',
          compatibility: '',
          powerRequirements: '',
          ram: '',
          color: ''
        }
      };
    } else if (categoryName?.includes('kecantikan') || categoryName?.includes('beauty')) {
      return {
        beauty: {
          productType: '',
          color: ''
        }
      };
    } else if (categoryName?.includes('laptop') || categoryName?.includes('komputer')) {
      return {
        computer: {
          operatingSystem: '',
          ram: '',
          memory: '',
          gpu: '',
          processor: '',
          warranty: '',
          screenSize: '',
          screenType: ''
        }
      };
    } else if (categoryName?.includes('olahraga') || categoryName?.includes('sport')) {
      return {
        sports: {
          size: '',
          color: '',
          type: ''
        }
      };
    } else if (categoryName?.includes('otomotif')) {
      return {
        automotive: {
          jenis: '',
          brand: ''
        }
      };
    } else if (categoryName?.includes('rumah tangga')) {
      return {
        household: {
          jenis: ''
        }
      };
    }
    return {};
  };

  const updateCategoryField = (category: keyof CategorySpecificFields, field: string, value: any) => {
    setForm(prev => ({
      ...prev,
      categoryFields: {
        ...prev.categoryFields,
        [category]: {
          ...prev.categoryFields[category],
          [field]: value
        }
      }
    }));
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length + form.images.length > 10) {
      toast.warning("Batas Upload", "Maksimal 10 gambar yang dapat diupload");
      return;
    }

    const newImages = [...form.images, ...files];
    const newPreviewUrls = [...form.imagePreviewUrls];

    files.forEach(file => {
      const reader = new FileReader();
      reader.onload = (e) => {
        newPreviewUrls.push(e.target?.result as string);
        setForm(prev => ({ ...prev, imagePreviewUrls: newPreviewUrls }));
      };
      reader.readAsDataURL(file);
    });

    setForm(prev => ({ ...prev, images: newImages }));
  };

  const removeImage = (index: number) => {
    const newImages = form.images.filter((_, i) => i !== index);
    const newPreviewUrls = form.imagePreviewUrls.filter((_, i) => i !== index);
    setForm(prev => ({ ...prev, images: newImages, imagePreviewUrls: newPreviewUrls }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      // Create product object
      const productData = {
        id: Date.now().toString(),
        name: form.name,
        price: parseInt(form.price),
        stock: parseInt(form.stock),
        category: Array.isArray(categories) ? categories.find(cat => cat.id === form.categoryId)?.name || '' : '',
        status: 'active' as const,
        image: (form.imagePreviewUrls[0] && typeof form.imagePreviewUrls[0] === 'string') ? form.imagePreviewUrls[0] : '/images/default-product.svg',
        description: form.description,
        sold: 0,
        weight: parseFloat(form.weight),
        brand: form.useCustomBrand ? form.customBrand : form.brand,
        condition: form.condition,
        highlights: form.highlights,
        categoryFields: form.categoryFields
      };

      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      onSubmit(productData);
      onBack();
    } catch (error) {
      console.error('Error adding product:', error);
      toast.error('Gagal Menambahkan Produk', 'Terjadi kesalahan saat menambahkan produk. Silakan coba lagi.');
    } finally {
      setIsLoading(false);
    }
  };

  const renderCategorySpecificFields = () => {
    const categoryName = Array.isArray(categories) ? categories.find(cat => cat.id === form.categoryId)?.name?.toLowerCase() : undefined;

    if (categoryName?.includes('fashion') && form.categoryFields.fashion) {
      return (
        <Card>
          <CardHeader>
            <CardTitle>Detail Fashion</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Tipe Produk</label>
              <select
                value={form.categoryFields.fashion.productType}
                onChange={(e) => updateCategoryField('fashion', 'productType', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">Pilih Tipe Produk</option>
                <option value="Atasan">Atasan</option>
                <option value="Bawahan">Bawahan</option>
                <option value="Dress">Dress</option>
                <option value="Sepatu">Sepatu</option>
                <option value="Aksesoris">Aksesoris</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Gender</label>
              <select
                value={form.categoryFields.fashion.gender}
                onChange={(e) => updateCategoryField('fashion', 'gender', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">Pilih Gender</option>
                <option value="Pria">Pria</option>
                <option value="Wanita">Wanita</option>
                <option value="Unisex">Unisex</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Ukuran</label>
              <input
                type="text"
                value={form.categoryFields.fashion.size}
                onChange={(e) => updateCategoryField('fashion', 'size', e.target.value)}
                placeholder="Contoh: S, M, L, XL atau 38, 39, 40"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Warna</label>
              <input
                type="text"
                value={form.categoryFields.fashion.color}
                onChange={(e) => updateCategoryField('fashion', 'color', e.target.value)}
                placeholder="Contoh: Merah, Biru, Hitam"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Material</label>
              <input
                type="text"
                value={form.categoryFields.fashion.material}
                onChange={(e) => updateCategoryField('fashion', 'material', e.target.value)}
                placeholder="Contoh: Katun, Polyester, Denim"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </CardContent>
        </Card>
      );
    }

    if (categoryName?.includes('gaming') && form.categoryFields.gaming) {
      return (
        <Card>
          <CardHeader>
            <CardTitle>Detail Gaming</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Platform</label>
              <select
                value={form.categoryFields.gaming.platform}
                onChange={(e) => updateCategoryField('gaming', 'platform', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">Pilih Platform</option>
                <option value="PC">PC</option>
                <option value="PlayStation">PlayStation</option>
                <option value="Xbox">Xbox</option>
                <option value="Nintendo Switch">Nintendo Switch</option>
                <option value="Mobile">Mobile</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Genre</label>
              <select
                value={form.categoryFields.gaming.genre}
                onChange={(e) => updateCategoryField('gaming', 'genre', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">Pilih Genre</option>
                <option value="Action">Action</option>
                <option value="Adventure">Adventure</option>
                <option value="RPG">RPG</option>
                <option value="Strategy">Strategy</option>
                <option value="Sports">Sports</option>
                <option value="Racing">Racing</option>
              </select>
            </div>
            <div className="flex items-center">
              <input
                type="checkbox"
                id="multiplayer"
                checked={form.categoryFields.gaming.multiplayer || false}
                onChange={(e) => updateCategoryField('gaming', 'multiplayer', e.target.checked)}
                className="mr-2"
              />
              <label htmlFor="multiplayer" className="text-sm font-medium text-gray-700">Multiplayer</label>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Dukungan Bahasa</label>
              <input
                type="text"
                value={form.categoryFields.gaming.languageSupport || ''}
                onChange={(e) => updateCategoryField('gaming', 'languageSupport', e.target.value)}
                placeholder="Contoh: Indonesia, English, Mandarin"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </CardContent>
        </Card>
      );
    }

    if (categoryName?.includes('elektronik') && form.categoryFields.electronics) {
      return (
        <Card>
          <CardHeader>
            <CardTitle>Detail Elektronik</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Model</label>
              <input
                type="text"
                value={form.categoryFields.electronics.model}
                onChange={(e) => updateCategoryField('electronics', 'model', e.target.value)}
                placeholder="Contoh: iPhone 15 Pro Max"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Garansi</label>
              <input
                type="text"
                value={form.categoryFields.electronics.warranty}
                onChange={(e) => updateCategoryField('electronics', 'warranty', e.target.value)}
                placeholder="Contoh: 1 Tahun Resmi"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Spesifikasi</label>
              <textarea
                value={form.categoryFields.electronics.specifications || ''}
                onChange={(e) => updateCategoryField('electronics', 'specifications', e.target.value)}
                placeholder="Detail spesifikasi produk"
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </CardContent>
        </Card>
      );
    }

    return null;
  };

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button
          onClick={onBack}
          variant="outline"
          className="flex items-center gap-2"
        >
          <ArrowLeft className="w-4 h-4" />
          Kembali
        </Button>
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Tambah Produk Baru</h1>
          <p className="text-gray-600">Lengkapi informasi produk yang akan dijual</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic Information */}
        <Card>
          <CardHeader>
            <CardTitle>Informasi Dasar</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Nama Produk *</label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => handleChange('name', e.target.value)}
                placeholder="Masukkan nama produk"
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Harga *</label>
                <input
                  type="number"
                  value={form.price}
                  onChange={(e) => handleChange('price', e.target.value)}
                  placeholder="0"
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Stok *</label>
                <input
                  type="number"
                  value={form.stock}
                  onChange={(e) => handleChange('stock', e.target.value)}
                  placeholder="0"
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Kategori *</label>
              <select
                value={form.categoryId}
                onChange={(e) => handleChange('categoryId', e.target.value)}
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">Pilih Kategori</option>
                {Array.isArray(categories) && categories.map(category => (
                  <option key={category.id} value={category.id}>{category.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Deskripsi *</label>
              <textarea
                value={form.description}
                onChange={(e) => handleChange('description', e.target.value)}
                placeholder="Deskripsikan produk Anda"
                rows={4}
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Berat (gram)</label>
                <input
                  type="number"
                  value={form.weight}
                  onChange={(e) => handleChange('weight', e.target.value)}
                  placeholder="0"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Kondisi</label>
                <select
                  value={form.condition}
                  onChange={(e) => handleChange('condition', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="new">Baru</option>
                  <option value="used">Bekas</option>
                </select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Category Specific Fields */}
        {renderCategorySpecificFields()}

        {/* Images */}
        <Card>
          <CardHeader>
            <CardTitle>Foto Produk</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
                <input
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                  id="image-upload"
                />
                <label htmlFor="image-upload" className="cursor-pointer">
                  <Upload className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-600">Klik untuk upload gambar</p>
                  <p className="text-sm text-gray-400">Maksimal 10 gambar</p>
                </label>
              </div>

              {form.imagePreviewUrls.length > 0 && (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {form.imagePreviewUrls.map((url, index) => (
                    <div key={index} className="relative">
                      <img
                        src={url}
                        alt={`Preview ${index + 1}`}
                        className="w-full h-32 object-cover rounded-lg"
                      />
                      <button
                        type="button"
                        onClick={() => removeImage(index)}
                        className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Submit Button */}
        <div className="flex justify-end gap-4">
          <Button
            type="button"
            variant="outline"
            onClick={onBack}
          >
            Batal
          </Button>
          <Button
            type="submit"
            disabled={isLoading}
            className="bg-blue-600 hover:bg-blue-700 text-white"
          >
            {isLoading ? 'Menyimpan...' : 'Simpan Produk'}
          </Button>
        </div>
      </form>
    </div>
  );
}