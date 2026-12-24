"use client";

import Card from "../ui/Card";
import type { Call } from "../../lib/types";

type InterventionProgressCardProps = {
  call: Call;
};

type Etape = {
  id: string;
  label: string;
  icon: string;
  fait: boolean;
  actuelle: boolean;
  // Étapes « donnée » (photos, signature) : carte à atteindre au clic.
  ancre?: string;
  vignette?: string | null;
  texteFait?: string;
};

// Position du statut dans le parcours (les anciens libellés sont acceptés).
function indexStatut(status: string | null): number {
  switch (status?.toLowerCase().trim()) {
    case "planifie":
    case "scheduled":
    case "assigned":
      return 1;
    case "en_route":
      return 2;
    case "arrived":
      return 3;
    case "in_progress":
      return 4;
    case "termine":
    case "terminé":
    case "completed":
      return 5;
    default:
      return 0;
  }
}

function aller(ancre: string) {
  const element = document.getElementById(ancre);

  if (!element) return;

  element.scrollIntoView({ behavior: "smooth", block: "center" });

  element.animate(
    [
      { boxShadow: "0 0 0 4px rgba(37, 99, 235, 0.55)" },
      { boxShadow: "0 0 0 0 rgba(37, 99, 235, 0)" },
    ],
    { duration: 1400 }
  );
}

export default function InterventionProgressCard({
  call,
}: InterventionProgressCardProps) {
  const index = indexStatut(call.status);

  // Une étape « statut » est terminée quand on est passé à la suivante,
  // et elle est « actuelle » tant que le statut est le sien.
  function etapeStatut(
    id: string,
    label: string,
    icon: string,
    position: number,
    faitEnPlus = false
  ): Etape {
    const fait = index > position || faitEnPlus;

    return {
      id,
      label,
      icon,
      fait,
      actuelle: !fait && index === position,
    };
  }

  const etapes: Etape[] = [
    {
      id: "recu",
      label: "Appel reçu",
      icon: "📞",
      fait: true,
      actuelle: false,
    },
    etapeStatut(
      "planifie",
      "Planifié",
      "📅",
      1,
      index >= 1 || Boolean(call.intervention_date)
    ),
    etapeStatut("en_route", "En route", "🚗", 2),
    etapeStatut("arrive", "Arrivé", "📍", 3),
    {
      id: "photo_avant",
      label: "Photo avant",
      icon: "📷",
      fait: Boolean(call.photo_before_url),
      actuelle: false,
      ancre: "carte-photos",
      vignette: call.photo_before_url,
      texteFait: "Photo enregistrée",
    },
    etapeStatut("intervention", "Intervention", "🔧", 4),
    {
      id: "photo_apres",
      label: "Photo après",
      icon: "📸",
      fait: Boolean(call.photo_after_url),
      actuelle: false,
      ancre: "carte-photos",
      vignette: call.photo_after_url,
      texteFait: "Photo enregistrée",
    },
    {
      id: "signature",
      label: "Signature du client",
      icon: "✍️",
      fait: Boolean(call.signature_url),
      actuelle: false,
      ancre: "carte-signature",
      texteFait: call.signature_date
        ? `Signé le ${new Date(call.signature_date).toLocaleDateString(
            "fr-FR"
          )}`
        : "Signée",
    },
    etapeStatut("termine", "Terminée", "✅", 5, index >= 5),
  ];

  return (
    <Card>
      <h3 style={{ marginTop: 0 }}>Progression de l’intervention</h3>

      <div style={{ display: "grid", gap: "12px" }}>
        {etapes.map((etape) => {
          const estDonnee = Boolean(etape.ancre);

          // Les étapes à venir sont atténuées, sauf photos et signature une
          // fois le technicien arrivé : elles se font à ce moment-là.
          const attenuee =
            !etape.fait &&
            !etape.actuelle &&
            !(estDonnee && index >= 3);

          return (
            <div
              key={etape.id}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "12px",
                opacity: attenuee ? 0.5 : 1,
              }}
            >
              <div
                style={{
                  width: "36px",
                  height: "36px",
                  minWidth: "36px",
                  borderRadius: "50%",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  background: etape.fait
                    ? "#dcfce7"
                    : etape.actuelle
                      ? "#dbeafe"
                      : "#f1f5f9",
                  border: etape.actuelle
                    ? "2px solid #2563eb"
                    : "1px solid #cbd5e1",
                }}
              >
                {etape.fait ? "✓" : etape.icon}
              </div>

              <div style={{ flex: 1, minWidth: 0 }}>
                <strong>{etape.label}</strong>

                <div
                  style={{
                    fontSize: "13px",
                    color: "#64748b",
                    marginTop: "2px",
                  }}
                >
                  {etape.fait
                    ? etape.texteFait || "Étape terminée"
                    : etape.actuelle
                      ? "Étape actuelle"
                      : estDonnee
                        ? "Recommandée"
                        : "À venir"}
                </div>
              </div>

              {etape.vignette && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={etape.vignette}
                  alt={etape.label}
                  style={{
                    width: "40px",
                    height: "40px",
                    borderRadius: "8px",
                    objectFit: "cover",
                    border: "1px solid #e2e8f0",
                  }}
                />
              )}

              {etape.ancre && (
                <button
                  type="button"
                  className="intervention-no-print"
                  onClick={() => aller(etape.ancre as string)}
                  style={{
                    padding: "7px 11px",
                    borderRadius: "9px",
                    border: etape.fait
                      ? "1px solid #cbd5e1"
                      : "none",
                    background: etape.fait ? "white" : "#2563eb",
                    color: etape.fait ? "#334155" : "white",
                    fontSize: "13px",
                    fontWeight: 700,
                    cursor: "pointer",
                    whiteSpace: "nowrap",
                  }}
                >
                  {etape.fait ? "Voir" : "Ajouter"}
                </button>
              )}
            </div>
          );
        })}
      </div>
    </Card>
  );
}