"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Plus } from "lucide-react";
import Apercu from "./dashboard/Apercu";
import FinancesPanel from "./dashboard/FinancesPanel";
import type { Call } from "../lib/types";

type DashboardProps = {
  calls: Call[];
  onNouvelAppel?: () => void;
  // Contenu de l'onglet « Interventions » (filtres + tableau / calendrier).
  interventions: ReactNode;
};

type Onglet = "apercu" | "interventions" | "finances";

const ONGLETS: { id: Onglet; label: string }[] = [
  { id: "apercu", label: "Aperçu" },
  { id: "interventions", label: "Interventions" },
  { id: "finances", label: "Finances" },
];

export default function Dashboard({
  calls,
  onNouvelAppel,
  interventions,
}: DashboardProps) {
  const [onglet, setOnglet] = useState<Onglet>("apercu");

  // On retrouve l'onglet choisi si la page est rouverte ou si l'on revient
  // en arrière depuis une fiche d'intervention.
  useEffect(() => {
    const valeur = new URLSearchParams(window.location.search).get("onglet");

    if (valeur === "interventions" || valeur === "finances") {
      setOnglet(valeur);
    }
  }, []);

  function choisirOnglet(nouvelOnglet: Onglet) {
    setOnglet(nouvelOnglet);

    const parametres = new URLSearchParams(window.location.search);

    if (nouvelOnglet === "apercu") {
      parametres.delete("onglet");
    } else {
      parametres.set("onglet", nouvelOnglet);
    }

    const requete = parametres.toString();

    window.history.replaceState(
      null,
      "",
      requete ? `?${requete}` : window.location.pathname
    );
  }

  return (
    <div className="grid gap-6">
      {/* EN-TÊTE */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-slate-900">Tableau de bord</h1>

        {onNouvelAppel && (
          <button
            type="button"
            onClick={onNouvelAppel}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white shadow-md shadow-blue-600/25 transition hover:bg-blue-700"
          >
            <Plus size={18} />
            Nouvel appel
          </button>
        )}
      </div>

      {/* ONGLETS */}
      <div role="tablist" className="flex gap-1 border-b border-slate-200">
        {ONGLETS.map((item) => {
          const actif = onglet === item.id;

          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={actif}
              onClick={() => choisirOnglet(item.id)}
              className={`-mb-px border-b-2 px-4 py-2.5 text-sm font-semibold transition ${
                actif
                  ? "border-blue-600 text-blue-700"
                  : "border-transparent text-slate-500 hover:text-slate-800"
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {onglet === "apercu" && <Apercu calls={calls} />}
      {onglet === "interventions" && interventions}
      {onglet === "finances" && <FinancesPanel calls={calls} />}
    </div>
  );
}