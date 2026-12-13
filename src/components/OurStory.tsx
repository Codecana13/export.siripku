"use client";

import { motion, useInView } from "framer-motion";
import { useRef } from "react";
import Image from "next/image";
import { getCloudinaryUrl } from "@/lib/cloudinary";

export default function OurStory() {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-100px" });

  return (
    <section id="our-story" className="relative py-24 lg:py-32 section-dark overflow-hidden">
      <div className="absolute top-0 right-0 w-96 h-96 bg-cyan-500/5 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-72 h-72 bg-ocean-500/5 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8" ref={ref}>
        <div className="text-center mb-16 lg:mb-20">
          <motion.span
            initial={{ opacity: 0, y: 20 }}
            animate={isInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.5 }}
            className="inline-block text-cyan-400 text-sm font-semibold tracking-[0.2em] uppercase mb-4"
          >
            Company History
          </motion.span>
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            animate={isInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white mb-6"
          >
            Our Story: Growing Together Since 2010
          </motion.h2>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={isInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="text-lg text-gray-400 max-w-3xl mx-auto leading-relaxed"
          >
            Siripku's journey began in 2010, rooted in a community of ornamental fish farmers who came together with a shared vision: to strengthen their businesses, support one another, and create greater opportunities for Indonesia's ornamental fish industry.
          </motion.p>
        </div>

        <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
          <motion.div
            initial={{ opacity: 0, x: -40 }}
            animate={isInView ? { opacity: 1, x: 0 } : {}}
            transition={{ duration: 0.6, delay: 0.3 }}
          >
            <div className="glass-card rounded-2xl p-8 lg:p-10">
              <p className="text-gray-300 leading-relaxed mb-6">
                What started as a collective effort among local fish farmers grew into a broader ambition — connecting Indonesia's ornamental fish resources with international markets.
              </p>
              <p className="text-gray-300 leading-relaxed mb-6">
                Today, Siripku is building on that foundation to become a reliable export partner for importers, wholesalers, distributors, and aquarium businesses around the world.
              </p>
              <p className="text-gray-300 leading-relaxed mb-8">
                We believe that strong partnerships begin with trusted relationships, consistent communication, and a shared commitment to long-term growth. From local fish farming roots to your export partner in Indonesia.
              </p>
              <a href="#inquiry" className="btn-primary inline-flex items-center gap-2">
                Request Wholesale Stocklist & Export Quotation
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M5 12h14M12 5l7 7-7 7" />
                </svg>
              </a>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 40 }}
            animate={isInView ? { opacity: 1, x: 0 } : {}}
            transition={{ duration: 0.6, delay: 0.4 }}
          >
            <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-[#083344]/30 border border-[#0891b2]/20">
              <Image
                src={getCloudinaryUrl("siripku/farm/siripku/farmer-community", { width: 800, height: 600, crop: "fill", quality: "auto" })}
                alt="Ornamental fish farmers collaborating at Siripku farm facility in West Java, Indonesia"
                fill
                className="object-cover"
                sizes="(max-width: 1024px) 100vw, 50vw"
                unoptimized
              />
            </div>
            <p className="mt-4 text-sm text-gray-400 text-center">
              Working together with ornamental fish farmers — the foundation of Siripku since 2010.
            </p>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
