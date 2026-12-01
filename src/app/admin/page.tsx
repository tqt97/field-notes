import { AdminEditor } from "@/components/AdminEditor";
import { SiteHeader } from "@/components/SiteShell";
export const metadata = { title: "Quản trị bài viết", robots: { index: false, follow: false } };
export default function AdminPage() {
  return (
    <div className="site-shell">
      <SiteHeader variant="admin" />
      <AdminEditor />
    </div>
  );
}
