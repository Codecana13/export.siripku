import type { Metadata } from 'next';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import WhatsAppButton from '@/components/WhatsAppButton';
import { CheckCircle2, MessageCircle, Shield, Truck, Award, ChevronDown, Globe, PackageCheck, FileText } from 'lucide-react';
import { absoluteUrl } from '@/lib/site';

const CLOUDINARY_IMAGES = {
  'guppy-exporter': 'https://res.cloudinary.com/du7y2315p/image/upload/v1748281200/siripku/guppy-banner.jpg',
  'discus-exporter': 'https://res.cloudinary.com/du7y2315p/image/upload/v1748281200/siripku/discus-banner.jpg',
  'betta-exporter': 'https://res.cloudinary.com/du7y2315p/image/upload/v1748281200/siripku/betta-banner.jpg',
  'corydoras-exporter': 'https://res.cloudinary.com/du7y2315p/image/upload/v1748281200/siripku/corydoras-banner.jpg',
  'pleco-exporter': 'https://res.cloudinary.com/du7y2315p/image/upload/v1748281200/siripku/pleco-banner.jpg',
  'tetra-exporter': 'https://res.cloudinary.com/du7y2315p/image/upload/v1748281200/siripku/tetra-banner.jpg',
  default: 'https://res.cloudinary.com/du7y2315p/image/upload/v1748281200/siripku/facility-packing.jpg'
};

