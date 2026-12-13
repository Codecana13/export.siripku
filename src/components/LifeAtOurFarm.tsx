"use client";

import { motion, useInView } from "framer-motion";
import { useRef } from "react";
import Image from "next/image";
import { getCloudinaryUrl } from "@/lib/cloudinary";

const activities = [
  {
    src: getCloudinaryUrl("siripku/farm/siripku/daily-fish-feeding", { width: 800, height: 600, crop: "fill", quality: "auto" }),
    label: "Daily Ornamental Fish Care",
    caption: "Daily feeding and care routines for ornamental freshwater fish.",
  },
  {
    src: getCloudinaryUrl("siripku/farm/siripku/fish-health-observation", { width: 800, height: 600, crop: "fill", quality: "auto" }),
    label: "Fish Health Observation",
    caption: "Regular health monitoring and observation of fish stock.",
  },
  {
    src: getCloudinaryUrl("siripku/farm/siripku/fish-selection-grading", { width: 800, height: 600, crop: "fill", quality: "auto" }),
    label: "Fish Selection & Grading",
    caption: "Careful selection and grading of fish for wholesale orders.",
  },
  {
    src: getCloudinaryUrl("siripku/farm/siripku/freshwater-shrimp-maintenance", { width: 800, height: 600, crop: "fill", quality: "auto" }),
    label: "Freshwater Shrimp Maintenance",
    caption: "Daily care and maintenance of freshwater ornamental shrimp.",
  },
  {
    src: getCloudinaryUrl("siripku/farm/siripku/farmer-community", { width: 800, height: 600, crop: "fill", quality: "auto" }),
    label: "Farmer Collaboration",
    caption: "Working together with ornamental fish farmers in our network.",
  },
  {
    src: getCloudinaryUrl("siripku/farm/siripku/packing-preparation", { width: 800, height: 600, crop: "fill", quality: "auto" }),
    label: "Packing Preparation",
    caption: "Preparing aquatic livestock for wholesale export orders.",
  },
  {
    src: getCloudinaryUrl("siripku/farm/siripku/water-management", { width: 800, height: 600, crop: "fill", quality: "auto" }),
    label: "Water Management",
    caption: "Maintaining optimal water conditions for aquatic livestock health.",
  },
  {
    src: getCloudinaryUrl("siripku/farm/siripku/farm-daily-activities", { width: 800, height: 600, crop: "fill", quality: "auto" }),
    label: "Daily Farm Activities",
    caption: "Ongoing daily work involved in ornamental fish farming and care.",
  },
  {
    src: getCloudinaryUrl("siripku/farm/siripku/ornamental-fish-selection", { width: 800, height: 600, crop: "fill", quality: "auto" }),
    label: "Fish Selection",
    caption: "Selecting premium ornamental fish for international buyers.",
  },
];

export default function LifeAtOurFarm() {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-100px" });

  return (
    <section id="life-at-farm" className="relative py-24 lg:py-32 section-dark overflow-hidden">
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
            Daily Farm Life
          </motion.span>
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            animate={isInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white mb-6"
          >
            Life at Our Farm
          </motion.h2>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={isInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="text-lg text-gray-400 max-w-3xl mx-auto leading-relaxed"
          >
            Behind every shipment is the dedication of people who work with ornamental fish every day. From daily fish care and feeding to selection, grading, and preparation, these activities reflect the care and attention involved in our sourcing process.
          </motion.p>
        </div>

        <div className="grid sm:grid-cols-3 lg:grid-cols-4 gap-6">
          {activities.map((activity, i) => (
            <motion.div
              key={activity.src}
              initial={{ opacity: 0, y: 40 }}
              animate={isInView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.5, delay: 0.1 + i * 0.06 }}
              className="glass-card rounded-2xl overflow-hidden card-hover group flex flex-col"
            >
              <div className="relative aspect-[4/3] overflow-hidden bg-[#083344]/30">
                <Image
                  src={activity.src}
                  alt={activity.label}
                  fill
                  className="object-cover group-hover:scale-105 transition-transform duration-500"
                  sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 25vw"
                  unoptimized
                  loading="lazy"
                />
              </div>
              <div className="p-6 flex flex-col flex-1">
                <h3 className="text-white font-bold mb-2">{activity.label}</h3>
                <p className="text-gray-400 text-sm leading-relaxed flex-1">{activity.caption}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
