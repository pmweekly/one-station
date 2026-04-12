"use client";
import { useState, useEffect } from "react";
import { Plus, Pencil, Trash2, GripVertical, Check, X } from "lucide-react";

interface Category {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  sortOrder: number;
}

function CategoryRow({
  cat,
  onDelete,
  onSave,
}: {
  cat: Category;
  onDelete: (id: number) => void;
  onSave: (id: number, data: Partial<Category>) => Promise<void>;
}) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(cat.name);
  const [slug, setSlug] = useState(cat.slug);
  const [desc, setDesc] = useState(cat.description ?? "");

  const handleSave = async () => {
    await onSave(cat.id, { name, slug, description: desc });
    setEditing(false);
  };

  return editing ? (
    <tr className="bg-black/2">
      <td className="px-3 py-2"><GripVertical size={14} className="text-black/20" /></td>
      <td className="px-3 py-2">
        <input
          className="w-full border border-black/20 rounded px-2 py-1 text-sm focus:outline-none focus:border-black"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </td>
      <td className="px-3 py-2">
        <input
          className="w-full border border-black/20 rounded px-2 py-1 text-sm focus:outline-none focus:border-black"
          value={slug}
          onChange={(e) => setSlug(e.target.value)}
        />
      </td>
      <td className="px-3 py-2">
        <input
          className="w-full border border-black/20 rounded px-2 py-1 text-sm focus:outline-none focus:border-black"
          value={desc}
          onChange={(e) => setDesc(e.target.value)}
          placeholder="Optional description"
        />
      </td>
      <td className="px-3 py-2 w-20">
        <div className="flex gap-1">
          <button onClick={handleSave} className="p-1.5 rounded hover:bg-green-50 hover:text-green-700">
            <Check size={14} />
          </button>
          <button onClick={() => setEditing(false)} className="p-1.5 rounded hover:bg-black/5">
            <X size={14} />
          </button>
        </div>
      </td>
    </tr>
  ) : (
    <tr className="border-b border-black/5 hover:bg-black/2">
      <td className="px-3 py-2.5 text-black/20 cursor-grab"><GripVertical size={14} /></td>
      <td className="px-3 py-2.5 font-medium text-sm">{cat.name}</td>
      <td className="px-3 py-2.5 text-sm text-black/50">{cat.slug}</td>
      <td className="px-3 py-2.5 text-sm text-black/40 truncate max-w-xs">{cat.description ?? "—"}</td>
      <td className="px-3 py-2.5 w-20">
        <div className="flex gap-1">
          <button onClick={() => setEditing(true)} className="p-1.5 rounded hover:bg-black/5">
            <Pencil size={14} />
          </button>
          <button
            onClick={() => onDelete(cat.id)}
            className="p-1.5 rounded hover:bg-red-50 hover:text-red-600"
          >
            <Trash2 size={14} />
          </button>
        </div>
      </td>
    </tr>
  );
}

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [newName, setNewName] = useState("");
  const [adding, setAdding] = useState(false);

  const load = async () => {
    setLoading(true);
    const res = await fetch("/api/admin/categories");
    if (res.ok) {
      const d = await res.json() as any;
      setCategories(d.data ?? []);
    }
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setAdding(true);
    const slug = newName.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-");
    await fetch("/api/admin/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newName.trim(), slug }),
    });
    setNewName("");
    setAdding(false);
    load();
  };

  const handleSave = async (id: number, data: Partial<Category>) => {
    await fetch(`/api/admin/categories/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    load();
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Delete this category?")) return;
    await fetch(`/api/admin/categories/${id}`, { method: "DELETE" });
    load();
  };

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold tracking-tight">Categories</h1>

      {/* Add form */}
      <form onSubmit={handleAdd} className="flex gap-2 items-center">
        <input
          className="border border-black/15 rounded-full px-4 py-1.5 text-sm flex-1 max-w-xs focus:outline-none focus:border-black"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="New category name…"
          required
        />
        <button
          type="submit"
          disabled={adding}
          className="btn-pill btn-black text-sm px-4 py-1.5 flex items-center gap-1.5 disabled:opacity-50"
        >
          <Plus size={14} /> Add
        </button>
      </form>

      {loading ? (
        <div className="space-y-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-10 rounded bg-black/5 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="overflow-x-auto border border-black/10 rounded-lg">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-black/10">
                <th className="px-3 py-2 text-left text-black/40 font-medium w-8" />
                <th className="px-3 py-2 text-left text-black/40 font-medium">Name</th>
                <th className="px-3 py-2 text-left text-black/40 font-medium">Slug</th>
                <th className="px-3 py-2 text-left text-black/40 font-medium">Description</th>
                <th className="px-3 py-2 w-20" />
              </tr>
            </thead>
            <tbody>
              {categories.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-3 py-6 text-sm text-black/40 text-center">
                    No categories yet.
                  </td>
                </tr>
              ) : (
                categories.map((cat) => (
                  <CategoryRow
                    key={cat.id}
                    cat={cat}
                    onDelete={handleDelete}
                    onSave={handleSave}
                  />
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
