import { ReactNode } from "react";

interface Column<T> {
  key: string;
  label: string;
  render?: (row: T) => ReactNode;
  className?: string;
}

interface Props<T> {
  columns: Column<T>[];
  data: T[];
  keyField: keyof T;
  empty?: string;
}

export default function AdminTable<T>({ columns, data, keyField, empty = "No records found." }: Props<T>) {
  if (data.length === 0) {
    return <p className="text-sm text-black/40 py-6 text-center">{empty}</p>;
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm border-collapse">
        <thead>
          <tr className="border-b border-black/10">
            {columns.map((col) => (
              <th
                key={col.key}
                className={`text-left font-medium text-black/50 px-3 py-2 whitespace-nowrap ${col.className ?? ""}`}
              >
                {col.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-black/5">
          {data.map((row) => (
            <tr key={String(row[keyField])} className="hover:bg-black/2 transition-colors">
              {columns.map((col) => (
                <td key={col.key} className={`px-3 py-2.5 ${col.className ?? ""}`}>
                  {col.render ? col.render(row) : String((row as Record<string, unknown>)[col.key] ?? "")}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