const fishData: Record<string, {
  name: string;
  scientific: string;
  title: string;
  subtitle: string;
  description: string;
  metaDesc: string;
  moq: string;
  sizes: string;
  certifications: string[];
  features: string[];
  faqs: { q: string; a: string }[];
}> = {
  'guppy-exporter': {
    name: 'Guppy',
    scientific: 'Poecilia reticulata',
    title: 'Wholesale Guppy Fish Exporter from Indonesia for Global Importers',
    subtitle: 'Direct Farm-to-Airport Supply Chain of Show-Quality Guppy Strains Worldwide',
    description: 'Siripku Export is Indonesia\'s premier B2B wholesale guppy fish exporter. We supply commercial pet stores, distributors, and aquatics importers across North America, Europe, Asia, and the Middle East with vibrant, disease-free show-grade guppies.',
    metaDesc: 'Wholesale guppy fish exporter from Indonesia. Halfmoon, Dumbo Ear, Mosaic & 20+ show strains. BKIPM health certificate, 98% survival guarantee. Global shipping.',
    moq: 'Minimum Order Quantity: 500 pairs (mixed strains allowed)',
    sizes: 'Size range: 3.5cm – 5.0cm (Young adult breeders)',
    certifications: ['BKIPM Health Certificate', 'Certificate of Origin', 'Airline Airway Bill (AWB)', 'Commercial Invoice & Packing List'],
    features: ['20+ stabilized premium strains', 'Bred in pristine Indonesian spring-water ponds', 'Rigorous 3-day pre-export quarantine', 'Double-bagged pure oxygen insulated export boxes'],
    faqs: [
      { q: 'What guppy strains are available for wholesale import?', a: 'We supply Halfmoon, Dumbo Ear, Mosaic, Full Red, Blue Moscow, Platinum, Cobra, Tuxedo, and 15+ other stabilized genetic strains.' },
      { q: 'What is the minimum order quantity (MOQ) for guppy shipments?', a: 'Our standard wholesale MOQ is 500 pairs, which can be assorted across different strains to suit your local market demand.' },
      { q: 'How do you handle international live fish shipping and survival?', a: 'We use professional fish transport bags packed with pure oxygen and thermal insulation foam boxes. We maintain a 98%+ DOA guarantee with photographic proof.' },
      { q: 'What export documents are provided with each shipment?', a: 'Every shipment includes an official BKIPM Health Certificate, Packing List, Invoice, and Airway Bill for smooth custom clearance at destination.' }
    ]
  },
  'discus-exporter': {
    name: 'Discus',
    scientific: 'Symphysodon spp.',
    title: 'Professional Discus Fish Exporter & Wholesale Supplier Indonesia',
    subtitle: 'Export-Grade Stendker & Asian Discus Strains for Global Aquatics Distributors',
    description: 'Sourced from certified breeding facilities in Indonesia, Siripku Export delivers pristine, round-bodied discus fish with vivid coloration. We cater to wholesale importers and large-scale aquarium livestock distributors worldwide.',
    metaDesc: 'Professional discus fish exporter from Indonesia. Pigeon Blood, Blue Diamond, Red Melon & more. BKIPM certified, worldwide cargo delivery.',
    moq: 'Minimum Order Quantity: 100 pieces (assorted grades & sizes)',
    sizes: 'Size range: 2.5 inches – 5.5 inches',
    certifications: ['BKIPM Health Certificate', 'Quarantine Clearance', 'Airway Bill', 'CITES Compliance (where applicable)'],
    features: ['Hand-selected round body conformation', 'Trained on high-protein pellets and frozen foods', 'Strict parasite and bacterial screening', 'Customized styrofoam box packing with heat/cool packs'],
    faqs: [
      { q: 'What discus varieties can we import in bulk?', a: 'We export Pigeon Blood, Blue Diamond, Red Melon, Leopard SnakeSkin, White Butterfly, Turquoise, and seasonal wild cross varieties.' },
      { q: 'What size categories are shipped?', a: 'Discus are available from 2.5-inch juveniles up to 5.5-inch breeding-size adults.' },
      { q: 'How is live arrival guaranteed?', a: 'We guarantee live arrival (DOA) with 98% survival rate. Full replacement or credit is issued in case of transit mortality with immediate photo/video evidence.' }
    ]
  },
  'betta-exporter': {
    name: 'Betta',
    scientific: 'Betta splendens',
    title: 'Top Betta Fish Exporter Indonesia | Wholesale Show & Wild Bettas',
    subtitle: 'Exquisite Finage & Genetic Diversity for International Betta Importers',
    description: 'Indonesia is the global epicenter of betta breeding. Siripku Export supplies international wholesalers with competition-grade Halfmoon, Plakat, Crowntail, and rare wild betta species, individually packaged for maximum survival.',
    metaDesc: 'Leading betta fish exporter from Indonesia. Halfmoon, Plakat, Giant & wild species. Individual container packing, global export compliance.',
    moq: 'Minimum Order Quantity: 300 pieces (individual containers)',
    sizes: 'Size range: 4cm – 7cm (Adult specimens)',
    certifications: ['BKIPM Health Certificate', 'Certificate of Authenticity', 'Export Custom Declaration'],
    features: ['Individually packed in secure, leak-proof plastic cups', 'Bred by champion Indonesian breeders', 'Stunning fin symmetry and vibrant chromatic pigmentation', 'Fast airport-to-airport cargo dispatch'],
    faqs: [
      { q: 'What betta types do you supply to wholesalers?', a: 'We offer Halfmoon, Koi/Galaxy Plakat, Giant Betta, Crowntail, Double Tail, and select wild-caught species.' },
      { q: 'How are bettas individually packed?', a: 'Each betta is sealed in dedicated individual transport chambers with sufficient oxygen and water volume to sustain 72+ hours of transit.' },
      { q: 'Can we request specific color grading?', a: 'Yes, our grading team sorts bettas by color intensity, fin spread, and symmetry prior to packing.' }
    ]
  },
  'corydoras-exporter': {
    name: 'Corydoras',
    scientific: 'Corydoras spp.',
    title: 'Wholesale Corydoras Catfish Exporter from Indonesia',
    subtitle: 'Healthy Bottom-Dweller Catfish for Global Tropical Fish Distributors',
    description: 'Enhance your freshwater ornamental inventory with active, farm-raised and sustainably sourced Corydoras catfish from Indonesia. Siripku Export guarantees robust specimens suited for long-distance international transit.',
    metaDesc: 'Corydoras catfish exporter from Indonesia. Sterbai, Panda, Pygmaeus & more. Bulk wholesale pricing, BKIPM certified, worldwide shipping.',
    moq: 'Minimum Order Quantity: 300 pieces per species',
    sizes: 'Size range: 2cm – 4.5cm',
    certifications: ['BKIPM Health Certificate', 'Airway Bill', 'Packing List'],
    features: ['Active, disease-free bottom feeders', 'Accustomed to commercial dry and live foods', 'Packed with ammonia-absorbing media', 'Consistent monthly supply capacity'],
    faqs: [
      { q: 'Which corydoras species are most popular for import?', a: 'Our top export species include Corydoras sterbai, C. panda, C. pygmaeus, C. aeneus, C. paleatus, and C. julii.' },
      { q: 'What is the packing density per box?', a: 'We optimize packing density based on airline regulations and oxygen ratios to ensure zero stress during transit.' }
    ]
  },
  'pleco-exporter': {
    name: 'Pleco',
    scientific: 'Loricariidae family',
    title: 'Exotic L-Number & Pleco Fish Exporter Indonesia',
    subtitle: 'Specialized Armored Catfish Wholesale Supplier for Global Aquatics Trade',
    description: 'From common Bristlenose to rare L-number plecos, Siripku Export provides legally sourced, quarantined armored catfish for specialty importers and wholesale aquarium centers worldwide.',
    metaDesc: 'Pleco fish exporter from Indonesia. L-number plecos, Bristlenose & exotic species. CITES compliant, professional export packing.',
    moq: 'Minimum Order Quantity: $1,000 USD mixed order value',
    sizes: 'Size range: 3cm – 12cm',
    certifications: ['BKIPM Health Certificate', 'CITES Permit (when required)', 'Customs Export Declaration'],
    features: ['Legal, sustainable aquaculture and wild collection', 'Strict quarantine and feeding protocols', 'Durable packaging resistant to spine puncture', 'Full documentation support for customs'],
    faqs: [
      { q: 'Do you supply rare L-number plecos?', a: 'Yes, we source seasonal L-numbers alongside commercially bred Bristlenose, Gold Nugget, and Royal Plecos.' },
      { q: 'Are export permits included for regulated species?', a: 'All necessary BKIPM and CITES documentation are prepared by our compliance team prior to cargo booking.' }
    ]
  },
  'tetra-exporter': {
    name: 'Tetra',
    scientific: 'Characidae family',
    title: 'Bulk Tropical Tetra Fish Exporter from Indonesia',
    subtitle: 'High-Volume Schooling Fish Wholesale Supplier for International Importers',
    description: 'Supply your retail network with active, brilliantly colored schooling tetras. Bred in large commercial aquaculture farms in Indonesia, our tetras exhibit exceptional resilience and hardiness.',
    metaDesc: 'Tetra fish exporter from Indonesia. Neon, Cardinal, Rummy Nose & schooling species. High volume wholesale, 98% survival guarantee.',
    moq: 'Minimum Order Quantity: 1,000 pieces (assorted tetra species)',
    sizes: 'Size range: 2cm – 3.5cm',
    certifications: ['BKIPM Health Certificate', 'Airway Bill', 'Commercial Invoice'],
    features: ['High-density school-ready conditioning', 'Vibrant natural pigmentation', 'Optimized box volume for lowest freight cost', 'Direct airline cargo coordination'],
    faqs: [
      { q: 'What tetra varieties do you export in bulk?', a: 'Neon Tetra, Cardinal Tetra, Rummy Nose, Black Phantom, Serpae, Ember, and Bleeding Heart Tetras.' },
      { q: 'How do you pack schooling fish for economy freight?', a: 'We pack tetras in oxygen-rich multi-bag compartments to maximize box efficiency and minimize air freight cost per fish.' }
    ]
  }
};

