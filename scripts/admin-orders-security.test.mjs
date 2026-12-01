import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

const source = readFileSync(new URL('../src/app/admin/orders/page.tsx', import.meta.url), 'utf8')

test('admin order contacts require a verified admin before querying and are never statically cached', () => {
  assert.match(source, /export const dynamic = 'force-dynamic'/)
  assert.match(source, /const user = await getAdminSessionUser\(\)/)
  assert.match(source, /if \(!user\) redirect\('\/admin\/login'\)/)
  assert.ok(source.indexOf("if (!user) redirect('/admin/login')") < source.indexOf('await query<'))
  assert.doesNotMatch(source, /stripe_payment_intent_id|stripe_checkout_session_id|shipping_address|shipping_postal_code/)
})
