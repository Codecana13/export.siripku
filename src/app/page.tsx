import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";
import About from "@/components/About";
import FishCollection from "@/components/FishCollection";
import OurStory from "@/components/OurStory";
import OurFacilities from "@/components/OurFacilities";
import LifeAtOurFarm from "@/components/LifeAtOurFarm";
import WhyChooseUs from "@/components/WhyChooseUs";
import ExportProcess from "@/components/ExportProcess";
import Gallery from "@/components/Gallery";
import Testimonials from "@/components/Testimonials";
import FAQ from "@/components/FAQ";
import TrustBuilder from "@/components/TrustBuilder";
import InquiryForm from "@/components/InquiryForm";
import Footer from "@/components/Footer";
import WhatsAppButton from "@/components/WhatsAppButton";
import LocationMap from "@/components/LocationMap";
import { HOME_FAQS } from "@/lib/home-faqs";
import { absoluteUrl, getSiteUrl } from "@/lib/site";

export default function Home() {
  const siteUrl = getSiteUrl();

  const homeJsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": `${siteUrl}/#webpage`,
        url: siteUrl,
        name: "Siripku Export — Freshwater Shrimp, Corydoras & Guppy Supplier from Indonesia",
        isPartOf: { "@id": `${siteUrl}/#website` },
        about: { "@id": `${siteUrl}/#organization` },
        breadcrumb: { "@id": `${siteUrl}/#breadcrumb` },
        primaryImageOfPage: {
          "@type": "ImageObject",
          url: absoluteUrl("/images/og-cover.jpg"),
        },
        inLanguage: "en",
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${siteUrl}/#breadcrumb`,
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "Home",
            item: siteUrl,
          },
        ],
      },
      {
        "@type": ["WholesaleStore", "LocalBusiness"],
        "@id": `${siteUrl}/#localbusiness`,
        name: "Siripku Export",
        url: siteUrl,
        image: absoluteUrl("/images/og-cover.jpg"),
        logo: absoluteUrl("/logo.png"),
        telephone: "+62-896-5245-6206",
        email: "export.siripku@gmail.com",
        priceRange: "$$",
        address: {
          "@type": "PostalAddress",
          addressRegion: "West Java",
          addressCountry: "ID",
        },
        geo: {
          "@type": "GeoCoordinates",
          latitude: -6.385070469518857,
          longitude: 106.73967891046117,
        },
        hasMap:
          "https://google.com/maps/search/?api=1&query=-6.385070469518857,106.73967891046117",
        areaServed: "Worldwide",
        parentOrganization: { "@id": `${siteUrl}/#organization` },
      },
      {
        "@type": "Service",
        "@id": `${siteUrl}/#export-service`,
        name: "Wholesale Freshwater Shrimp & Ornamental Fish Export",
        provider: { "@id": `${siteUrl}/#organization` },
        serviceType: "International Live Ornamental Fish & Freshwater Shrimp Wholesale Export",
        areaServed: "Worldwide",
        hasOfferCatalog: {
          "@type": "OfferCatalog",
          name: "Siripku Export Wholesale Catalog",
          itemListElement: [
            {
              "@type": "Offer",
              itemOffered: {
                "@type": "Service",
                name: "Neocaridina & Caridina Freshwater Shrimp (Wholesale)",
              },
            },
            {
              "@type": "Offer",
              itemOffered: {
                "@type": "Service",
                name: "Corydoras Catfish Export",
              },
            },
            {
              "@type": "Offer",
              itemOffered: {
                "@type": "Service",
                name: "Show-Grade Guppy Export",
              },
            },
            {
              "@type": "Offer",
              itemOffered: {
                "@type": "Service",
                name: "Betta, Tetra Mix & Cichlid Mix Wholesale",
              },
            },
          ],
        },
      },
      {
        "@type": "FAQPage",
        "@id": `${siteUrl}/#faq`,
        mainEntity: HOME_FAQS.map((item) => ({
          "@type": "Question",
          name: item.q,
          acceptedAnswer: {
            "@type": "Answer",
            text: item.a,
          },
        })),
      },
    ],
  };

  return (
    <main className="min-h-screen bg-[#0b1120] text-white">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(homeJsonLd) }}
      />
      <Navbar />
      <Hero />
      <About />
      <FishCollection />
      <OurStory />
      <OurFacilities />
      <LifeAtOurFarm />
      <WhyChooseUs />
      <ExportProcess />
      <Gallery />
      <Testimonials />
      <TrustBuilder />
      <FAQ />
      <LocationMap />
      <InquiryForm />
      <Footer />
      <WhatsAppButton />
    </main>
  );
}