export async function generateStaticParams() {
  return Object.keys(fishData).map(slug => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const fish = fishData[slug] || fishData['guppy-exporter'];
  const url = absoluteUrl(`/species/${slug}`);
  return {
    title: fish.title,
    description: fish.metaDesc,
    alternates: { canonical: url },
    openGraph: {
      title: fish.title,
      description: fish.metaDesc,
      url,
      type: 'website',
      images: [{ url: CLOUDINARY_IMAGES[slug as keyof typeof CLOUDINARY_IMAGES] || CLOUDINARY_IMAGES.default }]
    },
  };
}

export default async function SpeciesPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const fish = fishData[slug] || fishData['guppy-exporter'];
  const heroImage = CLOUDINARY_IMAGES[slug as keyof typeof CLOUDINARY_IMAGES] || CLOUDINARY_IMAGES.default;

  const faqLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: fish.faqs.map(f => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a }
    }))
  };

  const productLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: `${fish.name} Wholesale Export - Siripku Export`,
    image: heroImage,
    description: fish.description,
    brand: {
      '@type': 'Brand',
      name: 'Siripku Export Indonesia'
    },
    offers: {
      '@type': 'AggregateOffer',
      priceCurrency: 'USD',
      price: '0.50',
      lowPrice: '0.20',
      highPrice: '15.00',
      offerCount: '500',
      availability: 'https://schema.org/InStock'
    }
  };

  return (
    <main className="min-h-screen bg-[#0b1120] text-white">
      <Navbar />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(productLd) }} />

      {/* Hero Section */}
      <section className="pt-28 pb-16 px-4 relative overflow-hidden">
        <div className="absolute inset-0 z-0 opacity-15">
          <img src={heroImage} alt={fish.title} className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-b from-[#0b1120] via-transparent to-[#0b1120]" />
        </div>

        <div className="max-w-6xl mx-auto relative z-10 grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div>
            <div className="flex items-center gap-2 mb-4">
              <span className="px-3 py-1 rounded-full text-xs font-semibold bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                Scientific: {fish.scientific}
              </span>
              <span className="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                B2B Wholesale Exporter
              </span>
            </div>
            <h1 className="text-3xl md:text-5xl font-bold mb-6 bg-gradient-to-r from-white via-slate-100 to-slate-400 bg-clip-text text-transparent leading-tight">
              {fish.title}
            </h1>
            <p className="text-lg text-slate-300 mb-6">{fish.subtitle}</p>
            <p className="text-sm text-slate-400 mb-8 leading-relaxed">{fish.description}</p>

            <div className="flex flex-col sm:flex-row gap-4">
              <a
                href="https://wa.me/6289652456206?text=Hello%20Siripku%20Export,%20I%20am%20an%20importer%20interested%20in%20wholesale%20quotation%20for%20"
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary text-base px-8 py-4 flex items-center justify-center gap-2 shadow-lg shadow-cyan-500/20"
              >
                <MessageCircle className="w-5 h-5" /> Request Wholesale Quotation
              </a>
              <a
                href="#specs"
                className="btn-secondary text-base px-6 py-4 flex items-center justify-center gap-2"
              >
                <PackageCheck className="w-5 h-5" /> View Export Specs
              </a>
            </div>
          </div>

          <div className="relative">
            <div className="relative rounded-2xl overflow-hidden border border-white/10 shadow-2xl bg-slate-900/50">
              <img
                src={heroImage}
                alt={`${fish.name} export quality from Indonesia`}
                className="w-full h-[380px] object-cover hover:scale-105 transition-transform duration-500"
              />
              <div className="absolute bottom-0 inset-x-0 p-6 bg-gradient-to-t from-black/90 via-black/50 to-transparent">
                <p className="text-xs text-cyan-400 font-semibold mb-1">INDONESIAN AQUACULTURE EXPORT</p>
                <p className="text-sm font-medium text-white">{fish.moq}</p>
                <p className="text-xs text-slate-300 mt-0.5">{fish.sizes}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* E-E-A-T Trust Badges */}
      <section className="py-12 px-4 border-y border-white/5 bg-[#0e1628]" id="specs">
        <div className="max-w-6xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-6">
          <div className="glass-card rounded-xl p-5 flex items-start gap-4">
            <Shield className="w-8 h-8 text-cyan-400 shrink-0 mt-1" />
            <div>
              <h3 className="text-sm font-semibold text-white">BKIPM Certified</h3>
              <p className="text-xs text-slate-400 mt-1">Official Indonesian quarantine & health clearance.</p>
            </div>
          </div>
          <div className="glass-card rounded-xl p-5 flex items-start gap-4">
            <Truck className="w-8 h-8 text-emerald-400 shrink-0 mt-1" />
            <div>
              <h3 className="text-sm font-semibold text-white">Global Air Cargo</h3>
              <p className="text-xs text-slate-400 mt-1">Direct airport-to-airport freight forwarding.</p>
            </div>
          </div>
          <div className="glass-card rounded-xl p-5 flex items-start gap-4">
            <Award className="w-8 h-8 text-purple-400 shrink-0 mt-1" />
            <div>
              <h3 className="text-sm font-semibold text-white">98% DOA Guarantee</h3>
              <p className="text-xs text-slate-400 mt-1">Insulated pure oxygen professional packing.</p>
            </div>
          </div>
          <div className="glass-card rounded-xl p-5 flex items-start gap-4">
            <FileText className="w-8 h-8 text-amber-400 shrink-0 mt-1" />
            <div>
              <h3 className="text-sm font-semibold text-white">Full Documentation</h3>
              <p className="text-xs text-slate-400 mt-1">AWB, Invoice, Packing List & CITES compliant.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Features & Advantages */}
      <section className="py-20 px-4">
        <div className="max-w-5xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <span className="text-xs font-semibold px-3 py-1 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
              WHOLESALE ADVANTAGES
            </span>
            <h2 className="text-3xl md:text-4xl font-bold mt-4 mb-4">Why Global Importers Choose Siripku Export</h2>
            <p className="text-slate-400 text-sm">We provide reliable, high-volume livestock supply chains tailored for commercial importers and distributors worldwide.</p>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            {fish.features.map((feat, i) => (
              <div key={i} className="glass-card rounded-xl p-6 flex items-start gap-4">
                <CheckCircle2 className="w-6 h-6 text-cyan-400 shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-base font-semibold text-white mb-1">Standard #{i + 1}</h3>
                  <p className="text-sm text-slate-300">{feat}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Export Documentation Section */}
      <section className="py-20 px-4 bg-[#0e1628]">
        <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
          <div>
            <span className="text-xs font-semibold px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/25">
              COMPLIANCE & EXPORT DOCS
            </span>
            <h2 className="text-3xl font-bold mt-4 mb-6">Seamless Customs Clearance Worldwide</h2>
            <p className="text-slate-300 text-sm mb-6 leading-relaxed">
              Navigating international ornamental fish regulations requires rigorous paperwork. Our dedicated export compliance team prepares all necessary documents prior to departure, ensuring seamless customs clearance at your destination port.
            </p>
            <ul className="space-y-3">
              {fish.certifications.map((cert, idx) => (
                <li key={idx} className="flex items-center gap-3 text-sm text-slate-200">
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                  <span>{cert}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="glass-card rounded-2xl p-8 border border-white/10">
            <h3 className="text-xl font-bold mb-4">Ready to Import {fish.name}?</h3>
            <p className="text-slate-400 text-sm mb-6">Get our current availability list, wholesale price tier, and freight estimate tailored to your nearest international airport.</p>
            <a
              href="https://wa.me/6289652456206?text=Hello%20Siripku%20Export,%20please%20send%20current%20stock%20list%20and%20wholesale%20pricing%20for%20"
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary w-full py-4 text-center block font-semibold text-base shadow-lg shadow-cyan-500/20"
            >
              Contact Export Desk via WhatsApp
            </a>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="py-20 px-4">
        <div className="max-w-3xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold mb-3">Frequently Asked Questions for Importers</h2>
            <p className="text-slate-400 text-sm">Everything you need to know about importing {fish.name} from Indonesia.</p>
          </div>

          <div className="space-y-4">
            {fish.faqs.map((faq, i) => (
              <details key={i} className="glass-card rounded-xl group border border-white/5">
                <summary className="p-6 cursor-pointer flex items-center justify-between font-semibold text-white list-none">
                  {faq.q}
                  <ChevronDown className="w-5 h-5 text-cyan-400 group-open:rotate-180 transition-transform" />
                </summary>
                <div className="px-6 pb-6 text-sm text-slate-300 leading-relaxed border-t border-white/5 pt-4">
                  {faq.a}
                </div>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Global B2B CTA */}
      <section className="py-20 px-4 bg-gradient-to-b from-[#0b1120] to-[#070b14]">
        <div className="max-w-4xl mx-auto text-center glass-card rounded-3xl p-12 border border-cyan-500/20 shadow-2xl relative overflow-hidden">
          <div className="absolute inset-0 bg-cyan-500/5 pointer-events-none" />
          <div className="relative z-10">
            <Globe className="w-12 h-12 text-cyan-400 mx-auto mb-6 animate-pulse" />
            <h2 className="text-3xl md:text-4xl font-bold mb-4">Partner with Indonesia’s Trusted Ornamental Exporter</h2>
            <p className="text-slate-300 text-sm max-w-2xl mx-auto mb-8">
              We supply commercial importers, wholesalers, and retail chains across 30+ countries. Let's discuss your livestock requirements today.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <a
                href="https://wa.me/6289652456206?text=Hello%20Siripku%20Export,%20I%20would%20like%20to%20place%20a%20wholesale%20order%20for%20"
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary text-base px-8 py-4 shadow-lg shadow-cyan-500/25"
              >
                <MessageCircle className="w-5 h-5" /> Chat with Export Manager
              </a>
              <Link href="/#inquiry" className="btn-secondary text-base px-8 py-4">
                Submit Formal RFQ Form
              </Link>
            </div>
          </div>
        </div>
      </section>

      <Footer />
      <WhatsAppButton />
    </main>
  );
}
