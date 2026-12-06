export interface AuthorSocialLink {
  label: string;
  url: string;
}

export interface AuthorProfile {
  slug: string;
  name: string;
  role: string;
  experience: string;
  bio: string;
  photoUrl: string | null;
  photoAlt: string;
  socialLinks: AuthorSocialLink[];
}

export const DEFAULT_AUTHOR_SLUG = 'siripku-editorial-team';

export const AUTHOR_PROFILES: Record<string, AuthorProfile> = {
  'siripku-editorial-team': {
    slug: 'siripku-editorial-team',
    name: 'Dhani Est.',
    role: 'Editorial Author',
    experience:
      'More than 10+ years of experience — author and hobbyist who started in the ornamental fish business and market since 2012.',
    bio: 'Author and aquarium hobbyist active in the ornamental fish business and market since 2012, writing export and care guides for Siripku Export.',
    photoUrl: '/images/author-dhani.png',
    photoAlt: 'Dhani Est. — Editorial Author at Siripku Export',
    socialLinks: [
      { label: 'LinkedIn', url: '[ISI MANUAL: URL LinkedIn penulis]' },
      { label: 'Instagram', url: 'https://instagram.com/siripku_official' },
      { label: 'YouTube', url: 'https://youtube.com/@siripku_id' },
    ],
  },
};

export function getAuthorProfile(slug?: string | null): AuthorProfile {
  if (slug && AUTHOR_PROFILES[slug]) {
    return AUTHOR_PROFILES[slug];
  }
  return AUTHOR_PROFILES[DEFAULT_AUTHOR_SLUG];
}

export function getAllAuthorProfiles(): AuthorProfile[] {
  return Object.values(AUTHOR_PROFILES);
}

export function isRealHttpUrl(value: string | null | undefined): value is string {
  if (!value) return false;
  return /^https?:\/\//i.test(value.trim());
}
