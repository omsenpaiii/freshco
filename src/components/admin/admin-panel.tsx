'use client'

import { useMemo, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { motion } from 'motion/react'
import { Package, Plus, RefreshCw, Save, Search, Shapes, Trash2, Upload } from 'lucide-react'
import { formatAUD } from '@/lib/store'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import type { AdminCatalogCategory as Category, AdminCatalogProduct as Product } from '@/lib/admin-types'

type CategoryFormState = {
  name: string
  slug: string
  description: string
  image_url: string
  image_source_url: string
  image_license: string
}

type ProductFormState = {
  name: string
  slug: string
  description: string
  price: string
  compare_at_price: string
  sku: string
  inventory_quantity: string
  category_id: string
  images: string
  is_featured: boolean
  is_trending: boolean
  brand: string
  unit: string
  subcategory_1: string
  subcategory_2: string
  status: 'draft' | 'published'
  image_match_status: 'unverified' | 'verified'
  product_source_url: string
  image_source_url: string
  image_license: string
  draft_reason: string
  variants: string
}

const emptyCategoryForm: CategoryFormState = {
  name: '',
  slug: '',
  description: '',
  image_url: '',
  image_source_url: '',
  image_license: '',
}

const emptyProductForm: ProductFormState = {
  name: '',
  slug: '',
  description: '',
  price: '',
  compare_at_price: '',
  sku: '',
  inventory_quantity: '0',
  category_id: '',
  images: '',
  is_featured: false,
  is_trending: false,
  brand: '',
  unit: 'EA',
  subcategory_1: '',
  subcategory_2: '',
  status: 'draft',
  image_match_status: 'unverified',
  product_source_url: '',
  image_source_url: '',
  image_license: '',
  draft_reason: '',
  variants: JSON.stringify([{ title: 'Default', sku: '', weight_grams: null, price: 0, inventory_quantity: 100, is_default: true }], null, 2),
}

function categoryToForm(category: Category): CategoryFormState {
  return {
    name: category.name,
    slug: category.slug,
    description: category.description || '',
    image_url: category.image_url || '',
    image_source_url: category.image_source_url || '',
    image_license: category.image_license || '',
  }
}

function productToForm(product: Product): ProductFormState {
  const defaultVariant = product.product_variants.find((variant) => variant.is_default) || product.product_variants[0]
  return {
    name: product.name,
    slug: product.slug,
    description: product.description || '',
    price: String(product.price),
    compare_at_price:
      product.compare_at_price == null ? '' : String(product.compare_at_price),
    sku: product.sku || '',
    inventory_quantity: String(defaultVariant?.inventory_quantity ?? product.inventory_quantity),
    category_id: product.category_id == null ? '' : String(product.category_id),
    images: (product.images || []).join('\n'),
    is_featured: product.is_featured,
    is_trending: product.is_trending,
    brand: product.brand || '',
    unit: product.unit || 'EA',
    subcategory_1: product.subcategory_1 || '',
    subcategory_2: product.subcategory_2 || '',
    status: product.status || 'draft',
    image_match_status: product.image_match_status || 'unverified',
    product_source_url: product.product_source_url || '',
    image_source_url: product.image_source_url || '',
    image_license: product.image_license || '',
    draft_reason: product.draft_reason || '',
    variants: JSON.stringify(product.product_variants || [], null, 2),
  }
}

// The database derives product pricing/SKU from the default variant. Keep the
// convenient fields in sync so changing a visible price really changes checkout.
function syncDefaultVariant(current: ProductFormState, field: 'price' | 'sku' | 'inventory_quantity', value: string): ProductFormState {
  try {
    const variants = JSON.parse(current.variants) as Array<Record<string, unknown>>
    const defaultIndex = Math.max(0, variants.findIndex((variant) => variant.is_default))
    return {
      ...current,
      [field]: value,
      variants: JSON.stringify(variants.map((variant, index) => index === defaultIndex
        ? { ...variant, [field]: field === 'sku' ? value : value === '' ? 0 : Number(value) }
        : variant), null, 2),
    }
  } catch {
    return { ...current, [field]: value }
  }
}

// Preserve database IDs and any other existing fields when editing options.
// The server remains responsible for validating and saving the complete list.
function editVariants(current: ProductFormState, update: (variants: Array<Record<string, unknown>>) => Array<Record<string, unknown>>): ProductFormState {
  try {
    const parsed: unknown = JSON.parse(current.variants)
    if (!Array.isArray(parsed) || parsed.length === 0 || parsed.some((item) => !item || typeof item !== 'object')) return current
    const variants = update(parsed as Array<Record<string, unknown>>)
    const defaultVariant = variants.find((variant) => variant.is_default) || variants[0]
    return {
      ...current,
      variants: JSON.stringify(variants, null, 2),
      price: String(defaultVariant.price ?? ''),
      sku: String(defaultVariant.sku ?? ''),
      inventory_quantity: String(defaultVariant.inventory_quantity ?? ''),
    }
  } catch {
    return current
  }
}

function readVariants(value: string): Array<Record<string, unknown>> | null {
  try {
    const parsed: unknown = JSON.parse(value)
    return Array.isArray(parsed) && parsed.length > 0 && parsed.every((item) => item && typeof item === 'object')
      ? parsed as Array<Record<string, unknown>> : null
  } catch {
    return null
  }
}

async function uploadAsset(file: File, folder: 'products' | 'categories') {
  const body = new FormData()
  body.append('file', file)
  body.append('folder', folder)

  const response = await fetch('/api/admin/upload', {
    method: 'POST',
    body,
  })

  const json = await response.json()

  if (!response.ok) {
    throw new Error(json.error || 'Upload failed')
  }

  return json.url as string
}

export default function AdminPanel({
  initialCategories,
  initialProducts,
  adminEmail,
}: {
  initialCategories: Category[]
  initialProducts: Product[]
  adminEmail: string
}) {
  const router = useRouter()
  const [categories, setCategories] = useState<Category[]>(initialCategories)
  const [products, setProducts] = useState<Product[]>(initialProducts)
  const [categoryForm, setCategoryForm] = useState<CategoryFormState>(emptyCategoryForm)
  const [productForm, setProductForm] = useState<ProductFormState>(emptyProductForm)
  const [editingCategoryId, setEditingCategoryId] = useState<number | null>(null)
  const [editingProductId, setEditingProductId] = useState<number | null>(null)
  const [categorySearch, setCategorySearch] = useState('')
  const [productSearch, setProductSearch] = useState('')
  const [feedback, setFeedback] = useState<string>('')
  const [error, setError] = useState<string>('')
  const [busy, setBusy] = useState(false)
  const [uploadingField, setUploadingField] = useState<'category' | 'product' | null>(null)
  const editableVariants = useMemo(() => readVariants(productForm.variants), [productForm.variants])

  const filteredCategories = useMemo(() => {
    const query = categorySearch.trim().toLowerCase()
    if (!query) return categories
    return categories.filter((category) => {
      return (
        category.name.toLowerCase().includes(query) ||
        category.slug.toLowerCase().includes(query)
      )
    })
  }, [categories, categorySearch])

  const filteredProducts = useMemo(() => {
    const query = productSearch.trim().toLowerCase()
    if (!query) return products
    return products.filter((product) => {
      return (
        product.name.toLowerCase().includes(query) ||
        product.slug.toLowerCase().includes(query) ||
        (product.sku || '').toLowerCase().includes(query)
      )
    })
  }, [products, productSearch])

  async function submitCategory(event: React.FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError('')
    setFeedback('')

    const response = await fetch(
      editingCategoryId
        ? `/api/admin/categories/${editingCategoryId}`
        : '/api/admin/categories',
      {
        method: editingCategoryId ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(categoryForm),
      }
    )

    const json = await response.json()
    setBusy(false)

    if (!response.ok) {
      setError(json.error || 'Could not save category.')
      return
    }

    const nextCategory = json.category as Category
    setCategories((current) => {
      if (editingCategoryId) {
        return current.map((item) => (item.id === nextCategory.id ? nextCategory : item))
      }

      return [nextCategory, ...current]
    })

    setCategoryForm(emptyCategoryForm)
    setEditingCategoryId(null)
    setFeedback(editingCategoryId ? 'Category updated.' : 'Category created.')
    router.refresh()
  }

  async function submitProduct(event: React.FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError('')
    setFeedback('')

    const response = await fetch(
      editingProductId ? `/api/admin/products/${editingProductId}` : '/api/admin/products',
      {
        method: editingProductId ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(productForm),
      }
    )

    const json = await response.json()
    setBusy(false)

    if (!response.ok) {
      setError(json.error || 'Could not save product.')
      return
    }

    const nextProduct = json.product as Product
    setProducts((current) => {
      if (editingProductId) {
        return current.map((item) => (item.id === nextProduct.id ? nextProduct : item))
      }

      return [nextProduct, ...current]
    })

    setProductForm(emptyProductForm)
    setEditingProductId(null)
    setFeedback(editingProductId ? 'Product updated.' : 'Product created.')
    router.refresh()
  }

  async function deleteCategory(id: number) {
    if (!window.confirm('Delete this empty category? Categories containing products cannot be deleted.')) {
      return
    }

    setBusy(true)
    setError('')
    setFeedback('')

    const response = await fetch(`/api/admin/categories/${id}`, { method: 'DELETE' })
    const json = await response.json()
    setBusy(false)

    if (!response.ok) {
      setError(json.error || 'Could not delete category.')
      return
    }

    setCategories((current) => current.filter((item) => item.id !== id))
    setProducts((current) =>
      current.map((item) => (item.category_id === id ? { ...item, category_id: null, categories: null } : item))
    )
    setFeedback('Category deleted.')
    router.refresh()
  }

  async function deleteProduct(id: number) {
    if (!window.confirm('Retire this product from the storefront? It will remain in the admin catalog and existing orders will be preserved.')) {
      return
    }

    setBusy(true)
    setError('')
    setFeedback('')

    const response = await fetch(`/api/admin/products/${id}`, { method: 'DELETE' })
    const json = await response.json()
    setBusy(false)

    if (!response.ok) {
      setError(json.error || 'Could not delete product.')
      return
    }

    setProducts((current) => current.map((item) => item.id === id
      ? { ...item, status: 'draft', inventory_quantity: 0, product_variants: item.product_variants.map((variant) => ({ ...variant, inventory_quantity: 0, is_default: false })) }
      : item))
    setFeedback('Product retired. It remains available in the admin catalog.')
    router.refresh()
  }

  async function handleImageUpload(
    event: React.ChangeEvent<HTMLInputElement>,
    target: 'category' | 'product'
  ) {
    const file = event.target.files?.[0]
    if (!file) return

    setUploadingField(target)
    setError('')
    setFeedback('')

    try {
      const url = await uploadAsset(file, target === 'category' ? 'categories' : 'products')
      if (target === 'category') {
        setCategoryForm((current) => ({ ...current, image_url: url }))
      } else {
        setProductForm((current) => ({
          ...current,
          images: current.images.trim() ? `${current.images.trim()}\n${url}` : url,
        }))
      }
      setFeedback('Image uploaded and linked.')
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : 'Upload failed.')
    } finally {
      setUploadingField(null)
      event.target.value = ''
    }
  }

  return (
    <main className="bg-[linear-gradient(180deg,var(--fresh-cloud)_0%,#fff_18%,#fff8ec_100%)] py-10 md:py-14">
      <div className="site-container">
        <section className="rounded-[2rem] border border-primary/10 bg-white p-6 shadow-[0_26px_70px_-44px_rgba(41,101,241,0.38)] md:p-8">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <span className="red-stamp">FreshCo Admin</span>
              <h1 className="section-title max-w-3xl">Manage the live Melbourne storefront.</h1>
              <p className="section-copy max-w-3xl">
                Update product names, descriptions, pricing, inventory, category structure and
                image assets from one place. Signed in as {adminEmail}.
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              {[
                ['Products', String(products.length)],
                ['Categories', String(categories.length)],
                ['Inventory units', String(products.reduce((sum, item) => sum + item.inventory_quantity, 0))],
              ].map(([label, value]) => (
                <div key={label} className="rounded-[1.4rem] border border-primary/10 bg-brand-cloud/75 px-5 py-4">
                  <p className="text-[0.7rem] font-extrabold uppercase tracking-[0.16em] text-primary/80">{label}</p>
                  <p className="mt-2 font-heading text-2xl font-bold text-brand-ink">{value}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section aria-labelledby="admin-guide-title" className="mt-6 rounded-3xl border border-primary/15 bg-white p-6 md:p-8">
          <h2 id="admin-guide-title" className="font-heading text-2xl font-bold text-brand-ink">Your admin quick guide</h2>
          <div className="mt-4 grid gap-5 text-sm leading-7 text-content-muted md:grid-cols-2">
            <div><h3 className="font-bold text-brand-ink">Products, prices & availability</h3><p>Search a product and choose Edit. Update its name, description, category, brand, product types, default price, stock and photos, then Save. Leave price at 0 to display “Price pending”; it cannot be purchased until a price and stock are set.</p></div>
            <div><h3 className="font-bold text-brand-ink">Activate or hide an item</h3><p>Draft items are dormant and hidden from shoppers. To make an item visible, choose Published and confirm its image is relevant. To hide it, choose Draft. Retire removes it from sale while keeping its record and existing orders.</p></div>
            <div><h3 className="font-bold text-brand-ink">Variants & collections</h3><p>The default price, SKU and stock fields update the default option automatically. Add other pack sizes or weights in Product options; each needs its own SKU, price and stock. Use Categories to update collection names, descriptions and artwork; only empty categories can be deleted.</p></div>
            <div><h3 className="font-bold text-brand-ink">Image permissions</h3><p>Use your own, licensed or supplier-authorised images and record the source and permission notes below. A relevant image or a Google result is not copyright clearance. This panel manages the catalogue; it does not manage Stripe payments or refunds.</p></div>
          </div>
          <p className="mt-5 border-t border-border pt-4 text-sm font-semibold text-brand-ink">{products.filter((product) => product.status === 'draft').length} dormant items · {products.filter((product) => product.status === 'published' && product.price <= 0).length} published items awaiting a price</p>
          <p className="mt-4 text-sm text-content-muted">See the latest checkout attempts and collection contacts in <Link href="/admin/orders" className="font-bold text-primary underline">Orders &amp; customer contacts</Link>. Confirm payment before preparing an order. Refunds are managed in Stripe.</p>
        </section>

        <div className="mt-6 flex min-h-8 items-center gap-3 text-sm">
          {feedback ? <p className="font-semibold text-brand-green">{feedback}</p> : null}
          {error ? <p className="font-semibold text-brand-red">{error}</p> : null}
          {busy ? <p className="font-semibold text-primary">Saving changes…</p> : null}
        </div>

        <Tabs defaultValue="products" className="mt-6 space-y-6">
          <TabsList className="grid w-full grid-cols-2 rounded-full bg-white p-1 shadow-[0_14px_40px_-34px_rgba(23,33,58,.45)] md:w-[360px]">
            <TabsTrigger value="products" className="rounded-full">
              <Package className="size-4" />
              Products
            </TabsTrigger>
            <TabsTrigger value="categories" className="rounded-full">
              <Shapes className="size-4" />
              Categories
            </TabsTrigger>
          </TabsList>

          <TabsContent value="products">
            <div className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
              <section className="brand-card p-5 md:p-6">
                <div className="flex flex-col gap-4 border-b border-border/70 pb-5 md:flex-row md:items-center md:justify-between">
                  <div>
                    <h2 className="font-heading text-2xl font-bold">Product catalogue</h2>
                    <p className="mt-1 text-sm text-content-muted">Edit existing lines or review inventory at a glance.</p>
                  </div>
                  <label className="relative block md:w-72">
                    <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-primary" />
                    <Input
                      value={productSearch}
                      onChange={(event) => setProductSearch(event.target.value)}
                      placeholder="Search products or SKU"
                      className="h-11 rounded-full pl-11"
                    />
                  </label>
                </div>

                <div className="mt-5 space-y-3">
                  {filteredProducts.map((product) => (
                    <motion.article
                      key={product.id}
                      layout
                      className="grid gap-4 rounded-[1.5rem] border border-border/80 bg-white p-4 shadow-[0_14px_32px_-30px_rgba(23,33,58,.45)] md:grid-cols-[92px_1fr_auto]"
                    >
                      <div className="relative h-24 overflow-hidden rounded-[1.2rem] bg-brand-cloud">
                        <Image
                          src={product.images?.[0] || 'https://images.unsplash.com/photo-1540420773420-3366772f4999?q=80&w=300'}
                          alt={product.name}
                          fill
                          className="object-cover"
                          sizes="92px"
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-heading text-xl font-bold text-brand-ink">{product.name}</h3>
                          <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${product.status === 'published' ? 'bg-green-50 text-green-800' : 'bg-amber-50 text-amber-800'}`}>{product.status === 'published' ? 'Published' : 'Draft · dormant'}</span>
                          {product.is_featured ? <span className="rounded-full bg-brand-amber px-2 py-1 text-[10px] font-extrabold uppercase tracking-[0.14em] text-brand-ink">Featured</span> : null}
                          {product.is_trending ? <span className="rounded-full bg-brand-red/10 px-2 py-1 text-[10px] font-extrabold uppercase tracking-[0.14em] text-brand-red">Trending</span> : null}
                        </div>
                        <p className="mt-1 text-xs font-semibold uppercase tracking-[0.14em] text-primary/80">
                          {product.categories?.name || 'Uncategorized'}
                        </p>
                        <p className="mt-3 line-clamp-2 text-sm leading-6 text-content-muted">
                          {(product.description || '').replace(/<[^>]+>/g, ' ')}
                        </p>
                        <div className="mt-4 flex flex-wrap items-center gap-3 text-sm font-semibold text-content-muted">
                          <span>{product.price > 0 ? formatAUD(product.price) : 'Price pending'}</span>
                          <span>Inventory {product.inventory_quantity}</span>
                          <span>SKU {product.sku || 'Not set'}</span>
                        </div>
                      </div>
                      <div className="flex flex-row gap-2 md:flex-col">
                        <Button
                          variant="outline"
                          className="rounded-full"
                          onClick={() => {
                            setEditingProductId(product.id)
                            setProductForm(productToForm(product))
                            window.scrollTo({ top: 0, behavior: 'smooth' })
                          }}
                        >
                          <Save className="size-4" />
                          Edit
                        </Button>
                        <Button
                          variant="outline"
                          className="rounded-full text-brand-red hover:text-brand-red"
                          onClick={() => deleteProduct(product.id)}
                        >
                          <Trash2 className="size-4" />
                          Retire
                        </Button>
                      </div>
                    </motion.article>
                  ))}
                </div>
              </section>

              <section className="brand-card p-5 md:p-6">
                <div className="flex items-center justify-between border-b border-border/70 pb-5">
                  <div>
                    <h2 className="font-heading text-2xl font-bold">
                      {editingProductId ? 'Edit product' : 'Create product'}
                    </h2>
                    <p className="mt-1 text-sm text-content-muted">
                      Add new products, refresh photos, update descriptions and manage stock.
                    </p>
                  </div>
                  {editingProductId ? (
                    <Button
                      variant="outline"
                      className="rounded-full"
                      onClick={() => {
                        setEditingProductId(null)
                        setProductForm(emptyProductForm)
                      }}
                    >
                      <RefreshCw className="size-4" />
                      Reset
                    </Button>
                  ) : null}
                </div>

                <form onSubmit={submitProduct} className="mt-5 space-y-4">
                  <div className="grid gap-4 md:grid-cols-2">
                    <label className="text-xs font-bold text-brand-ink">
                      Product name
                      <Input value={productForm.name} onChange={(event) => setProductForm((current) => ({ ...current, name: event.target.value }))} className="mt-2 h-11" required />
                    </label>
                    <label className="text-xs font-bold text-brand-ink">
                      Slug
                      <Input value={productForm.slug} onChange={(event) => setProductForm((current) => ({ ...current, slug: event.target.value }))} className="mt-2 h-11" required />
                    </label>
                  </div>

                  <label className="block text-xs font-bold text-brand-ink">
                    Description
                    <textarea value={productForm.description} onChange={(event) => setProductForm((current) => ({ ...current, description: event.target.value }))} rows={7} className="mt-2 w-full rounded-2xl border border-input bg-white px-4 py-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20" />
                  </label>

                  <div className="grid gap-4 md:grid-cols-2">
                    <label className="text-xs font-bold text-brand-ink">
                      Default variant price (AUD)
                      <Input type="number" step="0.01" min="0" value={productForm.price} onChange={(event) => setProductForm((current) => syncDefaultVariant(current, 'price', event.target.value))} className="mt-2 h-11" required />
                      <span className="mt-1 block text-xs font-normal text-content-muted">0 means Price pending, not a free product.</span>
                    </label>
                    <label className="text-xs font-bold text-brand-ink">
                      Compare-at price
                      <Input type="number" step="0.01" min="0" value={productForm.compare_at_price} onChange={(event) => setProductForm((current) => ({ ...current, compare_at_price: event.target.value }))} className="mt-2 h-11" />
                    </label>
                  </div>

                  <div className="grid gap-4 md:grid-cols-3">
                    <label className="text-xs font-bold text-brand-ink">
                      Default SKU
                      <Input value={productForm.sku} onChange={(event) => setProductForm((current) => syncDefaultVariant(current, 'sku', event.target.value))} className="mt-2 h-11" />
                    </label>
                    <label className="text-xs font-bold text-brand-ink">
                      Default variant stock
                      <Input type="number" min="0" step="1" value={productForm.inventory_quantity} onChange={(event) => setProductForm((current) => syncDefaultVariant(current, 'inventory_quantity', event.target.value))} className="mt-2 h-11" required />
                    </label>
                    <label className="text-xs font-bold text-brand-ink">
                      Category
                      <select value={productForm.category_id} onChange={(event) => setProductForm((current) => ({ ...current, category_id: event.target.value }))} className="mt-2 h-11 w-full rounded-xl border border-input bg-white px-4 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20">
                        <option value="">No category</option>
                        {categories.map((category) => (
                          <option key={category.id} value={category.id}>
                            {category.name}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  <div className="grid gap-4 md:grid-cols-2">
                    <label className="text-xs font-bold text-brand-ink">Brand<Input value={productForm.brand} onChange={(event) => setProductForm((current) => ({ ...current, brand: event.target.value }))} className="mt-2 h-11" required /></label>
                    <label className="text-xs font-bold text-brand-ink">Unit<select value={productForm.unit} onChange={(event) => setProductForm((current) => ({ ...current, unit: event.target.value }))} className="mt-2 h-11 w-full rounded-xl border border-input bg-white px-4 text-sm"><option value="EA">EA</option><option value="KG">KG</option></select></label>
                    <label className="text-xs font-bold text-brand-ink">Primary subcategory<Input value={productForm.subcategory_1} onChange={(event) => setProductForm((current) => ({ ...current, subcategory_1: event.target.value }))} className="mt-2 h-11" /></label>
                    <label className="text-xs font-bold text-brand-ink">Secondary subcategory<Input value={productForm.subcategory_2} onChange={(event) => setProductForm((current) => ({ ...current, subcategory_2: event.target.value }))} className="mt-2 h-11" /></label>
                  </div>

                  <div className="grid gap-4 md:grid-cols-2">
                    <label className="text-xs font-bold text-brand-ink">Publication status<select value={productForm.status} onChange={(event) => setProductForm((current) => ({ ...current, status: event.target.value as ProductFormState['status'] }))} className="mt-2 h-11 w-full rounded-xl border border-input bg-white px-4 text-sm"><option value="draft">Draft</option><option value="published">Published</option></select></label>
                    <label className="text-xs font-bold text-brand-ink">Image review<select value={productForm.image_match_status} onChange={(event) => setProductForm((current) => ({ ...current, image_match_status: event.target.value as ProductFormState['image_match_status'] }))} className="mt-2 h-11 w-full rounded-xl border border-input bg-white px-4 text-sm"><option value="unverified">Not reviewed</option><option value="verified">Visually reviewed · relevant</option></select></label>
                  </div>

                  <div className="grid gap-4 md:grid-cols-2">
                    <label className="text-xs font-bold text-brand-ink">Product information source<Input type="url" value={productForm.product_source_url} onChange={(event) => setProductForm((current) => ({ ...current, product_source_url: event.target.value }))} className="mt-2 h-11" /></label>
                    <label className="text-xs font-bold text-brand-ink">Image source<Input type="url" value={productForm.image_source_url} onChange={(event) => setProductForm((current) => ({ ...current, image_source_url: event.target.value }))} className="mt-2 h-11" /></label>
                  </div>

                  <label className="block text-sm font-bold text-brand-ink">Image rights / licence notes
                    <textarea value={productForm.image_license} onChange={(event) => setProductForm((current) => ({ ...current, image_license: event.target.value }))} rows={3} className="mt-2 w-full rounded-2xl border border-input bg-white px-4 py-3 text-sm font-normal outline-none focus:border-primary focus:ring-2 focus:ring-primary/20" placeholder="Record the licence, supplier permission or your ownership. Include the date or evidence link." />
                    <span className="mt-1 block text-xs font-normal text-content-muted">Visual review confirms relevance only, not permission. Review these notes whenever you replace or add photos.</span>
                  </label>

                  <label className="block text-xs font-bold text-brand-ink">Draft reason<Input value={productForm.draft_reason} onChange={(event) => setProductForm((current) => ({ ...current, draft_reason: event.target.value }))} className="mt-2 h-11" /></label>

                  <section aria-labelledby="product-options-title" className="space-y-4 rounded-2xl border border-border bg-brand-cloud/40 p-4 sm:p-5">
                    <div>
                      <h3 id="product-options-title" className="font-bold text-brand-ink">Product options</h3>
                      <p className="mt-1 text-sm text-content-muted">Add a separate option for each size or weight. Each needs a unique SKU, price and stock. A price of 0 means Price pending.</p>
                    </div>
                    {editableVariants ? editableVariants.map((variant, index) => (
                      <fieldset key={String(variant.id || `new-${index}`)} className="space-y-4 rounded-xl border border-border bg-white p-4">
                        <legend className="px-2 text-sm font-bold text-brand-ink">Option {index + 1}{variant.is_default ? ' · Default' : ''}</legend>
                        <div className="grid gap-4 sm:grid-cols-2">
                          {([
                            ['title', 'Option name', 'text'],
                            ['sku', 'SKU', 'text'],
                            ['weight_grams', 'Weight in grams (optional)', 'number'],
                            ['price', 'Price (AUD)', 'number'],
                            ['inventory_quantity', 'Stock', 'number'],
                          ] as const).map(([field, label, type]) => (
                            <label key={field} className="text-xs font-bold text-brand-ink">{label}
                              <Input type={type} min={type === 'number' ? '0' : undefined} step={field === 'price' ? '0.01' : type === 'number' ? '1' : undefined} required={field !== 'weight_grams'} value={String(variant[field] ?? '')} onChange={(event) => {
                                const value = event.target.value
                                setProductForm((current) => editVariants(current, (items) => items.map((item, itemIndex) => itemIndex === index ? { ...item, [field]: value } : item)))
                              }} className="mt-2 h-11" />
                            </label>
                          ))}
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <label className="flex min-h-11 items-center gap-2 text-sm font-semibold text-brand-ink">
                            <input type="radio" name="default-variant" checked={Boolean(variant.is_default) || (editableVariants.length === 1)} onChange={() => setProductForm((current) => editVariants(current, (items) => items.map((item, itemIndex) => ({ ...item, is_default: itemIndex === index }))))} /> Default option
                          </label>
                          {editableVariants.length > 1 && <button type="button" className="min-h-11 text-sm font-bold text-brand-red hover:underline" onClick={() => setProductForm((current) => editVariants(current, (items) => {
                            const remaining = items.filter((_, itemIndex) => itemIndex !== index)
                            return remaining.some((item) => item.is_default) ? remaining : remaining.map((item, itemIndex) => ({ ...item, is_default: itemIndex === 0 }))
                          }))}>Remove option</button>}
                        </div>
                      </fieldset>
                    )) : <div role="alert" className="text-sm text-brand-red">Options could not be displayed. Preserve or repair the existing data below before saving.
                      <textarea aria-label="Existing options data" value={productForm.variants} onChange={(event) => setProductForm((current) => ({ ...current, variants: event.target.value }))} rows={8} className="mt-2 w-full rounded-xl border border-input bg-white p-3 font-mono text-xs" />
                    </div>}
                    <button type="button" disabled={!editableVariants} onClick={() => setProductForm((current) => editVariants(current, (items) => [...items, { title: '', sku: '', weight_grams: null, price: 0, inventory_quantity: 0, is_default: false }]))} className="inline-flex min-h-11 items-center gap-2 rounded-full border border-primary px-5 text-sm font-bold text-primary hover:bg-primary hover:text-white disabled:opacity-50"><Plus className="size-4" /> Add another option</button>
                    <p className="text-xs text-content-muted">Removing an existing option sets its stock to zero after saving. It may still appear as out of stock; past orders are retained.</p>
                  </section>

                  <div className="grid gap-4 md:grid-cols-2">
                    <label className="text-xs font-bold text-brand-ink">
                      Product images
                      <textarea value={productForm.images} onChange={(event) => setProductForm((current) => ({ ...current, images: event.target.value }))} rows={5} placeholder="Paste one URL per line" className="mt-2 w-full rounded-2xl border border-input bg-white px-4 py-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20" />
                    </label>
                    <div className="rounded-[1.5rem] border border-border/80 bg-brand-cloud/45 p-4">
                      <p className="text-xs font-bold uppercase tracking-[0.14em] text-primary/80">Image upload</p>
                      <p className="mt-2 text-sm leading-6 text-content-muted">Upload to Neon Object Storage and append the public image URL automatically.</p>
                      <label className="mt-4 inline-flex">
                        <input type="file" accept="image/*" className="hidden" onChange={(event) => handleImageUpload(event, 'product')} />
                        <span className="inline-flex h-11 items-center gap-2 rounded-full bg-primary px-5 text-sm font-bold text-white">
                          <Upload className="size-4" />
                          {uploadingField === 'product' ? 'Uploading…' : 'Upload product image'}
                        </span>
                      </label>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-4">
                    <label className="inline-flex items-center gap-2 text-sm font-semibold text-brand-ink">
                      <input type="checkbox" checked={productForm.is_featured} onChange={(event) => setProductForm((current) => ({ ...current, is_featured: event.target.checked }))} />
                      Featured
                    </label>
                    <label className="inline-flex items-center gap-2 text-sm font-semibold text-brand-ink">
                      <input type="checkbox" checked={productForm.is_trending} onChange={(event) => setProductForm((current) => ({ ...current, is_trending: event.target.checked }))} />
                      Trending
                    </label>
                  </div>

                  <Button type="submit" className="h-11 rounded-full px-6" disabled={busy}>
                    <Plus className="size-4" />
                    {editingProductId ? 'Save product changes' : 'Create product'}
                  </Button>
                </form>
              </section>
            </div>
          </TabsContent>

          <TabsContent value="categories">
            <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
              <section className="brand-card p-5 md:p-6">
                <div className="flex flex-col gap-4 border-b border-border/70 pb-5 md:flex-row md:items-center md:justify-between">
                  <div>
                    <h2 className="font-heading text-2xl font-bold">Categories</h2>
                    <p className="mt-1 text-sm text-content-muted">Rename aisles, update artwork and keep collection counts tidy.</p>
                  </div>
                  <label className="relative block md:w-72">
                    <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-primary" />
                    <Input
                      value={categorySearch}
                      onChange={(event) => setCategorySearch(event.target.value)}
                      placeholder="Search categories"
                      className="h-11 rounded-full pl-11"
                    />
                  </label>
                </div>

                <div className="mt-5 space-y-3">
                  {filteredCategories.map((category) => (
                    <motion.article
                      key={category.id}
                      layout
                      className="grid gap-4 rounded-[1.5rem] border border-border/80 bg-white p-4 shadow-[0_14px_32px_-30px_rgba(23,33,58,.45)] md:grid-cols-[88px_1fr_auto]"
                    >
                      <div className="relative h-20 overflow-hidden rounded-[1.15rem] bg-brand-cloud">
                        {category.image_url ? (
                          <Image src={category.image_url} alt={category.name} fill className="object-cover" sizes="88px" />
                        ) : (
                          <div className="flex h-full items-center justify-center text-primary">
                            <Shapes className="size-6" />
                          </div>
                        )}
                      </div>
                      <div>
                        <h3 className="font-heading text-xl font-bold text-brand-ink">{category.name}</h3>
                        <p className="mt-1 text-xs font-semibold uppercase tracking-[0.14em] text-primary/80">{category.slug}</p>
                        <p className="mt-3 line-clamp-2 text-sm leading-6 text-content-muted">
                          {category.description || 'No category description yet.'}
                        </p>
                        <p className="mt-3 text-sm font-semibold text-content-muted">
                          {category.products_count} products
                        </p>
                      </div>
                      <div className="flex flex-row gap-2 md:flex-col">
                        <Button
                          variant="outline"
                          className="rounded-full"
                          onClick={() => {
                            setEditingCategoryId(category.id)
                            setCategoryForm(categoryToForm(category))
                            window.scrollTo({ top: 0, behavior: 'smooth' })
                          }}
                        >
                          <Save className="size-4" />
                          Edit
                        </Button>
                        <Button
                          variant="outline"
                          className="rounded-full text-brand-red hover:text-brand-red"
                          onClick={() => deleteCategory(category.id)}
                        >
                          <Trash2 className="size-4" />
                          Delete
                        </Button>
                      </div>
                    </motion.article>
                  ))}
                </div>
              </section>

              <section className="brand-card p-5 md:p-6">
                <div className="flex items-center justify-between border-b border-border/70 pb-5">
                  <div>
                    <h2 className="font-heading text-2xl font-bold">
                      {editingCategoryId ? 'Edit category' : 'Create category'}
                    </h2>
                    <p className="mt-1 text-sm text-content-muted">Add new aisles or refresh how existing ones appear across the storefront.</p>
                  </div>
                  {editingCategoryId ? (
                    <Button
                      variant="outline"
                      className="rounded-full"
                      onClick={() => {
                        setEditingCategoryId(null)
                        setCategoryForm(emptyCategoryForm)
                      }}
                    >
                      <RefreshCw className="size-4" />
                      Reset
                    </Button>
                  ) : null}
                </div>

                <form onSubmit={submitCategory} className="mt-5 space-y-4">
                  <div className="grid gap-4 md:grid-cols-2">
                    <label className="text-xs font-bold text-brand-ink">
                      Category name
                      <Input value={categoryForm.name} onChange={(event) => setCategoryForm((current) => ({ ...current, name: event.target.value }))} className="mt-2 h-11" required />
                    </label>
                    <label className="text-xs font-bold text-brand-ink">
                      Slug
                      <Input value={categoryForm.slug} onChange={(event) => setCategoryForm((current) => ({ ...current, slug: event.target.value }))} className="mt-2 h-11" required />
                    </label>
                  </div>

                  <label className="block text-xs font-bold text-brand-ink">
                    Description
                    <textarea value={categoryForm.description} onChange={(event) => setCategoryForm((current) => ({ ...current, description: event.target.value }))} rows={6} className="mt-2 w-full rounded-2xl border border-input bg-white px-4 py-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20" />
                  </label>

                  <label className="block text-xs font-bold text-brand-ink">
                    Category image URL
                    <Input value={categoryForm.image_url} onChange={(event) => setCategoryForm((current) => ({ ...current, image_url: event.target.value }))} className="mt-2 h-11" />
                  </label>

                  <label className="block text-sm font-bold text-brand-ink">Image source
                    <Input type="url" value={categoryForm.image_source_url} onChange={(event) => setCategoryForm((current) => ({ ...current, image_source_url: event.target.value }))} className="mt-2 h-11" />
                  </label>
                  <label className="block text-sm font-bold text-brand-ink">Image rights / licence notes
                    <textarea value={categoryForm.image_license} onChange={(event) => setCategoryForm((current) => ({ ...current, image_license: event.target.value }))} rows={3} className="mt-2 w-full rounded-2xl border border-input bg-white px-4 py-3 text-sm font-normal outline-none focus:border-primary focus:ring-2 focus:ring-primary/20" />
                    <span className="mt-1 block text-xs font-normal text-content-muted">Only use owned, licensed or supplier-authorised artwork. Update the permission notes whenever you replace it.</span>
                  </label>

                  <div className="rounded-[1.5rem] border border-border/80 bg-brand-cloud/45 p-4">
                    <p className="text-xs font-bold uppercase tracking-[0.14em] text-primary/80">Image upload</p>
                    <p className="mt-2 text-sm leading-6 text-content-muted">Upload new category artwork to Neon Object Storage and fill the image field automatically.</p>
                    <label className="mt-4 inline-flex">
                      <input type="file" accept="image/*" className="hidden" onChange={(event) => handleImageUpload(event, 'category')} />
                      <span className="inline-flex h-11 items-center gap-2 rounded-full bg-primary px-5 text-sm font-bold text-white">
                        <Upload className="size-4" />
                        {uploadingField === 'category' ? 'Uploading…' : 'Upload category image'}
                      </span>
                    </label>
                  </div>

                  <Button type="submit" className="h-11 rounded-full px-6" disabled={busy}>
                    <Plus className="size-4" />
                    {editingCategoryId ? 'Save category changes' : 'Create category'}
                  </Button>
                </form>
              </section>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </main>
  )
}
