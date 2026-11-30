import { AdminEditor } from "@/components/AdminEditor";
export const metadata = { title: "Quản trị bài viết", robots: { index: false, follow: false } };
export default function AdminPage() {
  return <AdminEditor />;
}
