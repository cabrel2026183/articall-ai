"use client";

import { useEffect, useState } from "react";
import { Search } from "lucide-react";
import { supabase } from "../lib/supabase";

type Technician = {
  id: string;
  name: string;
};

type FiltersProps = {
  search: string;
  setSearch: (value: string) => void;
  filtreUrgence: string;
  setFiltreUrgence: (value: string) => void;
  filtreTechnicien: string;
  setFiltreTechnicien: (value: string) => void;
};

const FILTRES_URGENCE = [
  { id: "tous", label: "Tous", point: "" },
  { id: "urgent", label: "Urgents", point: "bg-red-500" },
  { id: "important", label: "Importants", point: "bg-orange-500" },
  { id: "normal", label: "Normaux", point: "bg-emerald-500" },
] as const;

export default function Filters({
  search,
  setSearch,
  filtreUrgence,
  setFiltreUrgence,
  filtreTechnicien,
  setFiltreTechnicien,
}: FiltersProps) {
  const [technicians, setTechnicians] = useState<Technician[]>([]);

  useEffect(() => {
    async function chargerTechniciens() {
      const { data, error } = await supabase
        .from("technicians")
        .select("id, name")
        .order("name", { ascending: true });

      if (error) {
        console.error("Erreur chargement techniciens :", error);
        return;
      }

      setTechnicians(data || []);
    }

    chargerTechniciens();
  }, []);

  return (
    <div className="mb-4 flex flex-wrap items-center gap-3">
      <div className="relative w-full sm:w-80">
        <Search
          size={16}
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
        />
        <input
          type="text"
          placeholder="Rechercher par nom ou téléphone..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
        />
      </div>

      <div className="inline-flex flex-wrap rounded-xl bg-slate-100 p-1">
        {FILTRES_URGENCE.map((filtre) => (
          <button
            key={filtre.id}
            type="button"
            aria-pressed={filtreUrgence === filtre.id}
            onClick={() => setFiltreUrgence(filtre.id)}
            className={`inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-semibold transition ${
              filtreUrgence === filtre.id
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-500 hover:text-slate-700"
            }`}
          >
            {filtre.point && (
              <span className={`h-2 w-2 rounded-full ${filtre.point}`} />
            )}
            {filtre.label}
          </button>
        ))}
      </div>

      <select
        value={filtreTechnicien}
        onChange={(e) => setFiltreTechnicien(e.target.value)}
        className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
      >
        <option value="tous">Tous les techniciens</option>

        {technicians.map((tech) => (
          <option key={tech.id} value={tech.name}>
            {tech.name}
          </option>
        ))}
      </select>
    </div>
  );
}