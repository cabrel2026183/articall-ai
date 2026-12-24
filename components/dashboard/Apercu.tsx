"use client";

import { useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import {
  CalendarDays,
  ChevronRight,
  Phone,
  TriangleAlert,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { estTermine } from "../ui/Pastille";
import type { Call } from "../../lib/types";

const NOMBRE_LIGNES_VISIBLES = 5;
const JOUR_EN_MS = 24 * 60 * 60 * 1000;

function nomTechnicien(call: Call): string {
  return call.technician && call.technician !== "vide"
    ? call.technician
    : "";
}

function depuis(date: string | null | undefined): string {
  if (!date) return "";

  const jours = Math.floor((Date.now() - new Date(date).getTime()) / JOUR_EN_MS);

  if (jours <= 0) return "aujourd'hui";
  if (jours === 1) return "hier";
  return `il y a ${jours} j`;
}

function parAncienneteCroissante(a: Call, b: Call): number {
  return (
    new Date(a.created_at || 0).getTime() -
    new Date(b.created_at || 0).getTime()
  );
}

function Carte({
  titre,
  Icone,
  compteur,
  alerte,
  actions,
  children,
}: {
  titre: string;
  Icone: LucideIcon;
  compteur?: number;
  alerte?: boolean;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section
      className={`rounded-2xl border p-5 shadow-sm ${
        alerte
          ? "border-red-200 bg-red-50"
          : "border-slate-200 bg-white"
      }`}
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h3
          className={`flex items-center gap-2 text-base font-semibold ${
            alerte ? "text-red-800" : "text-slate-900"
          }`}
        >
          <Icone
            size={18}
            className={alerte ? "text-red-600" : "text-slate-400"}
          />
          {titre}
          {compteur !== undefined && (
            <span
              className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                alerte && compteur > 0
                  ? "bg-red-600 text-white"
                  : "bg-slate-100 text-slate-600"
              }`}
            >
              {compteur}
            </span>
          )}
        </h3>
        {actions}
      </div>
      {children}
    </section>
  );
}

function Vide({ texte, rouge }: { texte: string; rouge?: boolean }) {
  return (
    <p
      className={`rounded-xl px-4 py-6 text-center text-sm ${
        rouge ? "bg-white/70 text-red-700" : "bg-slate-50 text-slate-500"
      }`}
    >
      {texte}
    </p>
  );
}

function VoirPlus({
  total,
  ouvert,
  onClick,
  rouge,
}: {
  total: number;
  ouvert: boolean;
  onClick: () => void;
  rouge?: boolean;
}) {
  if (total <= NOMBRE_LIGNES_VISIBLES) return null;

  return (
    <button
      type="button"
      onClick={onClick}
      className={`mt-3 w-full rounded-xl border py-2 text-sm font-semibold transition ${
        rouge
          ? "border-red-200 bg-white/70 text-red-700 hover:bg-white"
          : "border-slate-200 text-slate-600 hover:bg-slate-50"
      }`}
    >
      {ouvert ? "Réduire la liste" : `Voir les ${total}`}
    </button>
  );
}

function Ligne({
  href,
  repere,
  repereRouge,
  titre,
  detail,
  droite,
  rouge,
}: {
  href: string;
  repere?: string;
  repereRouge?: boolean;
  titre: string;
  detail: string;
  droite?: string;
  rouge?: boolean;
}) {
  return (
    <Link
      href={href}
      className={`flex items-center gap-3 rounded-xl px-3 py-2.5 transition ${
        rouge ? "hover:bg-white/80" : "hover:bg-slate-50"
      }`}
    >
      {repere && (
        <span
          className={`w-14 shrink-0 text-sm font-bold tabular-nums ${
            repereRouge ? "text-red-600" : "text-blue-600"
          }`}
        >
          {repere}
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold text-slate-900">
          {titre}
        </span>
        <span
          className={`block truncate text-xs ${
            rouge ? "text-red-700/80" : "text-slate-500"
          }`}
        >
          {detail}
        </span>
      </span>
      {droite && (
        <span
          className={`shrink-0 text-xs ${
            rouge ? "font-semibold text-red-600" : "text-slate-400"
          }`}
        >
          {droite}
        </span>
      )}
      <ChevronRight size={16} className="shrink-0 text-slate-300" />
    </Link>
  );
}

export default function Apercu({ calls }: { calls: Call[] }) {
  const [onglet, setOnglet] = useState<"jour" | "retard">("jour");
  const [planningTout, setPlanningTout] = useState(false);
  const [urgencesTout, setUrgencesTout] = useState(false);
  const [rappelsTout, setRappelsTout] = useState(false);

  const donnees = useMemo(() => {
    const debut = new Date();
    debut.setHours(0, 0, 0, 0);

    const fin = new Date(debut);
    fin.setDate(fin.getDate() + 1);

    const avecDate = calls
      .filter((call) => Boolean(call.intervention_date))
      .sort(
        (a, b) =>
          new Date(a.intervention_date as string).getTime() -
          new Date(b.intervention_date as string).getTime()
      );

    return {
      debut,
      duJour: avecDate.filter((call) => {
        const date = new Date(call.intervention_date as string);
        return date >= debut && date < fin;
      }),
      enRetard: avecDate.filter((call) => {
        const date = new Date(call.intervention_date as string);
        return date < debut && !estTermine(call.status);
      }),
      urgences: calls
        .filter((call) => call.urgency === "urgent" && !estTermine(call.status))
        .sort(parAncienneteCroissante),
      aRappeler: calls
        .filter((call) => call.status === "nouveau")
        .sort(parAncienneteCroissante),
    };
  }, [calls]);

  const { debut, duJour, enRetard, urgences, aRappeler } = donnees;

  const planning = onglet === "jour" ? duJour : enRetard;
  const planningAffiche = planningTout
    ? planning
    : planning.slice(0, NOMBRE_LIGNES_VISIBLES);

  const onglets = [
    { id: "jour", label: "Aujourd'hui", nombre: duJour.length },
    { id: "retard", label: "En retard", nombre: enRetard.length },
  ] as const;

  return (
    <div className="grid items-start gap-5 lg:grid-cols-2">
      <div className="grid gap-5">
        {/* URGENCES */}
        <Carte
          titre="Urgences à traiter"
          Icone={TriangleAlert}
          compteur={urgences.length}
          alerte
        >
          {urgences.length === 0 ? (
            <Vide texte="Rien d'urgent pour le moment." rouge />
          ) : (
            <div className="grid gap-1">
              {(urgencesTout
                ? urgences
                : urgences.slice(0, NOMBRE_LIGNES_VISIBLES)
              ).map((call) => (
                <Ligne
                  key={call.id}
                  href={`/interventions/${call.id}`}
                  titre={call.client_name || "Client non renseigné"}
                  detail={
                    [nomTechnicien(call), call.problem || ""]
                      .filter(Boolean)
                      .join(" · ") || "—"
                  }
                  droite={depuis(call.created_at)}
                  rouge
                />
              ))}
            </div>
          )}
          <VoirPlus
            total={urgences.length}
            ouvert={urgencesTout}
            onClick={() => setUrgencesTout((valeur) => !valeur)}
            rouge
          />
        </Carte>

        {/* CLIENTS À RAPPELER */}
        <Carte
          titre="Clients à rappeler"
          Icone={Phone}
          compteur={aRappeler.length}
        >
          {aRappeler.length === 0 ? (
            <Vide texte="Aucun client en attente de rappel." />
          ) : (
            <div className="grid gap-1">
              {(rappelsTout
                ? aRappeler
                : aRappeler.slice(0, NOMBRE_LIGNES_VISIBLES)
              ).map((call) => (
                <div
                  key={call.id}
                  className="flex items-center gap-3 rounded-xl px-3 py-2.5 transition hover:bg-slate-50"
                >
                  <Link
                    href={`/interventions/${call.id}`}
                    className="min-w-0 flex-1"
                  >
                    <span className="block truncate text-sm font-semibold text-slate-900">
                      {call.client_name || "Client non renseigné"}
                    </span>
                    <span className="block truncate text-xs text-slate-500">
                      {[call.client_phone, depuis(call.created_at)]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                  </Link>

                  {call.client_phone && (
                    <a
                      href={`tel:${call.client_phone.replace(/\s/g, "")}`}
                      aria-label={`Appeler ${call.client_name || "le client"}`}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700 transition hover:bg-blue-100"
                    >
                      <Phone size={14} />
                      Appeler
                    </a>
                  )}
                </div>
              ))}
            </div>
          )}
          <VoirPlus
            total={aRappeler.length}
            ouvert={rappelsTout}
            onClick={() => setRappelsTout((valeur) => !valeur)}
          />
        </Carte>
      </div>

      {/* PLANNING */}
      <Carte
        titre="Planning"
        Icone={CalendarDays}
        actions={
          <div className="inline-flex rounded-xl bg-slate-100 p-1">
            {onglets.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setOnglet(item.id);
                  setPlanningTout(false);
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
        }
      >
        {planning.length === 0 ? (
          <Vide
            texte={
              onglet === "jour"
                ? "Aucune intervention aujourd'hui."
                : "Aucune intervention en retard."
            }
          />
        ) : (
          <div className="grid gap-1">
            {planningAffiche.map((call) => {
              const date = new Date(call.intervention_date as string);
              const details = [nomTechnicien(call), call.problem || ""];

              if (onglet === "retard") {
                const jours = Math.max(
                  1,
                  Math.ceil((debut.getTime() - date.getTime()) / JOUR_EN_MS)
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
        <VoirPlus
          total={planning.length}
          ouvert={planningTout}
          onClick={() => setPlanningTout((valeur) => !valeur)}
        />
      </Carte>
    </div>
  );
}