'use client'

import Link from 'next/link'
import { motion, useReducedMotion } from 'motion/react'
import { ChevronRight, Clock3, MapPin, Navigation, Phone } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { STORE } from '@/lib/store'

export default function ContactUsPage() {
  const reduceMotion = useReducedMotion()

  return (
    <div className="deli-page py-10 md:py-16">
      <div className="site-container">
        <nav aria-label="Breadcrumb" className="mb-7 flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><Link href="/" className="hover:text-primary">Home</Link><ChevronRight className="size-3" /><span className="font-bold text-brand-ink">Visit & contact</span></nav>
        <motion.header initial={reduceMotion ? false : { opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} className="deli-page-intro mb-10 max-w-4xl"><h1 className="section-title">Come say hello at Northcote Plaza.</h1><p className="section-copy">Find us inside the plaza for deli favourites, local finds and helpful recommendations from the FreshCo team.</p></motion.header>

        <div className="grid gap-8 lg:grid-cols-[.8fr_1.2fr]">
          <motion.section initial={reduceMotion ? false : { opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: .1 }} className="brand-card overflow-hidden p-6 md:p-8">
            <h2 className="font-heading text-2xl font-bold">Store details</h2>
            <div className="mt-6 flex flex-col gap-5 text-sm">
              <a href={STORE.mapsUrl} target="_blank" rel="noreferrer" className="flex gap-3 rounded-2xl bg-brand-cloud p-4 hover:ring-2 hover:ring-primary/20"><MapPin className="mt-0.5 size-5 shrink-0 text-primary" /><span><strong className="block text-brand-ink">{STORE.name}, {STORE.unit}</strong>{STORE.centre}<br />{STORE.street}, {STORE.suburb} {STORE.state} {STORE.postcode}</span></a>
              <a href={STORE.phoneHref} className="flex items-center gap-3 rounded-2xl bg-brand-cloud p-4 font-bold text-brand-ink hover:text-primary"><Phone className="size-5 text-primary" />{STORE.phone}</a>
            </div>
            <div className="mt-8"><h3 className="flex items-center gap-2 font-heading text-lg font-bold"><Clock3 className="size-5 text-brand-red" />Northcote Plaza hours</h3><p className="mt-1 text-xs text-muted-foreground">Store hours follow standard centre trading hours and may vary on public holidays.</p><dl className="mt-4 grid gap-2 text-sm">{STORE.hours.map((row) => <div key={row.days} className="flex justify-between gap-4 border-b border-border/70 py-2"><dt className="font-semibold text-brand-ink">{row.days}</dt><dd className="text-muted-foreground">{row.hours}</dd></div>)}</dl></div>
            <div className="mt-7 flex flex-wrap gap-3"><Button nativeButton={false} render={<a href={STORE.mapsUrl} target="_blank" rel="noreferrer" />} className="h-11 rounded-full"><Navigation data-icon="inline-start" />Get directions</Button><Button nativeButton={false} variant="outline" render={<a href={STORE.phoneHref} />} className="h-11 rounded-full"><Phone data-icon="inline-start" />Call the store</Button></div>
          </motion.section>

          <motion.div initial={reduceMotion ? false : { opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: .16 }} className="flex flex-col gap-8">
            <div className="brand-card overflow-hidden p-2"><iframe title="FreshCo Deli at Northcote Plaza" src={STORE.mapEmbedUrl} className="h-[360px] w-full rounded-[1.25rem] border-0 md:h-[430px]" loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen /></div>
            <section className="brand-card p-6 md:p-8">
              <h2 className="font-heading text-2xl font-bold">Questions? Give us a call.</h2>
              <p className="mt-3 text-base leading-7 text-muted-foreground">For product availability, collection arrangements or help with an order, call the FreshCo Deli team.</p>
              <a href={STORE.phoneHref} className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-full bg-primary px-6 font-bold text-white transition hover:bg-brand-ink"><Phone className="size-4" />{STORE.phone}</a>
            </section>
          </motion.div>
        </div>
      </div>
    </div>
  )
}
