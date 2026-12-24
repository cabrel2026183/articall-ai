"use client";

import { useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { supabase } from "../../lib/supabase";
import type { Invoice } from "../../lib/types";

type RevenuePoint = {
  mois: string;
  revenue: number;
};

type InvoiceRevenue = Pick<Invoice, "created_at" | "total_amount">;

const MOIS_MIN = 6;
const MOIS_MAX = 12;

function formaterEuros(valeur: number): string {
  return (
    valeur.toLocaleString("fr-FR", {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }) + " €"
  );
}

function construirePoints(factures: InvoiceRevenue[]): RevenuePoint[] {
  const maintenant = new Date();
  const indexMaintenant = maintenant.getFullYear() * 12 + maintenant.getMonth();

  const totaux = new Map<number, number>();
  let premier = indexMaintenant;

  factures.forEach((facture) => {
    if (!facture.created_at) return;

    const date = new Date(facture.created_at);
    const index = date.getFullYear() * 12 + date.getMonth();

    totaux.set(index, (totaux.get(index) || 0) + Number(facture.total_amount || 0));

    if (index < premier) premier = index;
  });

  // Entre 6 et 12 mois affichés, mois sans facture compris.
  const debut = Math.min(
    Math.max(premier, indexMaintenant - (MOIS_MAX - 1)),
    indexMaintenant - (MOIS_MIN - 1)
  );

  const points: RevenuePoint[] = [];

  for (let index = debut; index <= indexMaintenant; index++) {
    const annee = Math.floor(index / 12);
    const mois = index % 12;

    const libelle = new Date(annee, mois, 1).toLocaleDateString("fr-FR", {
      month: "short",
    });

    points.push({
      mois:
        mois === 0 || index === debut
          ? `${libelle} ${String(annee).slice(2)}`
          : libelle,
      revenue: totaux.get(index) || 0,
    });
  }

  return points;
}

export default function RevenueChart() {
  const [data, setData] = useState<RevenuePoint[]>([]);
  const [aDesFactures, setADesFactures] = useState(true);

  useEffect(() => {
    async function chargerChiffreAffaires() {
      const { data: invoicesData, error } = await supabase
        .from("invoices")
        .select("created_at, total_amount")
        .order("created_at", { ascending: true });

      if (error) {
        console.error("Erreur chargement chiffre d'affaires :", error);
        setData([]);
        return;
      }

      const factures = (invoicesData as InvoiceRevenue[]) || [];

      setADesFactures(factures.length > 0);
      setData(construirePoints(factures));
    }

    chargerChiffreAffaires();
  }, []);

  if (!aDesFactures) {
    return (
      <p className="rounded-xl bg-slate-50 px-4 py-10 text-center text-sm text-slate-500">
        Aucune facture pour l&apos;instant.
      </p>
    );
  }

  return (
    <div style={{ width: "100%", height: "280px" }}>
      <ResponsiveContainer>
        <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />

          <XAxis
            dataKey="mois"
            tickLine={false}
            axisLine={false}
            tick={{ fill: "#64748b", fontSize: 12 }}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            width={64}
            tick={{ fill: "#64748b", fontSize: 12 }}
            tickFormatter={(valeur) => formaterEuros(Number(valeur))}
          />

          <Tooltip
            cursor={{ fill: "#f1f5f9" }}
            formatter={(valeur) => [
              formaterEuros(Number(valeur)),
              "Chiffre d'affaires",
            ]}
          />

          <Bar
            dataKey="revenue"
            fill="#2563eb"
            radius={[6, 6, 0, 0]}
            maxBarSize={44}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}