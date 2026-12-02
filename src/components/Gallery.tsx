"use client";

import { motion, useInView } from "framer-motion";
import Image from "next/image";
import { useRef, useState, useEffect } from "react";
import { getCloudinaryUrl } from "@/lib/cloudinary";
import { SHRIMP_CATALOG } from "@/lib/shrimp-catalog";
import { GUPPY_CATALOG } from "@/lib/guppy-catalog";
import { CORYDORAS_CATALOG } from "@/lib/corydoras-catalog";
import { CICHLID_MIX_CATALOG } from "@/lib/cichlid-catalog";
import { TETRA_MIX_CATALOG } from "@/lib/tetra-catalog";
import { BETTA_CATALOG } from "@/lib/betta-catalog";

const categories = ["All", "Neocaridina", "Caridina", "Guppy", "Corydoras", "Cichlid Mix", "Tetra Mix", "Betta"];

const galleryItems = [
  ...SHRIMP_CATALOG.map((shrimp) => ({
    src: getCloudinaryUrl(shrimp.publicId, { watermark: true }),
    category: shrimp.category,
    title: shrimp.name,
    desc: `${shrimp.category} freshwater shrimp`,
    aspect: "1:1",
  })),
  ...GUPPY_CATALOG.map((guppy) => ({
    src: getCloudinaryUrl(guppy.publicId, { watermark: true }),
    category: "Guppy",
    title: guppy.name,
    desc: "Poecilia reticulata ornamental guppy",
    aspect: "16:9",
  })),
  ...CORYDORAS_CATALOG.map((cory) => ({
    src: getCloudinaryUrl(cory.publicId, { watermark: true }),
    category: "Corydoras",
    title: cory.name,
    desc: "Corydoras freshwater bottom-dweller",
    aspect: "1:1",
  })),
  ...CICHLID_MIX_CATALOG.map((cichlid) => ({
    src: getCloudinaryUrl(cichlid.publicId, { watermark: true }),
    category: "Cichlid Mix",
    title: cichlid.name,
    desc: `${cichlid.tradeName} (${cichlid.scientific})`,
    aspect: cichlid.aspectRatio,
  })),
  ...TETRA_MIX_CATALOG.map((tetra) => ({
    src: getCloudinaryUrl(tetra.publicId, { watermark: true }),
    category: "Tetra Mix",
    title: tetra.name,
    desc: `${tetra.tradeName} (${tetra.scientific})`,
    aspect: tetra.aspectRatio,
  })),
  ...BETTA_CATALOG.map((betta) => ({
    src: getCloudinaryUrl(betta.publicId, { watermark: true }),
    category: "Betta",
    title: betta.name,
    desc: `${betta.tradeName} (${betta.scientific})`,
    aspect: betta.aspectRatio,
  })),
];

export default function Gallery() {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-100px" });
  const [activeCategory, setActiveCategory] = useState("All");
  const [selectedImage, setSelectedImage] = useState<number | null>(null);

  useEffect(() => {
    const handleSelectCategory = (e: Event) => {
      const customEvent = e as CustomEvent<string>;
      if (customEvent.detail && categories.includes(customEvent.detail)) {
        setActiveCategory(customEvent.detail);
      }
    };

    window.addEventListener("selectGalleryCategory", handleSelectCategory);
    return () => window.removeEventListener("selectGalleryCategory", handleSelectCategory);
  }, []);

  const filtered =
    activeCategory === "All"
      ? galleryItems
      : galleryItems.filter((item) => item.category === activeCategory);

  return (
    <section id="gallery" className="relative py-24 lg:py-32 section-dark overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8" ref={ref}>
        {/* Header */}
        <div className="text-center mb-12">
          <motion.span
            initial={{ opacity: 0, y: 20 }}
            animate={isInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.5 }}
            className="inline-block text-cyan-400 text-sm font-semibold tracking-[0.2em] uppercase mb-4"
          >
            Visual Showcase
          </motion.span>
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            animate={isInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white mb-6"
          >
            Our <span className="gradient-text">Featured Products</span>
          </motion.h2>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={isInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="text-lg text-gray-400 max-w-2xl mx-auto"
          >
            Discover shrimp varieties from our promotional list, alongside Corydoras and Guppies.
          </motion.p>
        </div>

        {/* Filter Tabs */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.5, delay: 0.3 }}
          className="flex flex-wrap justify-center gap-2 mb-10"
        >
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`px-5 py-2.5 rounded-xl text-sm font-semibold transition-all duration-300 ${
                activeCategory === cat
                  ? "bg-gradient-to-r from-cyan-500 to-ocean-600 text-white shadow-lg shadow-cyan-500/25"
                  : "glass text-gray-400 hover:text-white hover:bg-white/10"
              }`}
            >
              {cat}
            </button>
          ))}
        </motion.div>

        {/* Gallery Grid */}
        <motion.div layout className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {filtered.map((item, i) => (
            <motion.button
              type="button"
              key={`${item.title}-${i}`}
              layout
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ duration: 0.4, delay: i * 0.05 }}
              className="group overflow-hidden rounded-2xl bg-slate-900 text-left"
              onClick={() => setSelectedImage(i)}
            >
              <div
                className={`relative overflow-hidden ${
                  item.aspect === "1:1"
                    ? "aspect-square bg-slate-950"
                    : "aspect-[16/9] bg-slate-950"
                }`}
              >
                <Image
                  src={item.src}
                  alt={`${item.title} - ${item.desc}`}
                  fill
                  className="object-contain p-1 transition-transform duration-700 group-hover:scale-105"
                  sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                />
              </div>
              <div className="p-3">
                <h4 className="text-white font-semibold text-sm">{item.title}</h4>
                <p className="text-cyan-300/80 text-xs">{item.category}</p>
              </div>
            </motion.button>
          ))}
        </motion.div>
      </div>

      {/* Lightbox */}
      {selectedImage !== null && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4"
          onClick={() => setSelectedImage(null)}
        >
          <motion.div
            initial={{ scale: 0.8 }}
            animate={{ scale: 1 }}
            className={`relative max-w-4xl w-full rounded-2xl overflow-hidden ${
              filtered[selectedImage]?.aspect === "1:1"
                ? "aspect-square max-h-[80vh] bg-slate-950"
                : "aspect-video bg-slate-950"
            }`}
          >
            <Image
              src={filtered[selectedImage].src}
              alt={`${filtered[selectedImage].title} - ${filtered[selectedImage].desc}`}
              fill
              className="object-contain"
            />
            <div className="absolute bottom-0 left-0 right-0 p-6 bg-gradient-to-t from-black/80 to-transparent">
              <h3 className="text-white text-xl font-bold">{filtered[selectedImage]?.title}</h3>
              <p className="text-gray-300">{filtered[selectedImage]?.desc}</p>
            </div>
            <button
              onClick={() => setSelectedImage(null)}
              className="absolute top-4 right-4 w-10 h-10 rounded-full glass flex items-center justify-center text-white hover:bg-white/20 transition-colors"
            >
              ✕
            </button>
          </motion.div>
        </motion.div>
      )}
    </section>
  );
}
