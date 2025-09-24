# Seller Data Isolation Endpoints

Dokumentasi endpoint API khusus untuk isolasi data seller di aplikasi BETI.

## Endpoint Produk Seller

### GET /api/products/seller/products/
**Deskripsi:** Mendapatkan daftar produk milik seller yang sedang login
**Autentikasi:** Required (JWT Token)
**Response:** Daftar produk dengan pagination

### POST /api/products/seller/products/
**Deskripsi:** Membuat produk baru (otomatis assign ke seller yang login)
**Autentikasi:** Required (JWT Token)
**Body:** Data produk (seller akan otomatis di-set)

### PUT/PATCH /api/products/seller/products/{id}/
**Deskripsi:** Update produk milik seller
**Autentikasi:** Required (JWT Token)
**Catatan:** Hanya bisa update produk milik sendiri

### DELETE /api/products/seller/products/{id}/
**Deskripsi:** Hapus produk milik seller
**Autentikasi:** Required (JWT Token)
**Catatan:** Hanya bisa hapus produk milik sendiri

## Endpoint Pesanan Seller

### GET /api/orders/seller/orders/
**Deskripsi:** Mendapatkan daftar pesanan yang berisi produk milik seller
**Autentikasi:** Required (JWT Token)
**Response:** Daftar pesanan dengan pagination

### GET /api/orders/seller/order-items/
**Deskripsi:** Mendapatkan daftar item pesanan dari produk milik seller
**Autentikasi:** Required (JWT Token)
**Response:** Daftar item pesanan dengan detail produk

## Endpoint Produk Umum (dengan Filter Seller)

### GET /api/products/products/?seller={seller_id}
**Deskripsi:** Mendapatkan produk dengan filter seller tertentu
**Autentikasi:** Optional
**Parameter:** seller - ID seller untuk filter

## Keamanan Data

1. **Autentikasi JWT:** Semua endpoint seller memerlukan token autentikasi
2. **User-based Filtering:** Data difilter berdasarkan user yang sedang login
3. **Foreign Key Constraints:** Relasi database memastikan integritas data
4. **Permission Classes:** IsAuthenticated untuk semua endpoint seller

## Contoh Penggunaan

```javascript
// Frontend - Mendapatkan produk seller
const products = await sellerApi.getProducts(sellerId);

// Frontend - Mendapatkan pesanan seller
const orders = await sellerApi.getOrders(sellerId);
```

```python
# Dashboard - Mendapatkan produk seller
products = api_client.get_products(seller_id=seller_id)

# Dashboard - Mendapatkan pesanan seller
orders = api_client.get_orders(seller_id=seller_id)
```

## Isolasi Data Terjamin

✅ **Produk:** Seller hanya bisa melihat/mengelola produk milik sendiri
✅ **Pesanan:** Seller hanya bisa melihat pesanan yang berisi produk mereka
✅ **Buyer:** Customer hanya bisa melihat pesanan/keranjang milik sendiri
✅ **Database Level:** Foreign key constraints memastikan integritas
✅ **API Level:** Permission dan filtering di setiap endpoint
✅ **Frontend Level:** Token-based authentication dan session management