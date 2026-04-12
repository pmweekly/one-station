"use client";
import { useState, useEffect } from "react";
import {
  Plus, Trash2, ToggleLeft, ToggleRight,
  ChevronDown, ChevronUp, Code2, Type,
  Heading1, Image, Link, Gamepad2,
} from "lucide-react";

type BlockType = "HTML" | "PARAGRAPH" | "HEADING" | "BANNER_AD" | "URL_LINK" | "GAME_LIST";

interface Block {
  id: number;
  type: BlockType;
  content: string;
  sortOrder: number;
  isEnabled: number;
}

interface Zone {
  id: number;
  zoneKey: string;
  label: string;
  blocks: Block[];
}

// ─── Content shape per block type ─────────────────────────
interface ContentHTML       { html: string }
interface ContentParagraph  { text: string }
interface ContentHeading    { text: string; level: 1 | 2 }
interface ContentBannerAd   { imageUrl: string; linkUrl: string; altText: string }
interface ContentUrlLink    { url: string; label: string }
interface ContentGameList   { categorySlug: string; collectionSlug: string; limit: number }

type ContentMap = {
  HTML: ContentHTML;
  PARAGRAPH: ContentParagraph;
  HEADING: ContentHeading;
  BANNER_AD: ContentBannerAd;
  URL_LINK: ContentUrlLink;
  GAME_LIST: ContentGameList;
};

const defaultContent: ContentMap = {
  HTML:       { html: "" },
  PARAGRAPH:  { text: "" },
  HEADING:    { text: "", level: 2 },
  BANNER_AD:  { imageUrl: "", linkUrl: "", altText: "" },
  URL_LINK:   { url: "", label: "" },
  GAME_LIST:  { categorySlug: "", collectionSlug: "", limit: 12 },
};

function parseContent<T extends BlockType>(type: T, raw: string): ContentMap[T] {
  try {
    const parsed = JSON.parse(raw);
    return { ...defaultContent[type], ...parsed } as ContentMap[T];
  } catch {
    // HTML type may be stored as raw string from legacy data
    if (type === "HTML") return { html: raw } as ContentMap[T];
    return { ...defaultContent[type] } as ContentMap[T];
  }
}

function serializeContent<T extends BlockType>(type: T, fields: ContentMap[T]): string {
  return JSON.stringify(fields);
}

function getPreview(type: BlockType, raw: string): string {
  try {
    const c = parseContent(type, raw);
    switch (type) {
      case "HTML":       return (c as ContentHTML).html.replace(/<[^>]+>/g, " ").trim().slice(0, 60) || "(empty HTML)";
      case "PARAGRAPH":  return (c as ContentParagraph).text.slice(0, 60) || "(empty)";
      case "HEADING":    return `H${(c as ContentHeading).level}: ${(c as ContentHeading).text.slice(0, 50)}` || "(empty)";
      case "BANNER_AD":  return (c as ContentBannerAd).imageUrl || "(no image)";
      case "URL_LINK":   return (c as ContentUrlLink).label || (c as ContentUrlLink).url || "(empty)";
      case "GAME_LIST":  {
        const g = c as ContentGameList;
        const parts = [];
        if (g.categorySlug)   parts.push(`category: ${g.categorySlug}`);
        if (g.collectionSlug) parts.push(`collection: ${g.collectionSlug}`);
        parts.push(`limit: ${g.limit ?? 12}`);
        return parts.join(", ");
      }
    }
  } catch { return raw.slice(0, 60); }
}

