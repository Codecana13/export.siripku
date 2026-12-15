import Link from 'next/link';
import { ExternalLink, FileText, Globe, KeyRound, Lock, Users, type LucideIcon } from 'lucide-react';
import { getSiteUrl } from '@/lib/site';

const SITE_NAME = 'Siripku Export';
const SITE_DESCRIPTION =
  'Siripku is an Indonesia-based tropical freshwater fish exporter supplying ornamental fish and freshwater shrimp to international wholesalers, importers and distributors.';
const CONTACT_EMAIL = 'export.siripku@gmail.com';
const WHATSAPP = '+62 896 5245 6206';

function ReadOnlyField({
  label,
  value,
  multiline = false,
}: {
  label: string;
  value: string;
  multiline?: boolean;
}) {
  return (
    <div className="grid gap-1.5">
      <span className="text-xs font-medium" style={{ color: 'var(--admin-text-muted)' }}>
        {label}
      </span>
      {multiline ? (
        <textarea className="admin-input resize-none" rows={3} value={value} readOnly />
      ) : (
        <input className="admin-input" value={value} readOnly />
      )}
    </div>
  );
}

function Section({
  icon: Icon,
  title,
  children,
}: {
  icon: LucideIcon;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="admin-card p-6">
      <div className="flex items-center gap-2 mb-4">
        <Icon className="w-4 h-4 text-cyan-400" />
        <h2 className="text-lg font-semibold" style={{ color: 'var(--admin-text)' }}>
          {title}
        </h2>
      </div>
      <div className="space-y-3 text-sm" style={{ color: 'var(--admin-text-secondary)' }}>
        {children}
      </div>
    </section>
  );
}

export default function SettingsPage() {
  const siteUrl = getSiteUrl();

  return (
    <div className="space-y-6 admin-fade-in">
      <div>
        <h1 className="text-2xl font-bold" style={{ color: 'var(--admin-text)' }}>
          Settings
        </h1>
        <p className="text-sm mt-1" style={{ color: 'var(--admin-text-muted)' }}>
          CMS configuration overview. This build reads values from the deployed site configuration
          and does not persist CMS-wide settings.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Section icon={Globe} title="General">
          <ReadOnlyField label="Site Name" value={SITE_NAME} />
          <ReadOnlyField label="Site Description" value={SITE_DESCRIPTION} multiline />
          <ReadOnlyField label="Site URL" value={siteUrl} />
          <ReadOnlyField label="WhatsApp" value={WHATSAPP} />
          <ReadOnlyField label="Contact Email" value={CONTACT_EMAIL} />
          <p
            className="flex items-start gap-2 text-xs"
            style={{ color: 'var(--admin-text-muted)' }}
          >
            <Lock className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            Read-only. Update these values in site configuration/environment; they are used by the
            public site.
          </p>
        </Section>

        <Section icon={Users} title="Team Access">
          <p>
            CMS access is controlled by the <code>cms_admins</code> allowlist in Supabase. Each admin
            must have a matching Auth user.
          </p>
          <p>
            Invite, suspend, or change roles in Supabase Authentication. This page does not store a
            member list, so it contains no hardcoded team data.
          </p>
        </Section>

        <Section icon={FileText} title="SEO">
          <p>
            SEO metadata is managed per article in the article editor. There are no global SEO
            defaults in this deployment.
          </p>
          <Link
            href="/admin/articles"
            className="inline-flex items-center gap-1 text-xs font-medium text-cyan-400 hover:text-cyan-300"
          >
            Manage articles
            <ExternalLink className="w-3 h-3" />
          </Link>
        </Section>

        <Section icon={KeyRound} title="API Keys & Security">
          <p>
            API keys for AI, Google Search Console, and Cloudinary are stored in environment
            variables or a secret manager. They are never displayed or saved in the browser CMS.
          </p>
          <p>
            Security and notification settings are not configurable in this build. Rotate keys in
            the provider or secret store if they are exposed.
          </p>
        </Section>
      </div>
    </div>
  );
}
