"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { Plus, Pencil, Trash2, Eye, EyeOff } from "lucide-react";

interface Page {
  id: number;
  title: string;
  slug: string;
  isPublished: boolean;
  sortOrder: number;
  updatedAt: string;
}

export default function AdminPagesPage() {
  const [pageList, setPageList] = useState<Page[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    const res = await fetch("/api/admin/pages?pageSize=50");
    if (res.ok) {
      const d = await res.json() as any;
      setPageList(d.data ?? []);
    }
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const handleDelete = async (id: number, title: string) => {
    if (!confirm(`Delete "${title}"?`)) return;
    await fetch(`/api/admin/pages/${id}`, { method: "DELETE" });
    load();
  };

  const handleToggle = async (id: number, current: boolean) => {
    await fetch(`/api/admin/pages/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isPublished: !current }),
    });
    load();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold tracking-tight">Static Pages</h1>
        <Link
          href="/admin/pages/new"
          className="btn-pill btn-black text-sm px-4 py-1.5 flex items-center gap-1.5"
        >
          <Plus size={14} /> New Page
        </Link>
      </div>

      {loading ? (
        <p className="text-sm text-black/40">Loading…</p>
      ) : pageList.length === 0 ? (
        <p className="text-sm text-black/40">No pages yet.</p>
      ) : (
        <div className="border border-black/10 rounded-lg overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-black/5 border-b border-black/10">
              <tr>
                <th className="text-left px-4 py-2.5 font-medium">Title</th>
                <th className="text-left px-4 py-2.5 font-medium">Slug</th>
                <th className="text-left px-4 py-2.5 font-medium">Order</th>
                <th className="text-left px-4 py-2.5 font-medium">Status</th>
                <th className="text-right px-4 py-2.5 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {pageList.map((p) => (
                <tr key={p.id} className="border-t border-black/5 hover:bg-black/2">
                  <td className="px-4 py-3 font-medium">{p.title}</td>
                  <td className="px-4 py-3 text-black/50 font-mono text-xs">/pages/{p.slug}</td>
                  <td className="px-4 py-3 text-black/50">{p.sortOrder}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs border ${p.isPublished ? "bg-green-50 text-green-700 border-green-200" : "bg-gray-50 text-gray-500 border-gray-200"}`}>
                      {p.isPublished ? "Published" : "Hidden"}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => handleToggle(p.id, p.isPublished)}
                        className="p-1.5 rounded hover:bg-black/5 text-black/40 hover:text-black"
                        title={p.isPublished ? "Hide" : "Publish"}
                      >
                        {p.isPublished ? <EyeOff size={15} /> : <Eye size={15} />}
                      </button>
                      <Link
                        href={`/admin/pages/${p.id}`}
                        className="p-1.5 rounded hover:bg-black/5 text-black/40 hover:text-black"
                        title="Edit"
                      >
                        <Pencil size={15} />
                      </Link>
                      <button
                        onClick={() => handleDelete(p.id, p.title)}
                        className="p-1.5 rounded hover:bg-red-50 text-black/40 hover:text-red-600"
                        title="Delete"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
