# UI/UX Design System & Consistency Guide

## 🎨 Design System Overview

Aplikasi ini menggunakan design system yang konsisten dengan komponen-komponen yang sudah terdefinisi dengan baik. Berikut adalah panduan untuk memastikan konsistensi UI/UX di seluruh aplikasi.

## 🎯 Core Design Principles

### 1. **Mobile-First Approach**
- Semua komponen dirancang dengan pendekatan mobile-first
- Minimum touch target: 44px x 44px
- Font size minimum 16px untuk mencegah zoom di iOS
- Responsive breakpoints: 640px (sm), 768px (md), 1024px (lg), 1280px (xl)

### 2. **Consistent Color Palette**
```css
/* Primary Colors */
--primary: #2563eb (Blue)
--primary-hover: #1d4ed8
--primary-light: #dbeafe

/* Secondary Colors */
--secondary: #7c3aed (Purple)
--secondary-hover: #6d28d9
--secondary-light: #ede9fe

/* Accent Colors */
--accent: #059669 (Green)
--accent-hover: #047857
--accent-light: #d1fae5

/* Status Colors */
--success: #10b981
--warning: #f59e0b
--error: #ef4444
--info: #3b82f6
```

### 3. **Typography Scale**
- Base font: Geist Sans (system fallback)
- Responsive text sizing dengan utility classes
- Line height: 1.6 untuk readability

### 4. **Spacing & Layout**
- Consistent padding: 0.5rem, 1rem, 1.5rem, 2rem
- Border radius: 0.375rem (sm), 0.5rem (base), 0.75rem (md), 1rem (lg)
- Shadow levels: sm, base, md, lg

## 🧩 Component Library

### 1. **Buttons** (`TouchFriendlyButton.tsx`)
```typescript
// Variants
"primary" | "secondary" | "outline" | "ghost" | "destructive"

// Sizes
"sm" | "md" | "lg" | "xl"

// Usage
<TouchFriendlyButton variant="primary" size="md">
  Click Me
</TouchFriendlyButton>
```

### 2. **Input Fields** (`Input.tsx`)
```typescript
// Variants
"default" | "filled" | "outlined"

// Sizes
"sm" | "md" | "lg"

// Usage
<Input 
  label="Email" 
  variant="default" 
  size="md" 
  error="Error message"
/>
```

### 3. **Cards** (`Card.tsx`)
```typescript
// Variants
"default" | "elevated" | "outlined" | "glass"

// Padding
"none" | "sm" | "md" | "lg" | "xl"

// Usage
<Card variant="default" padding="md" hover={true}>
  Content
</Card>
```

### 4. **Loading States**
- `LoadingSpinner.tsx` - Untuk loading indicators
- `SkeletonLoader.tsx` - Untuk skeleton loading
- Consistent animation durations: 150ms, 300ms, 500ms

## 🌍 Internationalization

### Theme Context (`ThemeContext.tsx`)
- Mendukung 3 bahasa: Indonesia (id), English (en), Malaysia (ms)
- Semua text harus menggunakan translation keys
- Consistent naming convention untuk keys

```typescript
// Usage
const { t } = useTheme();
<h1>{t('home.hero.title1')}</h1>
```

## 📱 Mobile Optimization

### CSS Classes untuk Mobile
```css
.mobile-button     /* Touch-friendly buttons */
.mobile-input      /* Prevents zoom on iOS */
.mobile-grid       /* Responsive grid */
.mobile-nav        /* Bottom navigation */
.mobile-card       /* Optimized card spacing */
.safe-area-bottom  /* Handle safe areas */
.touch-target      /* Minimum touch size */
```

## 🎨 Styling Guidelines

### 1. **Consistent Class Usage**
- Gunakan utility classes yang sudah didefinisi
- Hindari inline styles
- Gunakan CSS variables untuk colors
- Konsisten dengan spacing scale

### 2. **Component Structure**
```typescript
// Template struktur komponen
interface ComponentProps {
  variant?: "default" | "alternative";
  size?: "sm" | "md" | "lg";
  className?: string;
  // ... other props
}

const Component = ({ variant = "default", size = "md", className, ...props }) => {
  const baseClasses = "base-styling";
  const variants = {
    default: "default-styling",
    alternative: "alternative-styling"
  };
  
  return (
    <div className={cn(baseClasses, variants[variant], className)}>
      {/* content */}
    </div>
  );
};
```

### 3. **Animation & Transitions**
- Gunakan consistent transition durations
- Hover effects: `hover:shadow-md hover:-translate-y-1`
- Active states: `active:scale-95`
- Focus states: `focus:ring-2 focus:ring-offset-2`

## 🔧 Development Guidelines

### 1. **Sebelum Membuat Komponen Baru**
- ✅ Cek apakah komponen serupa sudah ada
- ✅ Gunakan design tokens yang sudah ada
- ✅ Ikuti naming convention yang konsisten
- ✅ Implementasikan responsive design
- ✅ Tambahkan proper TypeScript types

### 2. **Saat Memodifikasi Komponen Existing**
- ✅ Pastikan tidak merusak usage yang sudah ada
- ✅ Maintain backward compatibility
- ✅ Update dokumentasi jika diperlukan
- ✅ Test di berbagai screen sizes

### 3. **Code Review Checklist**
- ✅ Konsisten dengan design system
- ✅ Mobile-friendly
- ✅ Accessible (ARIA labels, keyboard navigation)
- ✅ Performance optimized
- ✅ Proper error handling

## 🎯 Best Practices

### 1. **Consistency Rules**
- **SELALU** gunakan komponen yang sudah ada sebelum membuat yang baru
- **SELALU** ikuti color palette yang sudah didefinisi
- **SELALU** gunakan spacing scale yang konsisten
- **SELALU** test di mobile dan desktop
- **SELALU** gunakan translation keys untuk text

### 2. **Performance**
- Lazy load komponen yang berat
- Optimize images dengan proper sizing
- Gunakan skeleton loading untuk better UX
- Minimize re-renders dengan proper memoization

### 3. **Accessibility**
- Proper semantic HTML
- ARIA labels untuk interactive elements
- Keyboard navigation support
- Color contrast compliance
- Screen reader friendly

## 🚀 Quick Reference

### Komponen Utama
- `TouchFriendlyButton` - Untuk semua buttons
- `Input` - Untuk form inputs
- `Card` - Untuk containers
- `LoadingSpinner` - Untuk loading states
- `SkeletonLoader` - Untuk skeleton loading
- `ResponsiveContainer` - Untuk layout containers
- `LanguageSwitcher` - Untuk language switching

### CSS Utilities
- `.btn`, `.btn-primary`, `.btn-secondary` - Button styles
- `.card` - Card styling
- `.input` - Input styling
- `.mobile-*` - Mobile-specific utilities
- `.responsive-text-*` - Responsive typography
- `.line-clamp-*` - Text truncation

### Color Variables
- `var(--primary)`, `var(--secondary)`, `var(--accent)`
- `var(--success)`, `var(--warning)`, `var(--error)`
- `var(--gray-*)` - Gray scale
- `var(--background)`, `var(--foreground)`

---

**💡 Tip**: Selalu refer ke file ini sebelum membuat atau memodifikasi komponen UI untuk memastikan konsistensi di seluruh aplikasi!