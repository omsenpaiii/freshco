import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getAdminSessionUser } from '@/lib/admin'
import { query } from '@/lib/neon'
import { formatAUD } from '@/lib/store'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

type OrderRow = {
  id: string
  created_at: Date | string
  total_amount: string | number
  payment_status: string
  status: string
  shipping_name: string
  shipping_email: string
  items: Array<{ name: string; variant: string | null; quantity: number; price: number | string }>
}

export default async function AdminOrdersPage() {
  const user = await getAdminSessionUser()
  if (!user) redirect('/admin/login')

  let orders: OrderRow[] = []
  let unavailable = false
  try {
    const result = await query<OrderRow>(`
      SELECT o.id, o.created_at, o.total_amount, o.payment_status, o.status,
             o.shipping_name, o.shipping_email,
             COALESCE((SELECT json_agg(json_build_object(
               'name', COALESCE(p.name, 'Product no longer available'),
               'variant', i.variant_title, 'quantity', i.quantity, 'price', i.price
             ) ORDER BY i.created_at, i.id)
               FROM order_items i LEFT JOIN products p ON p.id = i.product_id
               WHERE i.order_id = o.id), '[]'::json) AS items
      FROM orders o ORDER BY o.created_at DESC, o.id DESC LIMIT 100`)
    orders = result.rows
  } catch {
    unavailable = true
  }

  return (
    <div className="account-login-surface px-5 py-14 sm:px-8">
      <div className="mx-auto max-w-6xl">
        <Link href="/admin" className="font-bold text-brand-green hover:underline">← Back to admin</Link>
        <h1 className="mt-5 text-brand-ink">Orders & customer contacts</h1>
        <p className="mt-4 max-w-3xl text-base leading-7 text-content-muted">The latest 100 online checkout attempts. Payment and order statuses are shown separately; do not prepare an order until payment is confirmed. This view cannot issue refunds or update orders.</p>
        {unavailable ? <p role="alert" className="mt-8 rounded-xl bg-red-50 p-5 text-red-800">Orders could not be loaded. Please try again later.</p> : orders.length === 0 ? <p className="mt-8 rounded-2xl bg-white p-6">No online orders found.</p> : (
          <div className="mt-8 space-y-4">
            {orders.map(order => (
              <article key={order.id} className="rounded-2xl border border-border bg-white p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div><h2 className="text-lg font-bold">Order {order.id.slice(0, 8).toUpperCase()}</h2><p className="mt-1 text-sm text-content-muted">{new Date(order.created_at).toLocaleString('en-AU', { timeZone: 'Australia/Melbourne', dateStyle: 'medium', timeStyle: 'short' })} · Melbourne time</p></div>
                  <p className="text-xl font-extrabold">{formatAUD(Number(order.total_amount))}</p>
                </div>
                <div className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-sm"><p><strong>Payment:</strong> {order.payment_status}</p><p><strong>Order:</strong> {order.status}</p></div>
                <div className="mt-4 text-sm"><p><strong>Collection contact:</strong> {order.shipping_name}</p><p>{order.shipping_email}</p></div>
                <ul className="mt-4 divide-y divide-border border-t border-border text-sm">{order.items.map((item, index) => <li key={`${index}-${item.name}`} className="flex flex-wrap justify-between gap-2 py-3"><span>{item.quantity} × {item.name}{item.variant && item.variant.toLowerCase() !== 'default' ? ` — ${item.variant}` : ''}</span><span>{formatAUD(Number(item.price) * item.quantity)}</span></li>)}</ul>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
