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
    name: '[ISI MANUAL: Nama Penulis]',
    role: '[ISI MANUAL: Jabatan Penulis]',
    experience: '[ISI MANUAL: Pengalaman di bisnis ekspor ikan hias]',
    bio: '[ISI MANUAL: Profil singkat penulis dan spesialisasi ekspor ikan hias/udang air tawar]',
    photoUrl: null,
    photoAlt: '[ISI MANUAL: Alt text foto asli penulis]',
    socialLinks: [
      { label: 'LinkedIn', url: '[ISI MANUAL: URL LinkedIn penulis]' },
      { label: 'Instagram', url: 'https://instagram.com/siripkuexport' },
      { label: 'YouTube', url: 'https://youtube.com/@siripkuexport' },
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
