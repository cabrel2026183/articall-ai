"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  ChevronRight,
  CircleCheck,
  Hourglass,
  Plus,
  Wallet,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import ActionsDuJour from "./dashboard/ActionsDuJour";
import RevenueChart from "./charts/RevenueChart";
import Pastille, {
  estTermine,
  pastilleStatut,
} from "./ui/Pastille";
import { getDashboardStats } from "../services/dashboard";
import type { DashboardStats } from "../services/dashboard";
import type { Call } from "../lib/types";

type DashboardProps = {
  calls: Call[];
  onNouvelAppel?: () => void;
};

const STATS_INITIALES: DashboardStats = {
  caTotal: 0,
  caEncaisse: 0,
  aEncaisser: 0,
  clients: 0,
  urgents: 0,
  termines: 0,
  appels: 0,
};

const NOMBRE_LIGNES_VISIBLES = 5;
const JOUR_EN_MS = 24 * 60 * 60 * 1000;

type Teinte = "bleu" | "vert" | "ambre";

const TEINTES: Record<Teinte, string> = {
  bleu: "bg-blue-50 text-blue-600",
  vert: "bg-emerald-50 text-emerald-600",
  ambre: "bg-amber-50 text-amber-600",
};

function euros(valeur: number): string {
  return (
    valeur.toLocaleString("fr-FR", {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }) + " €"
  );
}

