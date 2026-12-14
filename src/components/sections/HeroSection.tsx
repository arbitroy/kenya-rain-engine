'use client';

import { motion } from 'framer-motion';
import { ArrowDown, ArrowRight, ArrowUpRight, Droplets } from 'lucide-react';
import { HERO_COPY } from '@/data/scientificCopy';

export function StickyHeader() {
  return (
    <header className="sticky top-0 z-40 bg-savanna/90 backdrop-blur-md border-b border-ink/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <a href="#" className="flex items-center gap-2.5 group">
          <div className="w-9 h-9 rounded-xl bg-canopy text-savanna flex items-center justify-center shadow-sm group-hover:bg-leaf transition-colors">
            <Droplets className="w-5 h-5" />
          </div>
          <div>
            <span className="font-serif font-bold text-lg tracking-tight text-canopy block leading-none">
              Kenya’s Rain Engine
            </span>
            <span className="text-[11px] font-mono uppercase tracking-wider text-muted">
              Winds &amp; Biotic Pump
            </span>
          </div>
        </a>

        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-muted">
          <a href="#simulator" className="hover:text-canopy transition-colors">
            Interactive Simulator
          </a>
          <a href="#green-turkana" className="hover:text-canopy transition-colors">
            10,000 Yrs Ago
          </a>
          <a href="#rain-engine" className="hover:text-canopy transition-colors">
            How Forests Pull Rain
          </a>
          <a href="#tipping-point" className="hover:text-canopy transition-colors">
            The Tipping Point
          </a>
          <a href="#toolkit" className="hover:text-canopy transition-colors">
            Activist Toolkit
          </a>
        </nav>

        <a
          href="#simulator"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-canopy text-savanna text-xs sm:text-sm font-semibold hover:bg-leaf transition-colors shadow-sm"
        >
          <span>Test the Pump</span>
          <ArrowRight className="w-4 h-4" />
        </a>
      </div>
    </header>
  );
}

export function HeroSection() {
  return (
    <section className="relative overflow-hidden pt-10 pb-12 sm:pt-14 sm:pb-16 border-b border-ink/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="lg:col-span-7 space-y-5"
          >
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-leaf/10 border border-leaf/25 text-leaf text-xs font-mono uppercase tracking-wider font-semibold">
              <span className="w-2 h-2 rounded-full bg-leaf animate-pulse" />
              {HERO_COPY.eyebrow}
            </div>

            <h1 className="font-serif text-4xl sm:text-5xl lg:text-[3.4rem] font-bold text-canopy leading-[1.08] tracking-tight">
              {HERO_COPY.headlineLead}{' '}
              <span className="text-leaf italic font-medium">
                {HERO_COPY.headlineAccent}
              </span>
            </h1>

            <p className="text-base sm:text-lg text-muted max-w-2xl leading-relaxed">
              {HERO_COPY.subtitle}
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <a
                href="#simulator"
                className="px-6 py-3.5 rounded-2xl bg-canopy text-savanna font-semibold text-sm sm:text-base hover:bg-leaf transition-all shadow-md hover:shadow-lg flex items-center gap-2"
              >
                <span>{HERO_COPY.primaryCta}</span>
                <ArrowDown className="w-4 h-4" />
              </a>
              <a
                href="#green-turkana"
                className="px-5 py-3.5 rounded-2xl bg-parchment text-canopy border border-ink/15 font-semibold text-sm sm:text-base hover:bg-ink/5 transition-colors"
              >
                {HERO_COPY.secondaryCta}
              </a>
            </div>
          </motion.div>

          {/* Quick Visual Science Cards */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.1 }}
            className="lg:col-span-5 grid grid-cols-2 gap-3.5"
          >
            <div className="p-5 rounded-3xl bg-canopy text-savanna shadow-md flex flex-col justify-between">
              <span className="font-mono text-xs uppercase tracking-wider text-emerald-300">
                {HERO_COPY.cards[0].kicker}
              </span>
              <div className="my-3">
                <div className="font-serif text-3xl sm:text-4xl font-bold text-white">
                  {HERO_COPY.cards[0].metric}
                </div>
                <p className="text-xs text-emerald-100/80 mt-1">
                  {HERO_COPY.cards[0].desc}
                </p>
              </div>
              <div className="text-[11px] font-mono text-emerald-300/90 border-t border-white/10 pt-2">
                {HERO_COPY.cards[0].footer}
              </div>
            </div>

            <div className="p-5 rounded-3xl bg-parchment border border-ink/10 flex flex-col justify-between">
              <span className="font-mono text-xs uppercase tracking-wider text-monsoon font-semibold">
                {HERO_COPY.cards[1].kicker}
              </span>
              <div className="my-3">
                <div className="font-serif text-3xl sm:text-4xl font-bold text-canopy">
                  {HERO_COPY.cards[1].metric}
                </div>
                <p className="text-xs text-muted mt-1">{HERO_COPY.cards[1].desc}</p>
              </div>
              <div className="text-[11px] font-mono text-muted border-t border-ink/10 pt-2">
                {HERO_COPY.cards[1].footer}
              </div>
            </div>

            <div className="col-span-2 p-5 rounded-3xl bg-white border border-ink/10 shadow-sm flex items-center justify-between gap-4">
              <div>
                <span className="font-mono text-[11px] uppercase tracking-wider text-terracotta font-semibold">
                  {HERO_COPY.historicalWarning.kicker}
                </span>
                <p className="text-sm text-ink font-medium mt-1">
                  {HERO_COPY.historicalWarning.lead}{' '}
                  <strong className="text-canopy">
                    {HERO_COPY.historicalWarning.highlight}
                  </strong>{' '}
                  {HERO_COPY.historicalWarning.tail}
                </p>
              </div>
              <a
                href="#green-turkana"
                aria-label="Read about Green Turkana"
                className="shrink-0 w-10 h-10 rounded-2xl bg-parchment flex items-center justify-center text-canopy hover:bg-canopy hover:text-savanna transition-colors"
              >
                <ArrowUpRight className="w-5 h-5" />
              </a>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
