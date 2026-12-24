"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CircleCheck,
  Hourglass,
  Receipt,
  Wallet,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import RevenueChart from "../charts/RevenueChart";
import { getDashboardStats } from "../../services/dashboard";
import type { DashboardStats } from "../../services/dashboard";
import type { Call } from "../../lib/types";

const STATS_INITIALES: DashboardStats = {
  caTotal: 0,
  caEncaisse: 0,
  aEncaisser: 0,
  clients: 0,
  urgents: 0,
  termines: 0,
  appels: 0,
  facturesAEncaisser: 0,
};

type Teinte = "bleu" | "vert" | "ambre" | "rouge";

const TEINTES: Record<Teinte, string> = {
  bleu: "bg-blue-50 text-blue-600",
  vert: "bg-emerald-50 text-emerald-600",
  ambre: "bg-amber-50 text-amber-600",
  rouge: "bg-red-50 text-red-600",
};

function euros(valeur: number): string {
  return (
    valeur.toLocaleString("fr-FR", {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }) + " €"
  );
}

function Indicateur({
  titre,
  valeur,
  Icone,
  teinte,
}: {
  titre: string;
  valeur: string;
  Icone: LucideIcon;
  teinte: Teinte;
}) {
  return (
    <div className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <span
        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${TEINTES[teinte]}`}
      >
        <Icone size={22} />
      </span>
      <div className="min-w-0">
        <p className="text-sm text-slate-500">{titre}</p>
        <p className="truncate text-2xl font-bold text-slate-900">{valeur}</p>
      </div>
    </div>
  );
}

export default function FinancesPanel({ calls }: { calls: Call[] }) {
  const [stats, setStats] = useState<DashboardStats>(STATS_INITIALES);

  useEffect(() => {
    async function charger() {
      setStats(await getDashboardStats(calls));
    }

    charger();
  }, [calls]);

  return (
    <div className="grid gap-5">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Indicateur
          titre="Chiffre d'affaires total"
          valeur={euros(Number(stats.caTotal))}
          Icone={Wallet}
          teinte="bleu"
        />
        <Indicateur
          titre="Encaissé"
          valeur={euros(Number(stats.caEncaisse))}
          Icone={CircleCheck}
          teinte="vert"
        />
        <Indicateur
          titre="À encaisser"
          valeur={euros(Number(stats.aEncaisser))}
          Icone={Hourglass}
          teinte="ambre"
        />
        <Indicateur
          titre="Factures impayées"
          valeur={String(stats.facturesAEncaisser)}
          Icone={Receipt}
          teinte={stats.facturesAEncaisser > 0 ? "rouge" : "vert"}
        />
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              {"Chiffre d'affaires par mois"}
            </h3>
            <p className="text-xs text-slate-500">
              Total des factures émises, sur les 12 derniers mois au plus.
            </p>
          </div>

          <Link
            href="/factures"
            className="inline-flex items-center gap-1 text-sm font-semibold text-blue-600 hover:text-blue-700"
          >
            Voir les factures
            <ArrowRight size={14} />
          </Link>
        </div>

        <RevenueChart />
      </section>
    </div>
  );
}