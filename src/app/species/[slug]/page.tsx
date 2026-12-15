import { redirect } from 'next/navigation';
import type { Metadata } from 'next';
import { absoluteUrl } from '@/lib/site';

export async function generateStaticParams() {
  return [
    { slug: 'guppy-exporter' },
    { slug: 'discus-exporter' },
    { slug: 'betta-exporter' },
    { slug: 'corydoras-exporter' },
    { slug: 'pleco-exporter' },
    { slug: 'tetra-exporter' },
  ];
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const url = absoluteUrl(`/species/${slug}`);
  return {
    title: 'Siripku Export | Indonesian Ornamental Fish & Shrimp Exporter',
    description: 'Leading ornamental fish and shrimp exporter from Indonesia. Worldwide wholesale shipping.',
    alternates: { canonical: absoluteUrl('/') },
  };
}

export default async function SpeciesPage() {
  redirect('/');
}
