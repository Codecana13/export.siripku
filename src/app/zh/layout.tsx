import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: {
    default: '印尼观赏鱼批发供应商 | Siripku Export',
    template: '%s | Siripku Export',
  },
  other: { 'content-language': 'zh-CN' },
};

export default function ZhLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  // Root <html lang> stays "en" for the English tree; the zh subtree declares its own language.
  return <div lang="zh-Hans">{children}</div>;
}
