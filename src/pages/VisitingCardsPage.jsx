import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { ArrowDown, ArrowLeft, Building2, ContactRound, Download, Eye, Sparkles } from 'lucide-react';
import { CinematicBackdrop, Eyebrow, ScrollProgress } from '../components/Cinematic';
import { PageMeta } from '../components/PageMeta';
import { PageTransition } from '../components/PageTransition';
import { Reveal } from '../components/Reveal';
import { VisitingCardFace } from '../components/VisitingCard3D';
import { VisitingCardsGallery } from '../components/VisitingCardsGallery';
import { siteContent } from '../data/siteContent';
import { supabase } from '../lib/supabase';

export function VisitingCardsPage() {
  const [cards, setCards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeCompany, setActiveCompany] = useState('all');
  const [flipped, setFlipped] = useState(false);
  const shouldReduceMotion = useReducedMotion();
  const { scrollY } = useScroll();
  const cardY = useTransform(scrollY, [0, 650], [0, shouldReduceMotion ? 0 : -46]);
  const cardRotate = useTransform(scrollY, [0, 650], [-3, shouldReduceMotion ? -3 : 2]);

  useEffect(() => {
    let cancelled = false;
    async function loadCards() {
      const { data, error } = await supabase
        .from('visiting_cards')
        .select('*')
        .eq('is_published', true)
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: true });
      if (!cancelled) {
        if (!error) setCards(data || []);
        setLoading(false);
      }
    }
    loadCards();
    return () => { cancelled = true; };
  }, []);

  const companies = useMemo(() => {
    const slugs = new Set(cards.map((card) => card.company_slug));
    return siteContent.companies.filter((company) => slugs.has(company.slug));
  }, [cards]);

  const visibleCards = useMemo(
    () => activeCompany === 'all' ? cards : cards.filter((card) => card.company_slug === activeCompany),
    [activeCompany, cards]
  );
  const featuredCard = visibleCards[0] || cards[0];
  const featuredCompany = siteContent.companies.find((company) => company.slug === featuredCard?.company_slug);

  return (
    <PageTransition>
      <PageMeta
        title="Employee Visiting Cards — Eagle Groups"
        description="View, preview, and download Eagle Groups employee visiting cards with separate Front and Back designs."
      />
      <ScrollProgress />

      <section className="relative overflow-hidden bg-navy-950 pb-20 pt-32 text-white lg:min-h-[94svh] lg:pb-24 lg:pt-36">
        <CinematicBackdrop image="/images/company-vision-tech.svg" />
        <div className="relative z-10 mx-auto grid max-w-7xl items-center gap-14 px-6 lg:grid-cols-[0.92fr_1.08fr] lg:px-10">
          <motion.div initial={shouldReduceMotion ? false : { opacity: 0, y: 34 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}>
            <Link to="/" className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-gold-300 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400">
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> Back to Home
            </Link>
            <div className="mt-10"><Eyebrow>Eagle Groups People</Eyebrow></div>
            <h1 className="mt-5 max-w-3xl font-display text-5xl font-black leading-[0.98] tracking-tight sm:text-6xl lg:text-7xl">
              Meet the people<br /><span className="bg-gradient-to-r from-gold-300 via-gold-500 to-gold-700 bg-clip-text text-transparent">behind the brand.</span>
            </h1>
            <p className="mt-7 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
              Explore published Eagle Groups employee visiting cards with separate Front and Back designs. Preview both sides, download the complete card, or contact the employee directly.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <a href="#employee-cards" className="inline-flex items-center gap-2 rounded-full bg-gold-500 px-6 py-3.5 text-sm font-black text-navy-950 shadow-xl shadow-gold-500/20 transition hover:-translate-y-0.5 hover:bg-gold-400">
                Explore Cards <ArrowDown className="h-4 w-4" aria-hidden="true" />
              </a>
              <Link to="/brochures" className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/5 px-6 py-3.5 text-sm font-bold text-white backdrop-blur transition hover:-translate-y-0.5 hover:border-gold-400 hover:text-gold-300">
                View Brochures
              </Link>
            </div>
            <dl className="mt-12 grid max-w-xl grid-cols-3 divide-x divide-white/15 border-y border-white/15 py-5">
              {[
                [String(cards.length).padStart(2, '0'), 'Published Cards'],
                [String(companies.length).padStart(2, '0'), 'Companies'],
                ['02', 'Card Sides'],
              ].map(([value, label]) => (
                <div key={label} className="px-4 first:pl-0">
                  <dd className="font-display text-3xl font-black text-gold-400">{value}</dd>
                  <dt className="mt-1 text-[0.65rem] font-bold uppercase tracking-[0.18em] text-slate-400">{label}</dt>
                </div>
              ))}
            </dl>
          </motion.div>

          <motion.div
            initial={shouldReduceMotion ? false : { opacity: 0, y: 54, rotate: 3 }}
            animate={{ opacity: 1, y: 0, rotate: 0 }}
            transition={{ duration: 0.95, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
            className="relative mx-auto w-full max-w-2xl"
          >
            <div className="absolute inset-10 rounded-full bg-gold-500/25 blur-3xl" aria-hidden="true" />
            {featuredCard ? (
              <>
                <motion.div style={{ y: cardY, rotate: cardRotate }} className="relative [perspective:1600px]">
                  <motion.div
                    animate={{ rotateY: flipped ? 180 : 0 }}
                    transition={{ duration: shouldReduceMotion ? 0.01 : 0.85, ease: [0.22, 1, 0.36, 1] }}
                    className="relative aspect-[1.75/1] [transform-style:preserve-3d]"
                  >
                    <div className="absolute inset-0 [backface-visibility:hidden]">
                      <VisitingCardFace card={featuredCard} companyName={featuredCompany?.name || 'Eagle Groups'} side="front" />
                    </div>
                    <div className="absolute inset-0 [backface-visibility:hidden] [transform:rotateY(180deg)]">
                      <VisitingCardFace card={featuredCard} companyName={featuredCompany?.name || 'Eagle Groups'} side="back" />
                    </div>
                  </motion.div>
                </motion.div>
                <div className="relative mt-7 flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-white/15 bg-navy-950/80 p-5 shadow-2xl backdrop-blur">
                  <div>
                    <p className="font-display text-xl font-black">{featuredCard.manager_name}</p>
                    <p className="mt-1 text-xs font-bold uppercase tracking-[0.16em] text-gold-400">
                      {featuredCard.designation} · {featuredCard.display_company_name || featuredCompany?.name || 'Eagle Groups'}
                    </p>
                  </div>
                  <button type="button" onClick={() => setFlipped((value) => !value)} className="inline-flex items-center gap-2 rounded-full bg-gold-500 px-5 py-3 text-sm font-black text-navy-950 transition hover:-translate-y-0.5 hover:bg-gold-400" aria-pressed={flipped}>
                    <Sparkles className="h-4 w-4" aria-hidden="true" /> Show {flipped ? 'Front' : 'Back'}
                  </button>
                </div>
              </>
            ) : (
              <div className="relative rounded-[2rem] border border-white/15 bg-white/5 p-10 text-center backdrop-blur">
                <ContactRound className="mx-auto h-12 w-12 text-gold-400" aria-hidden="true" />
                <h2 className="mt-5 font-display text-2xl font-black">{loading ? 'Loading visiting cards…' : 'Visiting cards coming soon'}</h2>
                <p className="mt-3 text-slate-300">Published employee cards from the admin panel will appear here automatically.</p>
              </div>
            )}
          </motion.div>
        </div>
      </section>

      <section id="employee-cards" className="relative scroll-mt-20 overflow-hidden bg-navy-950 pb-4 pt-16 text-white lg:pt-20">
        <div className="relative z-10 mx-auto max-w-7xl px-6 lg:px-10">
          <Reveal className="mx-auto max-w-3xl text-center">
            <div className="flex justify-center"><Eyebrow>Employee Directory</Eyebrow></div>
            <h2 className="mt-4 font-display text-4xl font-black tracking-tight sm:text-5xl">Employee Visiting Cards</h2>
            <p className="mx-auto mt-4 max-w-2xl leading-relaxed text-slate-300">
              Every card keeps its Front and Back separate. Preview both sides together or download a sheet containing both correct sides.
            </p>
          </Reveal>

          {companies.length > 1 && (
            <div className="mt-10 flex flex-wrap justify-center gap-2" role="group" aria-label="Filter visiting cards by company">
              <button type="button" onClick={() => { setActiveCompany('all'); setFlipped(false); }} aria-pressed={activeCompany === 'all'} className={`rounded-full px-5 py-2.5 text-xs font-black uppercase tracking-[0.12em] transition ${activeCompany === 'all' ? 'bg-gold-500 text-navy-950' : 'border border-white/20 bg-white/5 text-white hover:border-gold-400 hover:text-gold-300'}`}>
                All Companies
              </button>
              {companies.map((company) => (
                <button key={company.slug} type="button" onClick={() => { setActiveCompany(company.slug); setFlipped(false); }} aria-pressed={activeCompany === company.slug} className={`rounded-full px-5 py-2.5 text-xs font-black uppercase tracking-[0.12em] transition ${activeCompany === company.slug ? 'bg-gold-500 text-navy-950' : 'border border-white/20 bg-white/5 text-white hover:border-gold-400 hover:text-gold-300'}`}>
                  {company.name}
                </button>
              ))}
            </div>
          )}

          <div className="mx-auto mt-10 grid max-w-4xl gap-3 text-center sm:grid-cols-3">
            {[
              [Eye, 'Preview both sides'],
              [Download, 'Download complete card'],
              [Building2, 'Company-wise cards'],
            ].map(([Icon, label]) => (
              <div key={label} className="flex items-center justify-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-3 text-xs font-bold uppercase tracking-[0.12em] text-slate-200">
                <Icon className="h-4 w-4 text-gold-400" aria-hidden="true" /> {label}
              </div>
            ))}
          </div>
        </div>
      </section>

      <VisitingCardsGallery
        providedCards={visibleCards}
        showHeading={false}
        emptyMessage={loading ? 'Loading employee visiting cards…' : 'No published visiting cards are available for this selection yet.'}
      />

      <section className="bg-navy-950 px-6 pb-20 pt-4 text-white lg:px-10">
        <Reveal className="mx-auto max-w-7xl overflow-hidden rounded-[2rem] border border-gold-500/30 bg-gradient-to-br from-navy-800 via-navy-900 to-navy-950 px-6 py-12 text-center shadow-2xl sm:px-10 lg:py-16">
          <ContactRound className="mx-auto h-9 w-9 text-gold-400" aria-hidden="true" />
          <h2 className="mx-auto mt-5 max-w-2xl font-display text-3xl font-black tracking-tight sm:text-4xl">Looking for the right Eagle Groups contact?</h2>
          <p className="mx-auto mt-4 max-w-2xl leading-relaxed text-slate-300">Use the call, email, or WhatsApp actions on each card, or contact the group team for assistance.</p>
          <Link to="/#contact" className="mt-8 inline-flex rounded-full bg-gold-500 px-6 py-3.5 text-sm font-black text-navy-950 transition hover:-translate-y-0.5 hover:bg-gold-400">Contact Eagle Groups</Link>
        </Reveal>
      </section>
    </PageTransition>
  );
}
