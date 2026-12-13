"use client";

import { motion, useInView } from "framer-motion";
import { useRef } from "react";
import Image from "next/image";
import { getCloudinaryUrl } from "@/lib/cloudinary";

const facilities = [
  {
    src: getCloudinaryUrl("siripku/farm/siripku/ornamental-fish-farm-facility", { width: 800, height: 600, crop: "fill", quality: "auto" }),
    label: "Ornamental Fish Farm Facilities",
    caption: "Farm facilities where ornamental freshwater fish are raised and cared for.",
    category: "Our Partner Farms",
  },
  {
    src: getCloudinaryUrl("siripku/farm/siripku/freshwater-fish-holding-tanks", { width: 800, height: 600, crop: "fill", quality: "auto" }),
    label: "Ornamental Fish Holding Tanks",
    caption: "Holding tanks used for conditioning fish before export preparation.",
    category: "Our Partner Farms",
  },
  {
    src: getCloudinaryUrl("siripku/farm/siripku/fish-breeding-maintenance", { width: 800, height: 600, crop: "fill", quality: "auto" }),
    label: "Fish Breeding & Maintenance Areas",
    caption: "Breeding and daily maintenance areas for ornamental fish stock.",
    category: "Our Partner Farms",
  },
  {
    src: getCloudinaryUrl("siripku/farm/siripku/water-filtration-system", { width: 800, height: 600, crop: "fill", quality: "auto" }),
    label: "Water Management & Filtration",
    caption: "Water management and filtration systems supporting fish health.",
    category: "Our Partner Farms",
  },
  {
    src: getCloudinaryUrl("siripku/farm/siripku/fish-grading-sorting", { width: 800, height: 600, crop: "fill", quality: "auto" }),
    label: "Fish Selection & Preparation",
    caption: "Fish selection and grading area for wholesale order preparation.",
    category: "Our Partner Farms",
  },
];

export default function OurFacilities() {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-100px" });

  return (
    <section id="our-facilities" className="relative py-24 lg:py-32 section-darker overflow-hidden">
      <div className="absolute top-40 left-0 w-80 h-80 bg-cyan-500/5 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-20 right-0 w-96 h-96 bg-ocean-500/5 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8" ref={ref}>
        <div className="text-center mb-16 lg:mb-20">
          <motion.span
            initial={{ opacity: 0, y: 20 }}
            animate={isInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.5 }}
            className="inline-block text-cyan-400 text-sm font-semibold tracking-[0.2em] uppercase mb-4"
          >
            Farm Facilities
          </motion.span>
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            animate={isInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white mb-6"
          >
            A Closer Look at Our Facilities
          </motion.h2>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={isInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="text-lg text-gray-400 max-w-3xl mx-auto leading-relaxed"
          >
            Explore the facilities and working environments behind our ornamental freshwater fish and shrimp sourcing activities in Indonesia. Our photographs offer a closer look at the people, environments, and daily work involved in caring for and preparing aquatic livestock.
          </motion.p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {facilities.map((facility, i) => (
            <motion.div
              key={facility.src}
              initial={{ opacity: 0, y: 40 }}
              animate={isInView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.5, delay: 0.1 + i * 0.08 }}
              className="glass-card rounded-2xl overflow-hidden card-hover group"
            >
              <div className="relative aspect-[4/3] overflow-hidden bg-[#083344]/30">
                <Image
                  src={facility.src}
                  alt={facility.label}
                  fill
                  className="object-cover group-hover:scale-105 transition-transform duration-500"
                  sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
                  unoptimized
                />
              </div>
              <div className="p-6">
                <span className="text-cyan-400 text-xs font-semibold uppercase tracking-wider mb-2 block">
                  {facility.category}
                </span>
                <h3 className="text-white font-bold mb-2">{facility.label}</h3>
                <p className="text-gray-400 text-sm leading-relaxed">{facility.caption}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
