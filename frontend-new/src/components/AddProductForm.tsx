"use client";

import { useEffect, useState } from "react";
import { fetchCategories, fetchBrandsByCategory, type Category, type Brand } from "@/lib/api";

// Type definitions for category-specific fields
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
  size?: string;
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
  brand?: string;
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
  onSubmit: (productData: any) => void;
  onBack: () => void;
}

export default function AddProductForm({ onSubmit, onBack }: AddProductFormProps) {
  const [currentStep, setCurrentStep] = useState(1);
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState("");
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [isLoading, setIsLoading] = useState(true);



  const [form, setForm] = useState<FormState>({
    name: "",
    price: "",
    description: "",
    categoryId: "",
    stock: "",
    weight: "",
    brand: "",
    customBrand: "",
    useCustomBrand: false,
    condition: "new",
    highlights: "",
    images: [],
    imagePreviewUrls: [],
    categoryFields: {},
  });

  // Load categories on mount
  useEffect(() => {
    // Add mock token for authentication
    if (!localStorage.getItem('token')) {
      localStorage.setItem('token', 'mock-jwt-token');
      localStorage.setItem('user', JSON.stringify({
        name: 'Seller User',
        email: 'seller@example.com'
      }));
    }

    const loadCategories = async () => {
      try {
        const categoriesData = await fetchCategories();
        // API returns array directly, not wrapped in an object
        if (categoriesData && Array.isArray(categoriesData) && categoriesData.length > 0) {
          setCategories(categoriesData);
        } else {
          console.error("No categories data received from API");
          setCategories([]);
        }
      } catch (error) {
        console.error("Error loading categories from API:", error);
        setCategories([]);
      }
      setIsLoading(false);
    };

    loadCategories();
  }, []);

  // Load brands when category changes
  useEffect(() => {
    const loadBrands = async () => {
      if (form.categoryId) {
        try {
          const brandsData = await fetchBrandsByCategory(parseInt(form.categoryId));
          if (brandsData && brandsData.brands && brandsData.brands.length > 0) {
            setBrands(brandsData.brands);
          } else {
            console.log("No brands found for category:", form.categoryId);
            setBrands([]);
          }
        } catch (error) {
          console.error("Error loading brands from API:", error);
          setBrands([]);
        }
      } else {
        setBrands([]);
      }
    };

    loadBrands();
  }, [form.categoryId]);

  const onChange = (field: keyof FormState, value: any) => {
    // Reset brand fields when category changes
    if (field === "categoryId") {
      setForm(prev => ({ 
        ...prev, 
        [field]: value,
        brand: "",
        customBrand: "",
        useCustomBrand: false
      }));
      initializeCategoryFields(value);
    } else {
      setForm(prev => ({ ...prev, [field]: value }));
    }
  };

  const initializeCategoryFields = (categoryId: string) => {
    const category = Array.isArray(categories) ? categories.find(cat => cat.id.toString() === categoryId) : undefined;
    if (!category) return;

    const categoryName = category.name.toLowerCase();
    let newCategoryFields: CategorySpecificFields = {};

    if (categoryName.includes('fashion') || categoryName.includes('pakaian') || categoryName.includes('baju')) {
      newCategoryFields.fashion = {
        productType: "",
        gender: "",
        size: "",
        color: "",
        material: ""
      };
    } else if (categoryName.includes('gaming') || categoryName.includes('game')) {
      newCategoryFields.gaming = {
        platform: "",
        genre: "",
        multiplayer: false,
        languageSupport: ""
      };
    } else if (categoryName.includes('elektronik') && !categoryName.includes('handphone') && !categoryName.includes('laptop') && !categoryName.includes('komputer')) {
      if (categoryName.includes('elektronik baru')) {
        newCategoryFields.electronicsNew = {
          jenis: "",
          garansi: "",
          warna: "",
          ukuran: "",
          dayaListrik: ""
        };
      } else {
        newCategoryFields.electronics = {
          model: "",
          warranty: "",
          specifications: "",
          compatibility: "",
          powerRequirements: "",
          ram: "",
          color: "",
          size: ""
        };
      }
    } else if (categoryName.includes('kecantikan') || categoryName.includes('beauty') || categoryName.includes('kosmetik')) {
      newCategoryFields.beauty = {
        productType: "",
        color: ""
      };
    } else if (categoryName.includes('laptop') || categoryName.includes('komputer') || categoryName.includes('computer')) {
      newCategoryFields.computer = {
        operatingSystem: "",
        ram: "",
        memory: "",
        gpu: "",
        processor: "",
        warranty: "",
        screenSize: "",
        screenType: ""
      };
    } else if (categoryName.includes('handphone') || categoryName.includes('smartphone') || categoryName.includes('tablet')) {
      newCategoryFields.mobile = {
        screenSize: "",
        memory: "",
        screenType: "",
        operatingSystem: ""
      };
    } else if (categoryName.includes('olahraga') || categoryName.includes('sport')) {
      newCategoryFields.sports = {
        size: "",
        color: "",
        type: ""
      };
    } else if (categoryName.includes('otomotif') || categoryName.includes('automotive')) {
      newCategoryFields.automotive = {
        jenis: "",
        brand: ""
      };
    } else if (categoryName.includes('rumah tangga') || categoryName.includes('household') || categoryName.includes('dekorasi')) {
      newCategoryFields.household = {
        jenis: ""
      };
    }

    setForm(prev => ({ ...prev, categoryFields: newCategoryFields }));
  };

  const updateCategoryField = (category: string, field: string, value: any) => {
    setForm(prev => ({
      ...prev,
      categoryFields: {
        ...prev.categoryFields,
        [category]: {
          ...prev.categoryFields[category as keyof CategorySpecificFields],
          [field]: value
        }
      }
    }));
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    // Check if adding these files would exceed the limit
    if (form.images.length + files.length > 10) {
      setError("Maksimal 10 foto yang dapat diupload");
      return;
    }

    // Validate file size and type
    const validFiles: File[] = [];
    const validUrls: string[] = [];

    files.forEach(file => {
      if (file.size > 5 * 1024 * 1024) { // 5MB limit
        setError(`File ${file.name} terlalu besar. Maksimal 5MB per file.`);
        return;
      }

      if (!file.type.startsWith('image/')) {
        setError(`File ${file.name} bukan file gambar yang valid.`);
        return;
      }

      validFiles.push(file);
      validUrls.push(URL.createObjectURL(file));
    });

    if (validFiles.length > 0) {
      setForm(prev => ({
        ...prev,
        images: [...prev.images, ...validFiles],
        imagePreviewUrls: [...prev.imagePreviewUrls, ...validUrls]
      }));
      setError("");
    }
  };

  const removeImage = (index: number) => {
    // Revoke the object URL to free memory
    URL.revokeObjectURL(form.imagePreviewUrls[index]);
    
    setForm(prev => ({
      ...prev,
      images: prev.images.filter((_, i) => i !== index),
      imagePreviewUrls: prev.imagePreviewUrls.filter((_, i) => i !== index)
    }));
  };

  const validateStep = (step: number): boolean => {
    switch (step) {
      case 1:
        if (!form.name.trim()) {
          setError("Nama produk harus diisi");
          return false;
        }
        if (!form.categoryId) {
          setError("Kategori harus dipilih");
          return false;
        }
        if (!form.condition) {
          setError("Kondisi produk harus dipilih");
          return false;
        }

        // Validate category-specific required fields
        if (form.categoryFields.fashion) {
          if (!form.categoryFields.fashion.productType || !form.categoryFields.fashion.gender || 
              !form.categoryFields.fashion.size || !form.categoryFields.fashion.color || 
              !form.categoryFields.fashion.material) {
            setError("Semua field spesifikasi fashion yang wajib harus diisi");
            return false;
          }
        }
        if (form.categoryFields.gaming) {
          if (!form.categoryFields.gaming.platform || !form.categoryFields.gaming.genre) {
            setError("Platform dan genre harus diisi untuk produk gaming");
            return false;
          }
        }
        if (form.categoryFields.electronics) {
          if (!form.categoryFields.electronics.model || !form.categoryFields.electronics.warranty) {
            setError("Jenis dan garansi harus diisi untuk produk elektronik");
            return false;
          }
        }
        if (form.categoryFields.electronicsNew) {
          if (!form.categoryFields.electronicsNew.jenis || !form.categoryFields.electronicsNew.garansi) {
            setError("Jenis dan garansi harus diisi untuk produk elektronik");
            return false;
          }
        }
        if (form.categoryFields.beauty) {
          if (!form.categoryFields.beauty.productType) {
            setError("Jenis produk harus diisi untuk produk kecantikan");
            return false;
          }
        }
        if (form.categoryFields.computer) {
          if (!form.categoryFields.computer.operatingSystem || !form.categoryFields.computer.ram || 
              !form.categoryFields.computer.memory || !form.categoryFields.computer.processor || 
              !form.categoryFields.computer.warranty) {
            setError("Semua field spesifikasi komputer yang wajib harus diisi");
            return false;
          }
        }
        if (form.categoryFields.mobile) {
          if (!form.categoryFields.mobile.screenSize || !form.categoryFields.mobile.memory || 
              !form.categoryFields.mobile.screenType || !form.categoryFields.mobile.operatingSystem) {
            setError("Semua field spesifikasi handphone/tablet harus diisi");
            return false;
          }
        }
        if (form.categoryFields.sports) {
          if (!form.categoryFields.sports.size || !form.categoryFields.sports.color || 
              !form.categoryFields.sports.type) {
            setError("Ukuran, warna, dan jenis harus diisi untuk produk olahraga");
            return false;
          }
        }
        if (form.categoryFields.automotive) {
          if (!form.categoryFields.automotive.jenis) {
            setError("Jenis harus diisi untuk produk otomotif");
            return false;
          }
        }
        if (form.categoryFields.household) {
          if (!form.categoryFields.household.jenis) {
            setError("Jenis harus diisi untuk produk rumah tangga");
            return false;
          }
        }
        break;

      case 2:
        if (!form.price || parseFloat(form.price) <= 0) {
          setError("Harga harus diisi dan lebih dari 0");
          return false;
        }
        if (!form.stock || parseInt(form.stock) < 0) {
          setError("Stok harus diisi dan tidak boleh negatif");
          return false;
        }
        break;

      case 3:
        if (!form.description.trim() || form.description.length < 50) {
          setError("Deskripsi harus diisi minimal 50 karakter");
          return false;
        }
        break;
    }

    setError("");
    return true;
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && e.target instanceof HTMLInputElement) {
      e.preventDefault();
      if (currentStep < 3 && validateStep(currentStep)) {
        setCurrentStep(currentStep + 1);
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateStep(3)) {
      return;
    }

    setIsCreating(true);
    setError("");

    try {
      const selectedCategory = Array.isArray(categories) ? categories.find(cat => cat.id === form.categoryId) : undefined;
      const productData = {
        ...form,
        id: Date.now().toString(),
        category: selectedCategory?.name || '',
        brand: form.useCustomBrand ? form.customBrand : form.brand,
        price: parseFloat(form.price),
        stock: parseInt(form.stock),
        weight: form.weight ? parseFloat(form.weight) : 0,
        image: form.imagePreviewUrls[0] || 'https://picsum.photos/300/300?random=default',
      };

      await onSubmit(productData);
    } catch (error) {
      console.error("Error creating product:", error);
      setError("Gagal menyimpan produk. Silakan coba lagi.");
    } finally {
      setIsCreating(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600 text-lg">Memuat data...</p>
        </div>
      </div>
    );
  }

  const steps = [
    { id: 1, title: "Informasi Dasar", description: "Nama, kategori, dan kondisi produk" },
    { id: 2, title: "Harga & Stok", description: "Harga jual, stok, dan detail produk" },
    { id: 3, title: "Deskripsi & Foto", description: "Deskripsi lengkap dan upload foto produk" },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between py-6">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Tambah Produk Baru</h1>
              <p className="text-gray-600 mt-1">Lengkapi informasi produk Anda dengan detail</p>
            </div>
            <button
              onClick={onBack}
              className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
            >
              <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
              Kembali
            </button>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Progress Steps */}
        <div className="bg-white rounded-lg shadow p-6 mb-8">
          <div className="flex items-center justify-between">
            {steps.map((step, index) => (
              <div key={step.id} className="flex items-center">
                <div className={`flex items-center justify-center w-10 h-10 rounded-full border-2 ${
                  currentStep >= step.id 
                    ? 'bg-blue-600 border-blue-600 text-white' 
                    : 'border-gray-300 text-gray-400'
                }`}>
                  {currentStep > step.id ? (
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  ) : (
                    <span className="text-sm font-medium">{step.id}</span>
                  )}
                </div>
                <div className="ml-3">
                  <p className={`text-sm font-medium ${
                    currentStep >= step.id ? 'text-blue-600' : 'text-gray-400'
                  }`}>
                    {step.title}
                  </p>
                  <p className="text-xs text-gray-500">{step.description}</p>
                </div>
                {index < steps.length - 1 && (
                  <div className={`w-16 h-0.5 mx-4 ${
                    currentStep > step.id ? 'bg-blue-600' : 'bg-gray-300'
                  }`}></div>
                )}
              </div>
            ))}
          </div>
        </div>

        {error && (
          <div className="bg-white rounded-lg shadow p-4 mb-6 bg-red-50 border border-red-200">
            <div className="flex items-center space-x-3">
              <svg className="w-5 h-5 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <p className="text-red-700">{error}</p>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} onKeyDown={handleKeyDown} noValidate>
          {/* Step 1: Basic Information */}
          {currentStep === 1 && (
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-6">Informasi Dasar Produk</h2>
              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Nama Produk <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    value={form.name}
                    onChange={(e) => onChange("name", e.target.value)}
                    placeholder="Contoh: iPhone 15 Pro Max 256GB"
                    required={true}
                  />
                  <p className="text-xs text-gray-500 mt-1">Gunakan nama yang jelas dan mudah dicari</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Kategori <span className="text-red-500">*</span>
                    </label>
                    <select
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      value={form.categoryId}
                      onChange={(e) => onChange("categoryId", e.target.value)}
                      required={true}
                    >
                      <option value="">Pilih Kategori</option>
                      {Array.isArray(categories) && categories.map((c) => (
                        <option key={c.id} value={String(c.id)}>{c.name}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Kondisi <span className="text-red-500">*</span>
                    </label>
                    <select
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      value={form.condition}
                      onChange={(e) => onChange("condition", e.target.value)}
                      required={true}
                    >
                      <option value="new">Baru</option>
                      {(() => {
                        const categoryName = Array.isArray(categories) ? categories.find(cat => cat.id.toString() === form.categoryId)?.name?.toLowerCase() : undefined;
                        // Only show 'Bekas' option for specific categories: Elektronik, Game, Handphone/Tablet, Laptop/Komputer
                        const hasUsedCondition = categoryName?.includes('elektronik') || 
                                                categoryName?.includes('gaming') || categoryName?.includes('game') ||
                                                categoryName?.includes('handphone') || categoryName?.includes('smartphone') || categoryName?.includes('tablet') ||
                                                categoryName?.includes('laptop') || categoryName?.includes('komputer') || categoryName?.includes('computer');
                        return hasUsedCondition ? <option value="used">Bekas</option> : null;
                      })()}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Highlights Produk
                  </label>
                  <input
                    type="text"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    value={form.highlights}
                    onChange={(e) => {
                      const value = e.target.value;
                      if (value.length <= 15) {
                        onChange("highlights", value);
                      }
                    }}
                    placeholder="Contoh: Gurih, Pedas atau Free size, Cotton"
                    maxLength={15}
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Karakteristik singkat produk (maksimal 15 karakter) - {form.highlights.length}/15
                  </p>
                </div>

                {/* Hide brand dropdown for automotive category since it has its own brand input */}
                {!form.categoryFields.automotive && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Brand/Merek</label>
                      {!form.useCustomBrand ? (
                        <div className="space-y-2">
                          <select
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                            value={form.brand}
                            onChange={(e) => {
                              if (e.target.value === "custom") {
                                onChange("useCustomBrand", true);
                                onChange("brand", "");
                              } else {
                                onChange("brand", e.target.value);
                              }
                            }}
                            disabled={!form.categoryId}
                          >
                            <option value="">{!form.categoryId ? "Pilih kategori terlebih dahulu" : "Pilih Brand"}</option>
                            {Array.isArray(brands) && brands.map((brand) => (
                              <option key={brand.id} value={brand.name}>{brand.name}</option>
                            ))}
                            <option value="custom">Lainnya (Input Manual)</option>
                          </select>
                          {!form.categoryId && (
                            <p className="text-xs text-gray-500">Pilih kategori terlebih dahulu untuk melihat brand yang tersedia</p>
                          )}
                        </div>
                      ) : (
                        <div className="space-y-2">
                          <input
                            type="text"
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                            value={form.customBrand}
                            onChange={(e) => onChange("customBrand", e.target.value)}
                            placeholder="Masukkan nama brand"
                          />
                          <button
                            type="button"
                            className="text-sm text-blue-600 hover:text-blue-800"
                            onClick={() => {
                              onChange("useCustomBrand", false);
                              onChange("customBrand", "");
                            }}
                          >
                            ← Kembali ke pilihan brand
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Category-Specific Fields */}
                {form.categoryFields.fashion && (
                  <div className="border-t pt-6">
                    <h3 className="text-lg font-medium text-gray-900 mb-4">Spesifikasi Fashion</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Jenis Produk <span className="text-red-500">*</span>
                        </label>
                        <select
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                          value={form.categoryFields.fashion.productType}
                          onChange={(e) => updateCategoryField('fashion', 'productType', e.target.value)}
                          required
                        >
                          <option value="">Pilih Jenis Produk</option>
                          <option value="Tas">Tas</option>
                          <option value="Aksesoris">Aksesoris</option>
                          <option value="Jam Tangan">Jam Tangan</option>
                          <option value="Baju">Baju</option>
                          <option value="Celana">Celana</option>
                          <option value="Hijab">Hijab</option>
                          <option value="Sepatu">Sepatu</option>
                          <option value="Sandal">Sandal</option>
                          <option value="Topi">Topi</option>
                          <option value="Kaos Kaki">Kaos Kaki</option>
                          <option value="Underwear">Underwear</option>
                          <option value="Jaket">Jaket</option>
                          <option value="Sweater">Sweater</option>
                          <option value="Dress">Dress</option>
                          <option value="Rok">Rok</option>
                          <option value="Kemeja">Kemeja</option>
                          <option value="Kaos">Kaos</option>
                          <option value="Blazer">Blazer</option>
                          <option value="Jas">Jas</option>
                          <option value="Scarf">Scarf</option>
                          <option value="Ikat Pinggang">Ikat Pinggang</option>
                          <option value="Dompet">Dompet</option>
                          <option value="Perhiasan">Perhiasan</option>
                          <option value="Kacamata">Kacamata</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Gender <span className="text-red-500">*</span>
                        </label>
                        <select
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                          value={form.categoryFields.fashion.gender}
                          onChange={(e) => updateCategoryField('fashion', 'gender', e.target.value)}
                          required
                        >
                          <option value="">Pilih Gender</option>
                          <option value="Pria">Pria</option>
                          <option value="Wanita">Wanita</option>
                          <option value="Unisex">Unisex</option>
                          <option value="Anak-anak">Anak-anak</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Ukuran <span className="text-red-500">*</span>
                        </label>
                        <select
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                          value={form.categoryFields.fashion.size}
                          onChange={(e) => updateCategoryField('fashion', 'size', e.target.value)}
                          required
                        >
                          <option value="">Pilih Ukuran</option>
                          <option value="XS">XS</option>
                          <option value="S">S</option>
                          <option value="M">M</option>
                          <option value="L">L</option>
                          <option value="XL">XL</option>
                          <option value="XXL">XXL</option>
                          <option value="XXXL">XXXL</option>
                          <option value="Free Size">Free Size</option>
                          <option value="36">36</option>
                          <option value="37">37</option>
                          <option value="38">38</option>
                          <option value="39">39</option>
                          <option value="40">40</option>
                          <option value="41">41</option>
                          <option value="42">42</option>
                          <option value="43">43</option>
                          <option value="44">44</option>
                          <option value="45">45</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Warna <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                          value={form.categoryFields.fashion.color}
                          onChange={(e) => updateCategoryField('fashion', 'color', e.target.value)}
                          placeholder="Contoh: Merah, Biru, Hitam"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Bahan <span className="text-red-500">*</span>
                        </label>
                        <select
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                          value={form.categoryFields.fashion.material}
                          onChange={(e) => updateCategoryField('fashion', 'material', e.target.value)}
                          required
                        >
                          <option value="">Pilih Bahan</option>
                          <option value="Cotton">Cotton</option>
                          <option value="Polyester">Polyester</option>
                          <option value="Silk">Silk</option>
                          <option value="Denim">Denim</option>
                          <option value="Wool">Wool</option>
                          <option value="Linen">Linen</option>
                          <option value="Spandex">Spandex</option>
                          <option value="Rayon">Rayon</option>
                          <option value="Nylon">Nylon</option>
                          <option value="Leather">Leather</option>
                          <option value="Canvas">Canvas</option>
                          <option value="Suede">Suede</option>
                          <option value="Rubber">Rubber</option>
                          <option value="Metal">Metal</option>
                          <option value="Plastic">Plastic</option>
                          <option value="Glass">Glass</option>
                          <option value="Lainnya">Lainnya</option>
                        </select>
                      </div>
                    </div>
                  </div>
                )}

                {form.categoryFields.gaming && (
                  <div className="border-t pt-6">
                    <h3 className="text-lg font-medium text-gray-900 mb-4">Spesifikasi Gaming</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Platform <span className="text-red-500">*</span>
                        </label>
                        <select
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                          value={form.categoryFields.gaming.platform}
                          onChange={(e) => updateCategoryField('gaming', 'platform', e.target.value)}
                          required
                        >
                          <option value="">Pilih Platform</option>
                          <option value="PC">PC</option>
                          <option value="PlayStation 5">PlayStation 5</option>
                          <option value="PlayStation 4">PlayStation 4</option>
                          <option value="PlayStation 3">PlayStation 3</option>
                          <option value="Xbox Series X/S">Xbox Series X/S</option>
                          <option value="Xbox One">Xbox One</option>
                          <option value="Nintendo Switch">Nintendo Switch</option>
                          <option value="Handheld PC">Handheld PC</option>
                          <option value="Mobile">Mobile</option>
                          <option value="Multi Platform">Multi Platform</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Genre <span className="text-red-500">*</span>
                        </label>
                        <select
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                          value={form.categoryFields.gaming.genre}
                          onChange={(e) => updateCategoryField('gaming', 'genre', e.target.value)}
                          required
                        >
                          <option value="">Pilih Genre</option>
                          <option value="Action">Action</option>
                          <option value="Adventure">Adventure</option>
                          <option value="RPG">RPG</option>
                          <option value="Strategy">Strategy</option>
                          <option value="Sports">Sports</option>
                          <option value="Racing">Racing</option>
                          <option value="Simulation">Simulation</option>
                          <option value="Puzzle">Puzzle</option>
                          <option value="Horror">Horror</option>
                          <option value="Fighting">Fighting</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Multiplayer</label>
                        <select
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                          value={form.categoryFields.gaming.multiplayer ? 'true' : 'false'}
                          onChange={(e) => updateCategoryField('gaming', 'multiplayer', e.target.value === 'true')}
                        >
                          <option value="false">Single Player</option>
                          <option value="true">Multiplayer</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Language Support</label>
                        <input
                          type="text"
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                          value={form.categoryFields.gaming.languageSupport || ''}
                          onChange={(e) => updateCategoryField('gaming', 'languageSupport', e.target.value)}
                          placeholder="Contoh: English, Indonesian, Japanese"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {form.categoryFields.electronics && (
                  <div className="border-t pt-6">
                    <h3 className="text-lg font-medium text-gray-900 mb-4">Spesifikasi Elektronik</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Jenis <span className="text-red-500">*</span>
                        </label>
                        <select
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                          value={form.categoryFields.electronics.model}
                          onChange={(e) => updateCategoryField('electronics', 'model', e.target.value)}
                          required
                        >
                          <option value="">Pilih Jenis Elektronik</option>
                          <option value="TV">TV</option>
                          <option value="Kulkas">Kulkas</option>
                          <option value="Proyektor">Proyektor</option>
                          <option value="AC">AC</option>
                          <option value="Mesin Cuci">Mesin Cuci</option>
                          <option value="Microwave">Microwave</option>
                          <option value="Rice Cooker">Rice Cooker</option>
                          <option value="Blender">Blender</option>
                          <option value="Kipas Angin">Kipas Angin</option>
                          <option value="Water Heater">Water Heater</option>
                          <option value="Vacuum Cleaner">Vacuum Cleaner</option>
                          <option value="Air Purifier">Air Purifier</option>
                          <option value="Speaker">Speaker</option>
                          <option value="Headphone">Headphone</option>
                          <option value="Smartphone">Smartphone</option>
                          <option value="Tablet">Tablet</option>
                          <option value="Laptop">Laptop</option>
                          <option value="Monitor">Monitor</option>
                          <option value="Printer">Printer</option>
                          <option value="Router">Router</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Garansi <span className="text-red-500">*</span>
                        </label>
                        <select
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                          value={form.categoryFields.electronics.warranty}
                          onChange={(e) => updateCategoryField('electronics', 'warranty', e.target.value)}
                          required
                        >
                          <option value="">Pilih Garansi</option>
                          <option value="Tidak ada garansi">Tidak ada garansi</option>
                          <option value="3 bulan">3 bulan</option>
                          <option value="6 bulan">6 bulan</option>
                          <option value="1 tahun">1 tahun</option>
                          <option value="2 tahun">2 tahun</option>
                          <option value="3 tahun">3 tahun</option>
                          <option value="Garansi seumur hidup">Garansi seumur hidup</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Warna</label>
                        <input
                          type="text"
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                          value={form.categoryFields.electronics.color || ''}
                          onChange={(e) => updateCategoryField('electronics', 'color', e.target.value)}
                          placeholder="Contoh: Hitam, Putih, Biru, Rose Gold"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Ukuran</label>
                        <input
                          type="text"
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                          value={form.categoryFields.electronics.size || ''}
                          onChange={(e) => updateCategoryField('electronics', 'size', e.target.value)}
                          placeholder="Contoh: 55 inch, 180L, 12000 BTU"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* Electronics New Category Fields */}
                {form.categoryFields.electronicsNew && (
                  <div className="border-t pt-6">
                    <h3 className="text-lg font-medium text-gray-900 mb-4">Spesifikasi Elektronik</h3>
                    <div className="grid grid-cols-1 gap-6">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Jenis <span className="text-red-500">*</span>
                        </label>
                        <select
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                          value={form.categoryFields.electronicsNew.jenis}
                          onChange={(e) => updateCategoryField('electronicsNew', 'jenis', e.target.value)}
                          required
                        >
                          <option value="">Pilih Jenis</option>
                          <option value="TV">TV</option>
                          <option value="Kulkas">Kulkas</option>
                          <option value="Proyektor">Proyektor</option>
                          <option value="AC">AC</option>
                          <option value="Mesin Cuci">Mesin Cuci</option>
                          <option value="Microwave">Microwave</option>
                          <option value="Rice Cooker">Rice Cooker</option>
                          <option value="Blender">Blender</option>
                          <option value="Kipas Angin">Kipas Angin</option>
                          <option value="Water Heater">Water Heater</option>
                          <option value="Vacuum Cleaner">Vacuum Cleaner</option>
                          <option value="Air Purifier">Air Purifier</option>
                          <option value="Dispenser">Dispenser</option>
                          <option value="Setrika">Setrika</option>
                          <option value="Hair Dryer">Hair Dryer</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Garansi <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                          value={form.categoryFields.electronicsNew.garansi}
                          onChange={(e) => updateCategoryField('electronicsNew', 'garansi', e.target.value)}
                          placeholder="Contoh: 1 tahun, 2 tahun, seumur hidup"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Warna (Opsional)
                        </label>
                        <input
                          type="text"
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                          value={form.categoryFields.electronicsNew.warna || ''}
                          onChange={(e) => updateCategoryField('electronicsNew', 'warna', e.target.value)}
                          placeholder="Contoh: Hitam, Putih, Silver"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Ukuran (Opsional)
                        </label>
                        <input
                          type="text"
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                          value={form.categoryFields.electronicsNew.ukuran || ''}
                          onChange={(e) => updateCategoryField('electronicsNew', 'ukuran', e.target.value)}
                          placeholder="Contoh: 32 inch, 50x40x30 cm"
                        />
                      </div>
                      <div className="md:col-span-2">
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Daya Listrik (Opsional)
                        </label>
                        <input
                          type="text"
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                          value={form.categoryFields.electronicsNew.dayaListrik || ''}
                          onChange={(e) => updateCategoryField('electronicsNew', 'dayaListrik', e.target.value)}
                          placeholder="Contoh: 100W, 220V, 1000W"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {form.categoryFields.beauty && (
                  <div className="border-t pt-6">
                    <h3 className="text-lg font-medium text-gray-900 mb-4">Spesifikasi Kecantikan</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Jenis Produk <span className="text-red-500">*</span>
                        </label>
                        <select
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                          value={form.categoryFields.beauty.productType}
                          onChange={(e) => updateCategoryField('beauty', 'productType', e.target.value)}
                          required
                        >
                          <option value="">Pilih Jenis Produk</option>
                          <option value="Lipstick">Lipstick</option>
                          <option value="Bedak">Bedak</option>
                          <option value="Foundation">Foundation</option>
                          <option value="Concealer">Concealer</option>
                          <option value="Blush On">Blush On</option>
                          <option value="Eyeshadow">Eyeshadow</option>
                          <option value="Eyeliner">Eyeliner</option>
                          <option value="Mascara">Mascara</option>
                          <option value="Pensil Alis">Pensil Alis</option>
                          <option value="Highlighter">Highlighter</option>
                          <option value="Bronzer">Bronzer</option>
                          <option value="Primer">Primer</option>
                          <option value="Setting Spray">Setting Spray</option>
                          <option value="BB Cream">BB Cream</option>
                          <option value="CC Cream">CC Cream</option>
                          <option value="Tinted Moisturizer">Tinted Moisturizer</option>
                          <option value="Lip Gloss">Lip Gloss</option>
                          <option value="Lip Balm">Lip Balm</option>
                          <option value="Lip Tint">Lip Tint</option>
                          <option value="Nail Polish">Nail Polish</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Warna
                        </label>
                        <input
                          type="text"
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                          value={form.categoryFields.beauty.color || ''}
                          onChange={(e) => updateCategoryField('beauty', 'color', e.target.value)}
                          placeholder="Contoh: Merah, Pink, Nude, Clear"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* Household Category Fields */}
                {form.categoryFields.household && (
                  <div className="border-t pt-6">
                    <h3 className="text-lg font-medium text-gray-900 mb-4">Spesifikasi Rumah Tangga</h3>
                    <div className="grid grid-cols-1 gap-6">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Jenis <span className="text-red-500">*</span>
                        </label>
                        <select
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                          value={form.categoryFields.household.jenis}
                          onChange={(e) => updateCategoryField('household', 'jenis', e.target.value)}
                          required
                        >
                          <option value="">Pilih Jenis</option>
                          <option value="Lampu">Lampu</option>
                          <option value="Meja Hias">Meja Hias</option>
                          <option value="Figura">Figura</option>
                          <option value="Hiasan Meja">Hiasan Meja</option>
                          <option value="Vas Bunga">Vas Bunga</option>
                          <option value="Cermin Hias">Cermin Hias</option>
                          <option value="Lukisan">Lukisan</option>
                          <option value="Jam Dinding">Jam Dinding</option>
                          <option value="Rak Hias">Rak Hias</option>
                          <option value="Tempat Lilin">Tempat Lilin</option>
                          <option value="Hiasan Dinding">Hiasan Dinding</option>
                          <option value="Patung Hias">Patung Hias</option>
                          <option value="Tempat Tissue">Tempat Tissue</option>
                          <option value="Asbak">Asbak</option>
                          <option value="Tempat Pensil">Tempat Pensil</option>
                        </select>
                      </div>
                    </div>
                  </div>
                )}

                {/* Computer Category Fields */}
                {form.categoryFields.computer && (
                  <div className="border-t pt-6">
                    <h3 className="text-lg font-medium text-gray-900 mb-4">Spesifikasi Laptop, Tablet & Komputer</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Sistem Operasi <span className="text-red-500">*</span>
                        </label>
                        <select
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                          value={form.categoryFields.computer.operatingSystem}
                          onChange={(e) => updateCategoryField('computer', 'operatingSystem', e.target.value)}
                          required
                        >
                          <option value="">Pilih Sistem Operasi</option>
                          <option value="Windows 11">Windows 11</option>
                          <option value="Windows 10">Windows 10</option>
                          <option value="macOS">macOS</option>
                          <option value="Linux">Linux</option>
                          <option value="Chrome OS">Chrome OS</option>
                          <option value="DOS">DOS</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          RAM <span className="text-red-500">*</span>
                        </label>
                        <select
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                          value={form.categoryFields.computer.ram}
                          onChange={(e) => updateCategoryField('computer', 'ram', e.target.value)}
                          required
                        >
                          <option value="">Pilih RAM</option>
                          <option value="4GB">4GB</option>
                          <option value="8GB">8GB</option>
                          <option value="16GB">16GB</option>
                          <option value="32GB">32GB</option>
                          <option value="64GB">64GB</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Storage/Memori <span className="text-red-500">*</span>
                        </label>
                        <select
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                          value={form.categoryFields.computer.memory}
                          onChange={(e) => updateCategoryField('computer', 'memory', e.target.value)}
                          required
                        >
                          <option value="">Pilih Storage</option>
                          <option value="128GB SSD">128GB SSD</option>
                          <option value="256GB SSD">256GB SSD</option>
                          <option value="512GB SSD">512GB SSD</option>
                          <option value="1TB SSD">1TB SSD</option>
                          <option value="2TB SSD">2TB SSD</option>
                          <option value="500GB HDD">500GB HDD</option>
                          <option value="1TB HDD">1TB HDD</option>
                          <option value="2TB HDD">2TB HDD</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          GPU/Kartu Grafis
                        </label>
                        <input
                          type="text"
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                          value={form.categoryFields.computer.gpu || ''}
                          onChange={(e) => updateCategoryField('computer', 'gpu', e.target.value)}
                          placeholder="Contoh: NVIDIA GTX 1650, Intel UHD Graphics"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Processor <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                          value={form.categoryFields.computer.processor}
                          onChange={(e) => updateCategoryField('computer', 'processor', e.target.value)}
                          placeholder="Contoh: Intel Core i5-1135G7, AMD Ryzen 5 5500U"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Garansi <span className="text-red-500">*</span>
                        </label>
                        <select
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                          value={form.categoryFields.computer.warranty}
                          onChange={(e) => updateCategoryField('computer', 'warranty', e.target.value)}
                          required
                        >
                          <option value="">Pilih Garansi</option>
                          <option value="Tidak ada garansi">Tidak ada garansi</option>
                          <option value="3 bulan">3 bulan</option>
                          <option value="6 bulan">6 bulan</option>
                          <option value="1 tahun">1 tahun</option>
                          <option value="2 tahun">2 tahun</option>
                          <option value="3 tahun">3 tahun</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Ukuran Layar
                        </label>
                        <input
                          type="text"
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                          value={form.categoryFields.computer.screenSize || ''}
                          onChange={(e) => updateCategoryField('computer', 'screenSize', e.target.value)}
                          placeholder="Contoh: 14 inch, 15.6 inch, 13.3 inch"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Jenis Layar
                        </label>
                        <select
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                          value={form.categoryFields.computer.screenType || ''}
                          onChange={(e) => updateCategoryField('computer', 'screenType', e.target.value)}
                        >
                          <option value="">Pilih Jenis Layar</option>
                          <option value="IPS">IPS</option>
                          <option value="OLED">OLED</option>
                          <option value="TN">TN</option>
                          <option value="VA">VA</option>
                          <option value="Retina">Retina</option>
                          <option value="AMOLED">AMOLED</option>
                        </select>
                      </div>
                    </div>
                  </div>
                )}

                {/* Mobile Category Fields */}
                {form.categoryFields.mobile && (
                  <div className="border-t pt-6">
                    <h3 className="text-lg font-medium text-gray-900 mb-4">Spesifikasi Handphone & Tablet</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Ukuran Layar <span className="text-red-500">*</span>
                        </label>
                        <select
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                          value={form.categoryFields.mobile.screenSize}
                          onChange={(e) => updateCategoryField('mobile', 'screenSize', e.target.value)}
                          required
                        >
                          <option value="">Pilih Ukuran Layar</option>
                          <option value="4.7 inch">4.7 inch</option>
                          <option value="5.0 inch">5.0 inch</option>
                          <option value="5.5 inch">5.5 inch</option>
                          <option value="6.0 inch">6.0 inch</option>
                          <option value="6.1 inch">6.1 inch</option>
                          <option value="6.5 inch">6.5 inch</option>
                          <option value="6.7 inch">6.7 inch</option>
                          <option value="7.0 inch">7.0 inch</option>
                          <option value="8.0 inch">8.0 inch</option>
                          <option value="9.7 inch">9.7 inch</option>
                          <option value="10.1 inch">10.1 inch</option>
                          <option value="11 inch">11 inch</option>
                          <option value="12.9 inch">12.9 inch</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Memori Internal <span className="text-red-500">*</span>
                        </label>
                        <select
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                          value={form.categoryFields.mobile.memory}
                          onChange={(e) => updateCategoryField('mobile', 'memory', e.target.value)}
                          required
                        >
                          <option value="">Pilih Memori</option>
                          <option value="16GB">16GB</option>
                          <option value="32GB">32GB</option>
                          <option value="64GB">64GB</option>
                          <option value="128GB">128GB</option>
                          <option value="256GB">256GB</option>
                          <option value="512GB">512GB</option>
                          <option value="1TB">1TB</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Jenis Layar <span className="text-red-500">*</span>
                        </label>
                        <select
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                          value={form.categoryFields.mobile.screenType}
                          onChange={(e) => updateCategoryField('mobile', 'screenType', e.target.value)}
                          required
                        >
                          <option value="">Pilih Jenis Layar</option>
                          <option value="IPS LCD">IPS LCD</option>
                          <option value="OLED">OLED</option>
                          <option value="AMOLED">AMOLED</option>
                          <option value="Super AMOLED">Super AMOLED</option>
                          <option value="Dynamic AMOLED">Dynamic AMOLED</option>
                          <option value="Retina">Retina</option>
                          <option value="Liquid Retina">Liquid Retina</option>
                          <option value="ProMotion">ProMotion</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Sistem Operasi <span className="text-red-500">*</span>
                        </label>
                        <select
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                          value={form.categoryFields.mobile.operatingSystem}
                          onChange={(e) => updateCategoryField('mobile', 'operatingSystem', e.target.value)}
                          required
                        >
                          <option value="">Pilih Sistem Operasi</option>
                          <option value="iOS">iOS</option>
                          <option value="Android">Android</option>
                          <option value="HarmonyOS">HarmonyOS</option>
                          <option value="iPadOS">iPadOS</option>
                        </select>
                      </div>
                    </div>
                  </div>
                )}

                {/* Sports Category Fields */}
                {form.categoryFields.sports && (
                  <div className="border-t pt-6">
                    <h3 className="text-lg font-medium text-gray-900 mb-4">Spesifikasi Olahraga</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Ukuran <span className="text-red-500">*</span>
                        </label>
                        <select
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                          value={form.categoryFields.sports.size}
                          onChange={(e) => updateCategoryField('sports', 'size', e.target.value)}
                          required
                        >
                          <option value="">Pilih Ukuran</option>
                          <option value="XS">XS</option>
                          <option value="S">S</option>
                          <option value="M">M</option>
                          <option value="L">L</option>
                          <option value="XL">XL</option>
                          <option value="XXL">XXL</option>
                          <option value="36">36</option>
                          <option value="37">37</option>
                          <option value="38">38</option>
                          <option value="39">39</option>
                          <option value="40">40</option>
                          <option value="41">41</option>
                          <option value="42">42</option>
                          <option value="43">43</option>
                          <option value="44">44</option>
                          <option value="45">45</option>
                          <option value="Free Size">Free Size</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Warna <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                          value={form.categoryFields.sports.color}
                          onChange={(e) => updateCategoryField('sports', 'color', e.target.value)}
                          placeholder="Contoh: Merah, Biru, Hitam"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Jenis <span className="text-red-500">*</span>
                        </label>
                        <select
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                          value={form.categoryFields.sports.type}
                          onChange={(e) => updateCategoryField('sports', 'type', e.target.value)}
                          required
                        >
                          <option value="">Pilih Jenis</option>
                          <option value="Sepatu Lari">Sepatu Lari</option>
                          <option value="Sepatu Futsal">Sepatu Futsal</option>
                          <option value="Sepatu Basket">Sepatu Basket</option>
                          <option value="Sepatu Badminton">Sepatu Badminton</option>
                          <option value="Sepatu Tenis">Sepatu Tenis</option>
                          <option value="Kaos Olahraga">Kaos Olahraga</option>
                          <option value="Celana Olahraga">Celana Olahraga</option>
                          <option value="Jaket Olahraga">Jaket Olahraga</option>
                          <option value="Tas Olahraga">Tas Olahraga</option>
                          <option value="Raket Badminton">Raket Badminton</option>
                          <option value="Raket Tenis">Raket Tenis</option>
                          <option value="Bola Sepak">Bola Sepak</option>
                          <option value="Bola Basket">Bola Basket</option>
                          <option value="Bola Voli">Bola Voli</option>
                          <option value="Matras Yoga">Matras Yoga</option>
                          <option value="Dumbbell">Dumbbell</option>
                          <option value="Barbel">Barbel</option>
                          <option value="Treadmill">Treadmill</option>
                          <option value="Sepeda Statis">Sepeda Statis</option>
                        </select>
                      </div>
                    </div>
                  </div>
                )}

                {/* Automotive Category Fields */}
                {form.categoryFields.automotive && (
                  <div className="border-t pt-6">
                    <h3 className="text-lg font-medium text-gray-900 mb-4">Spesifikasi Otomotif</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Jenis <span className="text-red-500">*</span>
                        </label>
                        <select
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                          value={form.categoryFields.automotive.jenis}
                          onChange={(e) => updateCategoryField('automotive', 'jenis', e.target.value)}
                          required
                        >
                          <option value="">Pilih Jenis</option>
                          <option value="Oli Mesin">Oli Mesin</option>
                          <option value="Ban">Ban</option>
                          <option value="Aki">Aki</option>
                          <option value="Kampas Rem">Kampas Rem</option>
                          <option value="Filter Udara">Filter Udara</option>
                          <option value="Filter Oli">Filter Oli</option>
                          <option value="Busi">Busi</option>
                          <option value="Lampu">Lampu</option>
                          <option value="Wiper">Wiper</option>
                          <option value="Velg">Velg</option>
                          <option value="Knalpot">Knalpot</option>
                          <option value="Radiator">Radiator</option>
                          <option value="Kopling">Kopling</option>
                          <option value="Shock Breaker">Shock Breaker</option>
                          <option value="Per">Per</option>
                          <option value="Bearing">Bearing</option>
                          <option value="V-Belt">V-Belt</option>
                          <option value="Timing Belt">Timing Belt</option>
                          <option value="Water Pump">Water Pump</option>
                          <option value="Fuel Pump">Fuel Pump</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Brand/Merek
                        </label>
                        <select
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                          value={form.categoryFields.automotive.brand || ''}
                          onChange={(e) => updateCategoryField('automotive', 'brand', e.target.value)}
                        >
                          <option value="">Pilih Brand</option>
                          <option value="Toyota">Toyota</option>
                          <option value="Honda">Honda</option>
                          <option value="Suzuki">Suzuki</option>
                          <option value="Daihatsu">Daihatsu</option>
                          <option value="Mitsubishi">Mitsubishi</option>
                          <option value="Nissan">Nissan</option>
                          <option value="Mazda">Mazda</option>
                          <option value="Isuzu">Isuzu</option>
                          <option value="Hino">Hino</option>
                          <option value="Yamaha">Yamaha</option>
                          <option value="Kawasaki">Kawasaki</option>
                          <option value="Bridgestone">Bridgestone</option>
                          <option value="Michelin">Michelin</option>
                          <option value="Dunlop">Dunlop</option>
                          <option value="Pirelli">Pirelli</option>
                          <option value="Continental">Continental</option>
                          <option value="Goodyear">Goodyear</option>
                          <option value="Yokohama">Yokohama</option>
                          <option value="Falken">Falken</option>
                          <option value="Toyo">Toyo</option>
                          <option value="Nankang">Nankang</option>
                        </select>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Step 2: Price & Stock */}
          {currentStep === 2 && (
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-6">Harga & Stok</h2>
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Harga Jual <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <span className="absolute left-3 top-2 text-gray-500">Rp</span>
                      <input
                        type="number"
                        className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        value={form.price}
                        onChange={(e) => onChange("price", e.target.value)}
                        placeholder="0"
                        min="0"
                        required
                      />
                    </div>
                    <p className="text-xs text-gray-500 mt-1">Masukkan harga tanpa titik atau koma</p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Stok <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      value={form.stock}
                      onChange={(e) => onChange("stock", e.target.value)}
                      placeholder="0"
                      min="0"
                      required
                    />
                    <p className="text-xs text-gray-500 mt-1">Jumlah produk yang tersedia</p>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Berat (kg)
                  </label>
                  <input
                    type="number"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    value={form.weight}
                    onChange={(e) => onChange("weight", e.target.value)}
                    placeholder="0.0"
                    min="0"
                    step="0.1"
                  />
                  <p className="text-xs text-gray-500 mt-1">Berat produk untuk perhitungan ongkos kirim</p>
                </div>
              </div>
            </div>
          )}

          {/* Step 3: Description & Photos */}
          {currentStep === 3 && (
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-6">Deskripsi & Foto Produk</h2>
              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Deskripsi Produk <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    rows={6}
                    value={form.description}
                    onChange={(e) => onChange("description", e.target.value)}
                    placeholder="Jelaskan produk Anda secara detail. Minimal 50 karakter."
                    required
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    {form.description.length}/50 karakter minimum
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Foto Produk
                  </label>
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
                      <svg className="mx-auto h-12 w-12 text-gray-400" stroke="currentColor" fill="none" viewBox="0 0 48 48">
                        <path d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8m-12 4h.02" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                      <div className="mt-4">
                        <p className="text-sm text-gray-600">
                          <span className="font-medium text-blue-600 hover:text-blue-500">Klik untuk upload</span> atau drag and drop
                        </p>
                        <p className="text-xs text-gray-500">PNG, JPG, GIF hingga 5MB (maksimal 10 foto)</p>
                      </div>
                    </label>
                  </div>

                  {/* Image Preview */}
                  {form.imagePreviewUrls.length > 0 && (
                    <div className="mt-4">
                      <p className="text-sm font-medium text-gray-700 mb-2">Preview Foto ({form.imagePreviewUrls.length}/10)</p>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        {form.imagePreviewUrls.map((url, index) => (
                          <div key={index} className="relative">
                            <img
                              src={url}
                              alt={`Preview ${index + 1}`}
                              className="w-full h-24 object-cover rounded-lg border border-gray-200"
                            />
                            <button
                              type="button"
                              onClick={() => removeImage(index)}
                              className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs hover:bg-red-600"
                            >
                              ×
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Navigation Buttons */}
          <div className="flex justify-between mt-8">
            <button
              type="button"
              onClick={() => {
                if (currentStep > 1) {
                  setCurrentStep(currentStep - 1);
                  setError("");
                }
              }}
              className={`px-6 py-2 border border-gray-300 rounded-lg text-sm font-medium ${
                currentStep === 1 
                  ? 'text-gray-400 cursor-not-allowed' 
                  : 'text-gray-700 hover:bg-gray-50'
              }`}
              disabled={currentStep === 1}
            >
              Sebelumnya
            </button>

            {currentStep < 3 ? (
              <button
                type="button"
                onClick={() => {
                  if (validateStep(currentStep)) {
                    setCurrentStep(currentStep + 1);
                  }
                }}
                className="px-6 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
              >
                Selanjutnya
              </button>
            ) : (
              <button
                type="submit"
                disabled={isCreating}
                className="px-6 py-2 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
              >
                {isCreating ? (
                  <>
                    <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Menyimpan...
                  </>
                ) : (
                  'Simpan Produk'
                )}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}