function nomTechnicien(call: Call): string {
  return call.technician && call.technician !== "vide"
    ? call.technician
    : "";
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

function Ligne({
  href,
  repere,
  repereRouge,
  titre,
  detail,
}: {
  href: string;
  repere: string;
  repereRouge?: boolean;
  titre: string;
  detail: string;
}) {
  return (
    <Link
      href={href}
      className="flex items-center gap-3 rounded-xl px-3 py-2.5 transition hover:bg-slate-50"
    >
      <span
        className={`w-14 shrink-0 text-sm font-bold tabular-nums ${
          repereRouge ? "text-red-600" : "text-blue-600"
        }`}
      >
        {repere}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold text-slate-900">
          {titre}
        </span>
        <span className="block truncate text-xs text-slate-500">{detail}</span>
      </span>
      <ChevronRight size={16} className="shrink-0 text-slate-300" />
    </Link>
  );
}

export default function Dashboard({ calls, onNouvelAppel }: DashboardProps) {
  const [stats, setStats] = useState<DashboardStats>(STATS_INITIALES);
  const [onglet, setOnglet] = useState<"jour" | "retard">("jour");
  const [toutVoir, setToutVoir] = useState(false);

  useEffect(() => {
    async function chargerStats() {
      const statsCalculees = await getDashboardStats(calls);
      setStats(statsCalculees);
    }

    chargerStats();
  }, [calls]);

  const { interventionsDuJour, interventionsEnRetard, debutJournee } =
    useMemo(() => {
      const debut = new Date();
      debut.setHours(0, 0, 0, 0);

      const fin = new Date(debut);
      fin.setDate(fin.getDate() + 1);

      const avecDate = calls.filter((call) => Boolean(call.intervention_date));

      const duJour = avecDate
        .filter((call) => {
          const date = new Date(call.intervention_date as string);
          return date >= debut && date < fin;
        })
        .sort(
          (a, b) =>
            new Date(a.intervention_date as string).getTime() -
            new Date(b.intervention_date as string).getTime()
        );

      // En retard : prévue avant aujourd'hui et pas terminée.
      const enRetard = avecDate
        .filter((call) => {
          const date = new Date(call.intervention_date as string);
          return date < debut && !estTermine(call.status);
        })
        .sort(
          (a, b) =>
            new Date(a.intervention_date as string).getTime() -
            new Date(b.intervention_date as string).getTime()
        );

      return {
        interventionsDuJour: duJour,
        interventionsEnRetard: enRetard,
        debutJournee: debut,
      };
    }, [calls]);

  const liste =
    onglet === "jour" ? interventionsDuJour : interventionsEnRetard;
  const listeAffichee = toutVoir
    ? liste
    : liste.slice(0, NOMBRE_LIGNES_VISIBLES);

  const derniersAppels = calls.slice(0, 5);

  const ongletsDefinition = [
    { id: "jour", label: "Aujourd'hui", nombre: interventionsDuJour.length },
    { id: "retard", label: "En retard", nombre: interventionsEnRetard.length },
  ] as const;

  return (
    <div className="grid gap-6">
      {/* EN-TÊTE */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Tableau de bord
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {`${stats.appels} appels · ${stats.clients} clients — votre activité en temps réel.`}
          </p>
        </div>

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

      {/* 1. CE QUI DEMANDE UNE ACTION */}
      <ActionsDuJour calls={calls} />

      {/* 2. L'ARGENT */}
      <div className="grid gap-4 sm:grid-cols-3">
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
      </div>

      {/* 3. À TRAITER + CHIFFRE D'AFFAIRES */}
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <h3 className="flex items-center gap-2 text-base font-semibold text-slate-900">
              <CalendarDays size={18} className="text-slate-400" />
              Planning
            </h3>

            <div className="inline-flex rounded-xl bg-slate-100 p-1">
              {ongletsDefinition.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setOnglet(item.id);
                    setToutVoir(false);
                  }}
                  className={`inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-semibold transition ${
                    onglet === item.id
                      ? "bg-white text-slate-900 shadow-sm"
                      : "text-slate-500 hover:text-slate-700"
                  }`}
                >
                  {item.label}
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs ${
                      item.id === "retard" && item.nombre > 0
                        ? "bg-red-100 text-red-700"
                        : "bg-slate-200 text-slate-600"
                    }`}
                  >
                    {item.nombre}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {liste.length === 0 ? (
            <p className="rounded-xl bg-slate-50 px-4 py-6 text-center text-sm text-slate-500">
              {onglet === "jour"
                ? "Aucune intervention aujourd'hui."
                : "Aucune intervention en retard."}
            </p>
          ) : (
            <div className="grid gap-1">
              {listeAffichee.map((call) => {
                const date = new Date(call.intervention_date as string);
                const details = [nomTechnicien(call), call.problem || ""];

                if (onglet === "retard") {
                  const jours = Math.max(
                    1,
                    Math.ceil(
                      (debutJournee.getTime() - date.getTime()) / JOUR_EN_MS
                    )
                  );
                  details.unshift(`${jours} j de retard`);
                }

                return (
                  <Ligne
                    key={call.id}
                    href={`/interventions/${call.id}`}
                    repere={
                      onglet === "jour"
                        ? date.toLocaleTimeString("fr-FR", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })
                        : date.toLocaleDateString("fr-FR", {
                            day: "2-digit",
                            month: "2-digit",
                          })
                    }
                    repereRouge={onglet === "retard"}
                    titre={call.client_name || "Client non renseigné"}
                    detail={details.filter(Boolean).join(" · ")}
                  />
                );
              })}
            </div>
          )}

          {liste.length > NOMBRE_LIGNES_VISIBLES && (
            <button
              type="button"
              onClick={() => setToutVoir((valeur) => !valeur)}
              className="mt-3 w-full rounded-xl border border-slate-200 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
            >
              {toutVoir ? "Réduire la liste" : `Voir les ${liste.length}`}
            </button>
          )}
        </section>

        <div className="grid gap-5">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900">
                {"Chiffre d'affaires"}
              </h3>
              <Link
                href="/factures"
                className="inline-flex items-center gap-1 text-sm font-semibold text-blue-600 hover:text-blue-700"
              >
                Factures
                <ArrowRight size={14} />
              </Link>
            </div>
            <RevenueChart />
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="mb-2 text-base font-semibold text-slate-900">
              Activité récente
            </h3>

            {derniersAppels.length === 0 ? (
              <p className="text-sm text-slate-500">Aucune activité.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {derniersAppels.map((call) => (
                  <Link
                    key={call.id}
                    href={`/interventions/${call.id}`}
                    className="flex items-center justify-between gap-3 py-2.5 transition hover:opacity-80"
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold text-slate-900">
                        {call.client_name || "Client non renseigné"}
                      </span>
                      <span className="block truncate text-xs text-slate-500">
                        {call.problem || "—"}
                      </span>
                    </span>
                    <Pastille {...pastilleStatut(call.status)} />
                  </Link>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}