// ─── Type-specific field editor ───────────────────────────
function ContentEditor<T extends BlockType>({
  type,
  fields,
  onChange,
}: {
  type: T;
  fields: ContentMap[T];
  onChange: (f: ContentMap[T]) => void;
}) {
  const upd = (patch: Partial<ContentMap[T]>) => onChange({ ...fields, ...patch } as ContentMap[T]);

  switch (type) {
    case "HTML": {
      const f = fields as ContentHTML;
      return (
        <textarea
          className="w-full border border-black/15 rounded-md px-3 py-2 text-xs font-mono min-h-[100px] resize-y focus:outline-none focus:border-black"
          value={f.html}
          onChange={(e) => upd({ html: e.target.value } as any)}
          placeholder="<p>HTML content…</p>"
        />
      );
    }
    case "PARAGRAPH": {
      const f = fields as ContentParagraph;
      return (
        <textarea
          className="w-full border border-black/15 rounded-md px-3 py-2 text-sm min-h-[80px] resize-y focus:outline-none focus:border-black"
          value={f.text}
          onChange={(e) => upd({ text: e.target.value } as any)}
          placeholder="Paragraph text…"
        />
      );
    }
    case "HEADING": {
      const f = fields as ContentHeading;
      return (
        <div className="space-y-2">
          <input
            className="w-full border border-black/15 rounded-md px-3 py-1.5 text-sm focus:outline-none focus:border-black"
            value={f.text}
            onChange={(e) => upd({ text: e.target.value } as any)}
            placeholder="Heading text…"
          />
          <div className="flex gap-3 text-sm">
            {([1, 2] as const).map((lvl) => (
              <label key={lvl} className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="radio"
                  className="accent-black"
                  checked={f.level === lvl}
                  onChange={() => upd({ level: lvl } as any)}
                />
                H{lvl}
              </label>
            ))}
          </div>
        </div>
      );
    }
    case "BANNER_AD": {
      const f = fields as ContentBannerAd;
      return (
        <div className="space-y-2">
          <input
            className="w-full border border-black/15 rounded-md px-3 py-1.5 text-sm focus:outline-none focus:border-black"
            value={f.imageUrl}
            onChange={(e) => upd({ imageUrl: e.target.value } as any)}
            placeholder="Image URL (https://…)"
          />
          <input
            className="w-full border border-black/15 rounded-md px-3 py-1.5 text-sm focus:outline-none focus:border-black"
            value={f.linkUrl}
            onChange={(e) => upd({ linkUrl: e.target.value } as any)}
            placeholder="Link URL (optional)"
          />
          <input
            className="w-full border border-black/15 rounded-md px-3 py-1.5 text-sm focus:outline-none focus:border-black"
            value={f.altText}
            onChange={(e) => upd({ altText: e.target.value } as any)}
            placeholder="Alt text (optional)"
          />
        </div>
      );
    }
    case "URL_LINK": {
      const f = fields as ContentUrlLink;
      return (
        <div className="space-y-2">
          <input
            className="w-full border border-black/15 rounded-md px-3 py-1.5 text-sm focus:outline-none focus:border-black"
            value={f.url}
            onChange={(e) => upd({ url: e.target.value } as any)}
            placeholder="/path or https://…"
          />
          <input
            className="w-full border border-black/15 rounded-md px-3 py-1.5 text-sm focus:outline-none focus:border-black"
            value={f.label}
            onChange={(e) => upd({ label: e.target.value } as any)}
            placeholder="Link label text"
          />
        </div>
      );
    }
    case "GAME_LIST": {
      const f = fields as ContentGameList;
      return (
        <div className="space-y-2">
          <input
            className="w-full border border-black/15 rounded-md px-3 py-1.5 text-sm focus:outline-none focus:border-black"
            value={f.categorySlug}
            onChange={(e) => upd({ categorySlug: e.target.value } as any)}
            placeholder="Category slug (optional)"
          />
          <input
            className="w-full border border-black/15 rounded-md px-3 py-1.5 text-sm focus:outline-none focus:border-black"
            value={f.collectionSlug}
            onChange={(e) => upd({ collectionSlug: e.target.value } as any)}
            placeholder="Collection slug (optional)"
          />
          <div className="flex items-center gap-2">
            <label className="text-xs text-black/50 whitespace-nowrap">Max games</label>
            <input
              type="number"
              className="w-24 border border-black/15 rounded-md px-3 py-1.5 text-sm focus:outline-none focus:border-black"
              value={f.limit}
              min={1}
              max={100}
              onChange={(e) => upd({ limit: parseInt(e.target.value, 10) || 12 } as any)}
            />
          </div>
        </div>
      );
    }
    default:
      return null;
  }
}

const BLOCK_ICONS: Record<BlockType, React.ReactNode> = {
  HTML:       <Code2 size={14} />,
  PARAGRAPH:  <Type size={14} />,
  HEADING:    <Heading1 size={14} />,
  BANNER_AD:  <Image size={14} />,
  URL_LINK:   <Link size={14} />,
  GAME_LIST:  <Gamepad2 size={14} />,
};

const BLOCK_LABELS: Record<BlockType, string> = {
  HTML:       "HTML",
  PARAGRAPH:  "Paragraph",
  HEADING:    "Heading",
  BANNER_AD:  "Banner / Ad",
  URL_LINK:   "Link",
  GAME_LIST:  "Game List",
};

