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
          alt: "Fieldnotes — Ghi chép về công nghệ & công việc",
        },
      ],
    }
  : {};
export const metadata: Metadata = {
  metadataBase: new URL(site),
  title: { default: "Fieldnotes — Ghi chép về công nghệ & công việc", template: "%s | Fieldnotes" },
  description: "Ghi chép thực tế về phần mềm, nghề phát triển sản phẩm và những điều đáng lưu giữ.",
  applicationName: "Fieldnotes",
  keywords: ["công nghệ", "phần mềm", "hệ thống", "sản phẩm số", "phát triển sản phẩm", "tư duy kỹ thuật"],
  authors: [{ name: "Fieldnotes", url: site }],
  creator: "Fieldnotes",
  publisher: "Fieldnotes",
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
    siteName: "Fieldnotes",
    title: "Fieldnotes",
    description: "Ghi chép về công nghệ & công việc.",
    url: site,
    ...coverMetadata,
  },
  twitter: {
    card: "summary_large_image",
    title: "Fieldnotes — Ghi chép về công nghệ & công việc",
    description: "Ghi chép về công nghệ & công việc.",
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
