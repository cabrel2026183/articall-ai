"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../lib/supabase";
import type { Call } from "../lib/types";
import Pastille, {
  pastilleStatut,
  pastilleUrgence,
} from "./ui/Pastille";

type InterventionsTableProps = {
  calls: Call[];
  afficherDate: (date: string) => string;
  search?: string;
  filtreUrgence?: string;
  filtreTechnicien?: string;
};

const PAR_PAGE = 25;

type FactureResume = {
  total_amount: number | null;
  status: string | null;
};

export default function InterventionsTable({
  calls,
  afficherDate,
  search = "",
  filtreUrgence = "tous",
  filtreTechnicien = "tous",
}: InterventionsTableProps) {
  const router = useRouter();
  const [limite, setLimite] = useState(PAR_PAGE);

  const [facturesParIntervention, setFacturesParIntervention] = useState<
    Map<string, FactureResume>
  >(new Map());

  useEffect(() => {
    chargerFacturesLiees();
  }, [calls]);

  async function chargerFacturesLiees() {
    const callIds = calls.map((call) => call.id);

    if (callIds.length === 0) {
      setFacturesParIntervention(new Map());
      return;
    }

    // Étape 1 : retrouver le devis le plus récent de chaque intervention
    const { data: quotesData, error: quotesError } = await supabase
      .from("quotes")
      .select("id, call_id")
      .in("call_id", callIds)
      .order("created_at", { ascending: false });

    if (quotesError) {
      console.error(
        "Erreur chargement devis liés :",
        quotesError
      );
      setFacturesParIntervention(new Map());
      return;
    }

    const quoteIdByCallId = new Map<string, string>();

    (
      quotesData as { id: string; call_id: string | null }[] || []
    ).forEach((quote) => {
      if (quote.call_id && !quoteIdByCallId.has(quote.call_id)) {
        quoteIdByCallId.set(quote.call_id, quote.id);
      }
    });

    const quoteIds = Array.from(quoteIdByCallId.values());

    if (quoteIds.length === 0) {
      setFacturesParIntervention(new Map());
      return;
    }

    // Étape 2 : retrouver la facture la plus récente de chaque devis
    const { data: invoicesData, error: invoicesError } = await supabase
      .from("invoices")
      .select("quote_id, total_amount, status")
      .in("quote_id", quoteIds)
      .order("created_at", { ascending: false });

    if (invoicesError) {
      console.error(
        "Erreur chargement factures liées :",
        invoicesError
      );
      setFacturesParIntervention(new Map());
      return;
    }

    const invoiceByQuoteId = new Map<string, FactureResume>();

    (
      invoicesData as {
        quote_id: string | null;
        total_amount: number | null;
        status: string | null;
      }[] || []
    ).forEach((invoice) => {
      if (invoice.quote_id && !invoiceByQuoteId.has(invoice.quote_id)) {
        invoiceByQuoteId.set(invoice.quote_id, {
          total_amount: invoice.total_amount,
          status: invoice.status,
        });
      }
    });

    const resultat = new Map<string, FactureResume>();

    quoteIdByCallId.forEach((quoteId, callId) => {
      const facture = invoiceByQuoteId.get(quoteId);

      if (facture) {
        resultat.set(callId, facture);
      }
    });

    setFacturesParIntervention(resultat);
  }

  function ouvrirIntervention(id: string) {
    router.push(`/interventions/${id}`);
  }

  const appelsFiltres = useMemo(() => {
    const texte = search.trim().toLowerCase();
    const chiffres = texte.replace(/\D/g, "");

    return calls.filter((call) => {
      if (
        filtreUrgence !== "tous" &&
        (call.urgency || "normal") !== filtreUrgence
      ) {
        return false;
      }

      if (filtreTechnicien !== "tous" && call.technician !== filtreTechnicien) {
        return false;
      }

      if (texte) {
        const nom = (call.client_name || "").toLowerCase();
        const telephone = (call.client_phone || "").replace(/\s/g, "");
        const parNom = nom.includes(texte);
        const parTelephone =
          chiffres.length > 0 && telephone.includes(chiffres);

        if (!parNom && !parTelephone) return false;
      }

      return true;
    });
  }, [calls, search, filtreUrgence, filtreTechnicien]);

  const appelsAffiches = appelsFiltres.slice(0, limite);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
              <th className={th}>Client</th>
              <th className={th}>Téléphone</th>
              <th className={th}>Technicien</th>
              <th className={th}>Date</th>
              <th className={`${th} text-right`}>Montant</th>
              <th className={th}>Paiement</th>
              <th className={th}>Statut</th>
              <th className={th}>Urgence</th>
            </tr>
          </thead>

          <tbody>
            {appelsAffiches.length === 0 ? (
              <tr>
                <td
                  colSpan={8}
                  className="px-4 py-10 text-center text-slate-500"
                >
                  Aucune intervention trouvée.
                </td>
              </tr>
            ) : (
              appelsAffiches.map((call) => {
                const facture = facturesParIntervention.get(call.id);

                return (
                  <tr
                    key={call.id}
                    tabIndex={0}
                    onClick={() => ouvrirIntervention(call.id)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        ouvrirIntervention(call.id);
                      }
                    }}
                    className="cursor-pointer border-b border-slate-100 transition last:border-b-0 hover:bg-slate-50 focus:bg-slate-50 focus:outline-none"
                  >
                    <td className={`${td} font-semibold text-slate-900`}>
                      {call.client_name || "Client non renseigné"}
                    </td>

                    <td className={`${td} text-slate-600`}>
                      {call.client_phone || "—"}
                    </td>

                    <td className={`${td} text-slate-600`}>
                      {call.technician && call.technician !== "vide"
                        ? call.technician
                        : "—"}
                    </td>

                    <td className={`${td} text-slate-600`}>
                      {call.created_at ? afficherDate(call.created_at) : "—"}
                    </td>

                    <td
                      className={`${td} text-right font-semibold tabular-nums text-slate-900`}
                    >
                      {facture
                        ? Number(facture.total_amount || 0).toLocaleString(
                            "fr-FR",
                            {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            }
                          ) + " €"
                        : "—"}
                    </td>

                    <td className={td}>
                      {!facture ? (
                        <span className="text-slate-400">—</span>
                      ) : facture.status === "paye" ? (
                        <Pastille
                          label="Payé"
                          classes="bg-emerald-100 text-emerald-800"
                        />
                      ) : (
                        <Pastille
                          label="Non payé"
                          classes="bg-red-100 text-red-700"
                        />
                      )}
                    </td>

                    <td className={td}>
                      <Pastille {...pastilleStatut(call.status)} />
                    </td>

                    <td className={td}>
                      <Pastille {...pastilleUrgence(call.urgency)} />
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-4 py-3 text-sm text-slate-500">
        <span>
          {`${appelsAffiches.length} sur ${appelsFiltres.length} intervention${
            appelsFiltres.length > 1 ? "s" : ""
          }`}
        </span>

        {appelsFiltres.length > limite && (
          <button
            type="button"
            onClick={() => setLimite((valeur) => valeur + PAR_PAGE)}
            className="rounded-lg border border-slate-200 px-3 py-1.5 font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            Voir plus
          </button>
        )}
      </div>
    </div>
  );
}

const th = "whitespace-nowrap px-4 py-3";
const td = "whitespace-nowrap px-4 py-3";