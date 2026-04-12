"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { Plus, Pencil, Trash2 } from "lucide-react";
import AdminTable from "@/components/admin/AdminTable";

interface Collection {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  sortOrder: number;
}

export default function AdminCollectionsPage() {
  const [collections, setCollections] = useState<Collection[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    const res = await fetch("/api/admin/collections");
    if (res.ok) {
      const d = await res.json() as any;
      setCollections(d.data ?? []);
    }
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const handleDelete = async (id: number, name: string) => {
    if (!confirm(`Delete collection "${name}"?`)) return;
    await fetch(`/api/admin/collections/${id}`, { method: "DELETE" });
    load();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold tracking-tight">Collections</h1>
        <Link
          href="/admin/collections/new"
          className="btn-pill btn-black text-sm px-4 py-1.5 flex items-center gap-1.5"
        >
          <Plus size={14} /> New Collection
        </Link>
      </div>

      {loading ? (
        <div className="space-y-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-10 rounded bg-black/5 animate-pulse" />
          ))}
        </div>
      ) : (
        <AdminTable
          data={collections}
          keyField="id"
          columns={[
            {
              key: "name",
              label: "Name",
              render: (c) => (
                <Link href={`/admin/collections/${c.id}`} className="font-medium hover:underline">
                  {c.name}
                </Link>
              ),
            },
            { key: "slug", label: "Slug", render: (c) => <span className="text-black/50">{c.slug}</span> },
            {
              key: "description",
              label: "Description",
              render: (c) => (
                <span className="text-black/40 truncate block max-w-xs">{c.description ?? "—"}</span>
              ),
            },
            {
              key: "actions",
              label: "",
              className: "w-20",
              render: (c) => (
                <div className="flex gap-1">
                  <Link href={`/admin/collections/${c.id}`} className="p-1.5 rounded hover:bg-black/5">
                    <Pencil size={14} />
                  </Link>
                  <button
                    onClick={() => handleDelete(c.id, c.name)}
                    className="p-1.5 rounded hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ),
            },
          ]}
        />
      )}
    </div>
  );
}