// ─── BlockEditor ──────────────────────────────────────────
function BlockEditor({
  block,
  onToggle,
  onDelete,
  onUpdate,
}: {
  block: Block;
  onToggle: () => void;
  onDelete: () => void;
  onUpdate: (content: string) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const [fields, setFields] = useState(() => parseContent(block.type, block.content));

  const handleSave = () => {
    onUpdate(serializeContent(block.type, fields as any));
    setExpanded(false);
  };

  const handleCancel = () => {
    setFields(parseContent(block.type, block.content));
    setExpanded(false);
  };

  return (
    <div className={`border border-black/10 rounded-lg ${block.isEnabled ? "" : "opacity-50"}`}>
      <div className="flex items-center gap-2 px-3 py-2">
        <span className="text-black/40">{BLOCK_ICONS[block.type]}</span>
        <span className="text-xs font-medium text-black/50">{BLOCK_LABELS[block.type]}</span>
        <span className="flex-1 text-xs text-black/40 truncate">
          {getPreview(block.type, block.content)}
        </span>
        <button onClick={onToggle} className="p-1 rounded hover:bg-black/5" title="Toggle enable">
          {block.isEnabled ? (
            <ToggleRight size={16} className="text-green-600" />
          ) : (
            <ToggleLeft size={16} className="text-black/30" />
          )}
        </button>
        <button onClick={() => setExpanded((v) => !v)} className="p-1 rounded hover:bg-black/5">
          {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </button>
        <button onClick={onDelete} className="p-1 rounded hover:bg-red-50 hover:text-red-600">
          <Trash2 size={14} />
        </button>
      </div>
      {expanded && (
        <div className="border-t border-black/5 px-3 py-3 space-y-3">
          <ContentEditor
            type={block.type}
            fields={fields as any}
            onChange={(f) => setFields(f as any)}
          />
          <div className="flex gap-2">
            <button onClick={handleSave} className="btn-pill btn-black text-xs px-3 py-1">
              Save Block
            </button>
            <button onClick={handleCancel} className="btn-pill btn-white text-xs px-3 py-1">
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── ZoneSection ─────────────────────────────────────────
function ZoneSection({ zone, onRefresh }: { zone: Zone; onRefresh: () => void }) {
  const [addType, setAddType] = useState<BlockType>("HTML");
  const [addFields, setAddFields] = useState<ContentMap[BlockType]>({ ...defaultContent.HTML });
  const [adding, setAdding] = useState(false);
  const [showAdd, setShowAdd] = useState(false);

  const handleTypeChange = (t: BlockType) => {
    setAddType(t);
    setAddFields({ ...defaultContent[t] });
  };

  const handleAddBlock = async () => {
    setAdding(true);
    await fetch(`/api/admin/layout/${zone.zoneKey}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: addType, content: serializeContent(addType, addFields as any) }),
    });
    setAddFields({ ...defaultContent[addType] });
    setShowAdd(false);
    setAdding(false);
    onRefresh();
  };

  const handleToggle = async (blockId: number) => {
    await fetch(`/api/admin/layout/blocks/${blockId}`, { method: "PATCH" });
    onRefresh();
  };

  const handleDelete = async (blockId: number) => {
    if (!confirm("Delete this block?")) return;
    await fetch(`/api/admin/layout/blocks/${blockId}`, { method: "DELETE" });
    onRefresh();
  };

  const handleUpdate = async (blockId: number, content: string) => {
    await fetch(`/api/admin/layout/blocks/${blockId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content }),
    });
    onRefresh();
  };

  return (
    <div className="border border-black/10 rounded-lg overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 border-b border-black/5 bg-black/[0.02]">
        <div>
          <span className="text-sm font-medium">{zone.label}</span>
          <span className="ml-2 text-xs text-black/30 font-mono">{zone.zoneKey}</span>
        </div>
        <button
          onClick={() => setShowAdd((v) => !v)}
          className="btn-pill btn-white text-xs px-3 py-1 flex items-center gap-1"
        >
          <Plus size={12} /> Add Block
        </button>
      </div>

      <div className="p-3 space-y-2">
        {showAdd && (
          <div className="border border-dashed border-black/20 rounded-lg p-3 space-y-3 bg-white">
            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(BLOCK_LABELS) as BlockType[]).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => handleTypeChange(t)}
                  className={`flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs transition-colors ${
                    addType === t
                      ? "bg-black text-white border-black"
                      : "bg-white text-black/60 border-black/20 hover:border-black/50"
                  }`}
                >
                  {BLOCK_ICONS[t]}
                  {BLOCK_LABELS[t]}
                </button>
              ))}
            </div>
            <ContentEditor
              type={addType}
              fields={addFields as any}
              onChange={(f) => setAddFields(f as any)}
            />
            <div className="flex gap-2">
              <button
                onClick={handleAddBlock}
                disabled={adding}
                className="btn-pill btn-black text-xs px-3 py-1 disabled:opacity-50"
              >
                Add
              </button>
              <button onClick={() => setShowAdd(false)} className="btn-pill btn-white text-xs px-3 py-1">
                Cancel
              </button>
            </div>
          </div>
        )}

        {zone.blocks.length === 0 && !showAdd && (
          <p className="text-xs text-black/30 py-3 text-center">No blocks in this zone.</p>
        )}

        {zone.blocks.map((block) => (
          <BlockEditor
            key={block.id}
            block={block}
            onToggle={() => handleToggle(block.id)}
            onDelete={() => handleDelete(block.id)}
            onUpdate={(content) => handleUpdate(block.id, content)}
          />
        ))}
      </div>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────
export default function AdminLayoutPage() {
  const [zones, setZones] = useState<Zone[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    const res = await fetch("/api/admin/layout");
    if (res.ok) {
      const d = await res.json() as any;
      setZones(d.data ?? []);
    }
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold tracking-tight">Layout Builder</h1>
      <p className="text-sm text-black/50">
        Add content blocks to different zones on the site. Changes take effect immediately.
      </p>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-20 rounded bg-black/5 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          {zones.map((zone) => (
            <ZoneSection key={zone.id} zone={zone} onRefresh={load} />
          ))}
        </div>
      )}
    </div>
  );
}
