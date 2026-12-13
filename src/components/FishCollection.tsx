"use client";

import { motion, useInView } from "framer-motion";
import Image from "next/image";
import { useRef } from "react";
import Link from "next/link";
import { getCloudinaryUrl } from "@/lib/cloudinary";
import { SHRIMP_CATALOG } from "@/lib/shrimp-catalog";
import { GUPPY_CATALOG } from "@/lib/guppy-catalog";
import { CORYDORAS_CATALOG } from "@/lib/corydoras-catalog";

interface FishCategory {
  name: string;
  scientific: string;
  image: string;
  description: string;
  galleryCategory: string;
  varietyGroups?: { name: string; items: string[] }[];
  tag: string;
  href?: string;
}

interface FishCardContentProps {
  fish: FishCategory;
  handleCategoryClick: (category: string) => void;
}

function FishCardContent({ fish, handleCategoryClick }: FishCardContentProps) {
  return (
    <div className="h-full flex flex-col">
      <div className="relative aspect-[4/3] overflow-hidden bg-slate-950">
        <Image
          src={fish.image}
          alt={`${fish.name} - ${fish.scientific}`}
          fill
          className={`${fish.name === "Freshwater Shrimp" ? "object-contain p-2" : "object-cover"} transition-transform duration-700 group-hover:scale-105`}
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
        />
        <span className="absolute top-4 left-4 z-10 px-3 py-1 rounded-full text-xs font-bold bg-cyan-500/90 text-white backdrop-blur-sm">
          {fish.tag}
        </span>
      </div>

      <div className="p-5 flex flex-col flex-1">
        <h3 className="text-xl font-bold text-white mb-1">{fish.name}</h3>
        <p className="text-cyan-300/80 text-sm italic mb-3">{fish.scientific}</p>
        <p className="text-gray-300 text-sm mb-4 leading-relaxed flex-1">
          {fish.description}
        </p>
        {fish.varietyGroups && fish.varietyGroups.length > 0 && (
          <div className="space-y-4 mb-5">
            {fish.varietyGroups.map((group) => (
              <div key={group.name}>
                <h4 className="text-sm font-semibold text-cyan-300 mb-2">
                  {group.name} ({group.items.length} listed)
                </h4>
                <div className="flex flex-wrap gap-1.5">
                  {group.items.map((variety) => (
                    <span
                      key={variety}
                      className="px-2 py-1 rounded-full text-xs text-gray-300 bg-white/5 border border-white/10"
                    >
                      {variety}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
        <p className="text-xs text-gray-400 mb-4">
          Wholesale availability confirmed on request
        </p>
        <div className="flex gap-2">
          {fish.href ? (
            <Link
              href={fish.href}
              className="flex-1 py-2.5 rounded-lg bg-cyan-500/20 border border-cyan-500/30 text-cyan-300 text-sm font-semibold hover:bg-cyan-500/30 transition-colors text-center"
            >
              View Species →
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => handleCategoryClick(fish.galleryCategory)}
              className="flex-1 py-2.5 rounded-lg bg-cyan-500/20 border border-cyan-500/30 text-cyan-300 text-sm font-semibold hover:bg-cyan-500/30 transition-colors text-center"
            >
              View Gallery →
            </button>
          )}
          <a
            href="#inquiry"
            className="px-4 py-2.5 rounded-lg bg-white/5 border border-white/10 text-gray-300 text-sm font-semibold hover:bg-white/10 hover:text-white transition-colors text-center"
          >
            Inquire
          </a>
        </div>
      </div>
    </div>
  );
}

const fishCategories: FishCategory[] = [
  {
    name: "Freshwater Shrimp",
    scientific: "Neo Caridina & Caridina",
    image: getCloudinaryUrl(SHRIMP_CATALOG[0].publicId, { watermark: true }),
    description:
      "Premium quality Neocaridina and Caridina freshwater ornamental shrimp. Available in a wide spectrum of vibrant colors, grades, and stable lineages ready for international export.",
    galleryCategory: "Neocaridina",
    tag: "Featured Collection",
    href: "/species/shrimp-exporter",
  },
  {
    name: "Guppy",
    scientific: "Poecilia reticulata",
    image: getCloudinaryUrl(GUPPY_CATALOG[8].publicId, { watermark: true }),
    description:
      "Premium strain livebearers with vibrant colors, delta and ribbon tails, and striking patterns. Bred for superior health and vitality for global export.",
    galleryCategory: "Guppy",
    tag: "Featured Product",
    href: "/species/guppy-exporter",
  },
  {
    name: "Corydoras",
    scientific: "Corydoras spp.",
    image: getCloudinaryUrl(CORYDORAS_CATALOG[5].publicId, { watermark: true }),
    description:
      "Peaceful bottom-dwelling catfish for freshwater aquariums. High-demand varieties like Panda, Sterbai, Julii, and Venezuela Green ready for wholesale export.",
    galleryCategory: "Corydoras",
    tag: "Featured Product",
    href: "/species/corydoras-exporter",
  },
  {
    name: "Discus",
    scientific: "Symphysodon spp.",
    image: "https://res.cloudinary.com/dxnj8mv51/image/upload/siripku/discus-catalog/wild-discus",
    description:
      "Show-grade Discus with intense coloration and perfect body form. Wild and captive-bred varieties available for discerning collectors and breeders.",
    galleryCategory: "Discus",
    tag: "Premium Species",
    href: "/species/discus-exporter",
  },
  {
    name: "Betta",
    scientific: "Betta splendens & wild spp.",
    image: "https://res.cloudinary.com/dxnj8mv51/image/upload/siripku/betta-catalog/halfmoon-betta",
    description:
      "Halfmoon, Plakat, Crown Tail, and wild Betta species. Bred for superior finnage, color intensity, and genetic diversity for international markets.",
    galleryCategory: "Betta",
    tag: "Premium Species",
    href: "/species/betta-exporter",
  },
  {
    name: "Tetra",
    scientific: "Characidae family",
    image: "https://res.cloudinary.com/dxnj8mv51/image/upload/siripku/tetra-catalog/cardinal-tetra",
    description:
      "Cardinal, Neon, Rummynose, Emperor, and other schooling tetras. Vibrant colors and peaceful temperament ideal for community aquarium exports.",
    galleryCategory: "Tetra",
    tag: "Community Fish",
    href: "/species/tetra-exporter",
  },
  {
    name: "Pleco",
    scientific: "Loricariidae family",
    image: "https://res.cloudinary.com/dxnj8mv51/image/upload/siripku/pleco-catalog/bristlenose-pleco",
    description:
      "Bristlenose, Clown, Zebra, and other L-number Plecos. Algae-eating catfish with unique patterns, bred for the global ornamental fish trade.",
    galleryCategory: "Pleco",
    tag: "Specialty Fish",
    href: "/species/pleco-exporter",
  },
];

export default function FishCollection() {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-100px" });
  const handleCategoryClick = (category: string) => {
    window.dispatchEvent(new CustomEvent("selectGalleryCategory", { detail: category }));
    const gallerySection = document.getElementById("gallery");
    if (gallerySection) {
      gallerySection.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <section id="collection" className="relative py-24 lg:py-32 section-darker overflow-hidden">
      {/* Decorative */}
      <div className="absolute top-40 left-0 w-80 h-80 bg-cyan-500/5 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-20 right-0 w-96 h-96 bg-ocean-500/5 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8" ref={ref}>
        {/* Header */}
        <div className="text-center mb-16">
          <motion.span
            initial={{ opacity: 0, y: 20 }}
            animate={isInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.5 }}
            className="inline-block text-cyan-400 text-sm font-semibold tracking-[0.2em] uppercase mb-4"
          >
            Our Product Categories
          </motion.span>
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            animate={isInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white mb-6"
          >
            Tropical Freshwater Fish &
            <span className="gradient-text"> Ornamental Shrimp</span>
          </motion.h2>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={isInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="text-lg text-gray-400 max-w-3xl mx-auto"
          >
            Explore our core categories of tropical freshwater ornamental fish and shrimp.
            Each category links to detailed species pages with varieties, grades, and export
            specifications. Wholesale availability confirmed on request.
          </motion.p>
        </div>

        {/* Fish Grid */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {fishCategories.map((fish, i) => (
            <motion.div
              key={fish.name}
              initial={{ opacity: 0, y: 40 }}
              animate={isInView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.5, delay: 0.1 + i * 0.08 }}
              className="fish-card group overflow-hidden rounded-2xl cursor-pointer hover:border-cyan-500/50 transition-all duration-300"
            >
              {fish.href ? (
                <Link href={fish.href} className="block h-full">
                  <FishCardContent fish={fish} handleCategoryClick={handleCategoryClick} />
                </Link>
              ) : (
                <FishCardContent fish={fish} handleCategoryClick={handleCategoryClick} />
              )}
            </motion.div>
          ))}
        </div>

        {/* CTA */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.5, delay: 0.8 }}
          className="text-center mt-12"
        >
          <a href="#inquiry" className="btn-primary">
            Request Product Availability
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M5 12h14M12 5l7 7-7 7" />
            </svg>
          </a>
        </motion.div>
      </div>
    </section>
  );
}
