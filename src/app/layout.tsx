import type { Metadata } from "next";
import "./globals.css";
import { ThemeProvider } from "@/components/ThemeProvider";
import { DEFAULT_COVER, getSiteUrl, socialImagesEnabled } from "@/lib/constants";
const site = getSiteUrl();
const coverMetadata = socialImagesEnabled()
  ? {
      images: [
        {
          url: DEFAULT_COVER,
          width: 1774,
          height: 887,
          alt: "tqt97.blog — Những chi tiết đáng giữ lại khi xây phần mềm",
        },
      ],
    }
  : {};
export const metadata: Metadata = {
  metadataBase: new URL(site),
  title: { default: "tqt97.blog — Những chi tiết đáng giữ lại", template: "%s | tqt97.blog" },
  description:
    "Những ghi chép dài về phần mềm, database và những quyết định không thể nhìn thấy từ bên ngoài.",
  applicationName: "tqt97.blog",
  keywords: ["công nghệ", "phần mềm", "hệ thống", "sản phẩm số", "phát triển sản phẩm", "tư duy kỹ thuật"],
  authors: [{ name: "tqt97.blog", url: site }],
  creator: "tqt97.blog",
  publisher: "tqt97.blog",
  category: "technology",
  formatDetection: { telephone: false },
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
    shortcut: ["/icon.svg"],
    apple: [{ url: "/apple-icon.svg", type: "image/svg+xml" }],
  },
  manifest: "/manifest.webmanifest",
  alternates: { canonical: "/", types: { "application/rss+xml": "/feed.xml" } },
  openGraph: {
    type: "website",
    locale: "vi_VN",
    siteName: "tqt97.blog",
    title: "tqt97.blog",
    description: "Những chi tiết đáng giữ lại khi xây phần mềm.",
    url: site,
    ...coverMetadata,
  },
  twitter: {
    card: "summary_large_image",
    title: "tqt97.blog — Những chi tiết đáng giữ lại",
    description: "Những chi tiết đáng giữ lại khi xây phần mềm.",
    ...(socialImagesEnabled() ? { images: [DEFAULT_COVER] } : {}),
  },
  robots: { index: true, follow: true },
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="vi" suppressHydrationWarning>
      <body>
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
