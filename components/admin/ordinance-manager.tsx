"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Plus, Ban, Search, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/card";
import { Stat, StatRow } from "@/components/admin/stat";
import { Pagination } from "@/components/ui/pagination";
import { BrandGraphicIcon } from "@/components/brand/artwork";
import { Dialog } from "@/components/ui/dialog";
import { Input, Label, Select, Textarea, FieldHint } from "@/components/ui/field";
import { RowActionButton } from "@/components/admin/row-action-button";
import { OrdinanceStatusBadge } from "@/components/ordinance/ordinance-card";
import { useToast } from "@/components/ui/toast";
import { ordinanceCaps, ordinanceLegalBasis, offenseLabels } from "@/lib/ordinances";
import type { Barangay, Category, Ordinance, OrdinancePenalty, OrdinanceStatus } from "@/lib/types";
import { LocalizedText } from "@/components/i18n/language-provider";
import { manilaToday } from "@/lib/manila-date";


const categories: Category[] = [
  "Road and Drainage",
  "Waste Management",
  "Street Lighting",
  "Water Supply",
  "Public Safety",
  "Noise and Nuisance",
  "Sanitation",
  "Public Infrastructure",
  "Animal Control",
  "Other",
];

const statuses: OrdinanceStatus[] = ["Draft", "Approved", "In force", "Repealed"];

/**
 * The form's own shape. Penalty inputs stay as the strings the person typed —
 * "1,500" and "1500" are the same fine — and are converted to centavos once, on
 * submit, so a half-typed number never becomes NaN in state.
 */
interface DraftPenalty {
  offense: 1 | 2 | 3;
  fine: string;
  days: string;
  hours: string;
  additional: string;
}

interface Draft {
  id?: string;
  number: string;
  title: string;
  category: Category;
  enactingBody: "Sangguniang Bayan" | "Sangguniang Barangay";
  barangayId: string;
  dateEnacted: string;
  effectivityDate: string;
  status: OrdinanceStatus;
  summary: string;
  enforcement: string;
  penalties: DraftPenalty[];
}

const blankPenalties = (): DraftPenalty[] =>
  [1, 2, 3].map((n) => ({
    offense: n as 1 | 2 | 3,
    fine: "",
    days: "",
    hours: "",
    additional: "",
  }));

const blankDraft = (): Draft => ({
  number: "",
  title: "",
  category: "Waste Management",
  enactingBody: "Sangguniang Barangay",
  barangayId: "",
  dateEnacted: manilaToday(),
  effectivityDate: "",
  status: "Draft",
  summary: "",
  enforcement: "",
  penalties: blankPenalties(),
});

const toDraft = (o: Ordinance): Draft => {
  const byOffense = new Map(o.penalties.map((p) => [p.offense, p]));
  return {
    id: o.id,
    number: o.number,
    title: o.title,
    category: o.category,
    enactingBody: o.enactingBody,
    barangayId: o.barangayId ?? "",
    dateEnacted: o.dateEnacted,
    effectivityDate: o.effectivityDate,
    status: o.status,
    summary: o.summary,
    enforcement: o.enforcement,
    penalties: blankPenalties().map((p) => {
      const existing = byOffense.get(p.offense);
      return existing
        ? {
            offense: p.offense,
            fine: existing.fineCentavos === null ? "" : String(existing.fineCentavos / 100),
            days: existing.imprisonmentDays === null ? "" : String(existing.imprisonmentDays),
            hours:
              existing.communityServiceHours === null
                ? ""
                : String(existing.communityServiceHours),
            additional: existing.additional ?? "",
          }
        : p;
    }),
  };
};

/**
 * Back to centavos. Accepts "1,500", "1500", "1500.50"; returns null for a
 * blank field, which the API reads as "not imposed".
 */
function toCentavos(value: string): number | null {
  const cleaned = value.replace(/[₱,\s]/g, "");
  if (!cleaned) return null;
  const amount = Number(cleaned);
  if (!Number.isFinite(amount) || amount < 0) return null;
  return Math.round(amount * 100);
}

export function OrdinanceManager({
  initial,
  barangays,
}: {
  initial: Ordinance[];
  barangays: Barangay[];
}) {
  const router = useRouter();
  const [rows, setRows] = useState(initial);
  const [query, setQuery] = useState("");
  const [scope, setScope] = useState("all");
  const [editing, setEditing] = useState<Draft | null>(null);
  const [page, setPage] = useState(1);
  const ORD_PAGE_SIZE = 12;
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const toast = useToast();

  const activeBarangays = useMemo(
    () => [...barangays].sort((a, b) => a.name.localeCompare(b.name)),
    [barangays]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows
      .filter((o) => {
        const matchesQuery =
          !q ||
          o.number.toLowerCase().includes(q) ||
          o.title.toLowerCase().includes(q) ||
          o.category.toLowerCase().includes(q);
        const matchesScope =
          scope === "all" ||
          (scope === "municipal" && o.enactingBody === "Sangguniang Bayan") ||
          (scope === "barangay" && o.enactingBody === "Sangguniang Barangay") ||
          o.barangayId === scope;
        return matchesQuery && matchesScope;
      })
      .sort((a, b) => {
        // Repealed records sink, then the most recently touched rise: the
        // ordinance someone is looking for is almost never the repealed one.
        const aDead = a.status === "Repealed" ? 1 : 0;
        const bDead = b.status === "Repealed" ? 1 : 0;
        if (aDead !== bDead) return aDead - bDead;
        return b.updatedAt.localeCompare(a.updatedAt);
      });
  }, [rows, query, scope]);

  /** The live cap shown under the penalty fields; follows the enacting body. */
  const currentCap =
    editing?.enactingBody === "Sangguniang Bayan"
      ? ordinanceCaps.municipal
      : ordinanceCaps.barangay;

  function setPenalty(offense: 1 | 2 | 3, patch: Partial<DraftPenalty>) {
    setEditing((draft) =>
      draft
        ? {
            ...draft,
            penalties: draft.penalties.map((p) =>
              p.offense === offense ? { ...p, ...patch } : p
            ),
          }
        : draft
    );
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (!editing) return;
    setError("");

    if (
      editing.enactingBody === "Sangguniang Barangay" &&
      !editing.barangayId
    ) {
      setError("Choose the barangay that enacted this ordinance.");
      return;
    }

    const penalties: OrdinancePenalty[] = editing.penalties
      .map((p) => ({
        offense: p.offense,
        fineCentavos: toCentavos(p.fine),
        imprisonmentDays: p.days.trim() ? Math.round(Number(p.days)) : null,
        communityServiceHours: p.hours.trim() ? Math.round(Number(p.hours)) : null,
        additional: p.additional.trim() || undefined,
      }))
      .filter(
        (p) =>
          p.fineCentavos !== null ||
          p.imprisonmentDays !== null ||
          p.communityServiceHours !== null ||
          Boolean(p.additional)
      );

    setSaving(true);
    try {
      const payload = {
        number: editing.number,
        title: editing.title,
        category: editing.category,
        enactingBody: editing.enactingBody,
        barangayId:
          editing.enactingBody === "Sangguniang Barangay" ? editing.barangayId : null,
        dateEnacted: editing.dateEnacted,
        effectivityDate: editing.effectivityDate,
        status: editing.status,
        summary: editing.summary,
        enforcement: editing.enforcement,
        penalties,
      };
      const res = await fetch(
        editing.id ? `/api/ordinances?id=${encodeURIComponent(editing.id)}` : "/api/ordinances",
        {
          method: editing.id ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      const json = (await res.json()) as { ok?: boolean; error?: string; id?: string };
      if (!res.ok || !json.ok) {
        setError(json.error ?? "Could not save the ordinance.");
        return;
      }
      toast.success(
        editing.id ? "Ordinance updated" : "Ordinance added",
        {
          description: editing.id
            ? `${payload.number} was saved and the public directory is current.`
            : `${payload.number} is now in the directory.`,
        }
      );
      setEditing(null);
      router.refresh();
    } catch {
      toast.error("Could not reach the server", {
        description: "The ordinance was not saved. Check the connection and try again.",
      });
    } finally {
      setSaving(false);
    }
  }

  /**
   * Repeal is a status change, not a delete. The record stays so a violation
   * from before the repeal can still be checked against the penalty that
   * applied then.
   */
  async function repeal(o: Ordinance) {
    const confirmed = window.confirm(
      `Mark ${o.number} as repealed?\n\nIt stays in the directory, marked Repealed, so earlier violations can still be checked against it. It cannot be cited from today.`
    );
    if (!confirmed) return;
    const penalties = o.penalties.map((p) => ({
      offense: p.offense,
      fineCentavos: p.fineCentavos,
      imprisonmentDays: p.imprisonmentDays,
      communityServiceHours: p.communityServiceHours,
      additional: p.additional,
    }));
    const restore = o.status;
    setRows((prev) =>
      prev.map((r) => (r.id === o.id ? { ...r, status: "Repealed" } : r))
    );
    try {
      const res = await fetch(`/api/ordinances?id=${encodeURIComponent(o.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          number: o.number,
          title: o.title,
          category: o.category,
          enactingBody: o.enactingBody,
          barangayId: o.barangayId,
          dateEnacted: o.dateEnacted,
          effectivityDate: o.effectivityDate,
          status: "Repealed",
          summary: o.summary,
          enforcement: o.enforcement,
          legalBasis: o.legalBasis,
          penalties,
        }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        setRows((prev) =>
          prev.map((r) => (r.id === o.id ? { ...r, status: restore } : r))
        );
        toast.error("Could not repeal the ordinance", {
          description: json.error ?? "The record was left as it was.",
        });
        return;
      }
      toast.success("Ordinance repealed", {
        description: `${o.number} stays in the directory, marked Repealed, so earlier violations can still be checked against it.`,
      });
      router.refresh();
    } catch {
      setRows((prev) =>
        prev.map((r) => (r.id === o.id ? { ...r, status: restore } : r))
      );
      toast.error("Could not reach the server", {
        description: "The repeal was undone and nothing changed.",
      });
    }
  }

  async function restore(o: Ordinance) {
    setRows((prev) =>
      prev.map((r) => (r.id === o.id ? { ...r, status: "In force" } : r))
    );
    const penalties = o.penalties.map((p) => ({
      offense: p.offense,
      fineCentavos: p.fineCentavos,
      imprisonmentDays: p.imprisonmentDays,
      communityServiceHours: p.communityServiceHours,
      additional: p.additional,
    }));
    try {
      const res = await fetch(`/api/ordinances?id=${encodeURIComponent(o.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          number: o.number,
          title: o.title,
          category: o.category,
          enactingBody: o.enactingBody,
          barangayId: o.barangayId,
          dateEnacted: o.dateEnacted,
          effectivityDate: o.effectivityDate,
          status: "In force",
          summary: o.summary,
          enforcement: o.enforcement,
          legalBasis: o.legalBasis,
          penalties,
        }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        setRows((prev) =>
          prev.map((r) => (r.id === o.id ? { ...r, status: "Repealed" } : r))
        );
        toast.error("Could not restore the ordinance", {
          description: json.error ?? "The record was left as it was.",
        });
        return;
      }
      toast.success("Ordinance restored", {
        description: `${o.number} is in force again and can be cited from today.`,
      });
      router.refresh();
    } catch {
      setRows((prev) =>
        prev.map((r) => (r.id === o.id ? { ...r, status: "Repealed" } : r))
      );
      toast.error("Could not reach the server", {
        description: "The restore was undone and nothing changed.",
      });
    }
  }

  // The directory can hold years of enactments; page it rather than render
  // every row at once. A filter change re-aims the list.
  const ordPages = Math.max(1, Math.ceil(filtered.length / ORD_PAGE_SIZE));
  const safeOrdPage = Math.min(page, ordPages);
  const ordRows = filtered.slice((safeOrdPage - 1) * ORD_PAGE_SIZE, safeOrdPage * ORD_PAGE_SIZE);

  const counts = useMemo(
    () => ({
      total: rows.length,
      inForce: rows.filter((r) => r.status === "In force").length,
      barangay: rows.filter((r) => r.enactingBody === "Sangguniang Barangay").length,
      repealed: rows.filter((r) => r.status === "Repealed").length,
    }),
    [rows]
  );

  return (
    <div className="space-y-5">
      <PageHeader
        icon={<BrandGraphicIcon name="ordinances" size={28} />}
        title="Ordinances"
        description={
          <>
            <LocalizedText>The municipal and barangay ordinances residents are held to, with
            the penalty each one imposes. Published at</LocalizedText>{" "}
            <a href="/ordinances" className="font-medium text-brand-blue hover:underline">
              <LocalizedText>/ordinances</LocalizedText>
            </a>
            <LocalizedText>.</LocalizedText>
          </>
        }
      >
        <Button
          onClick={() => {
            setError("");
            setEditing(blankDraft());
          }}
        >
          <Plus size={15} aria-hidden="true" />
          <LocalizedText>Add ordinance</LocalizedText>
        </Button>
      </PageHeader>

      {/* The directory's figures as one divided strip, matching every other
          register in the system. */}
      <StatRow columns={5}>
        <Stat label="On file" value={counts.total} accent="blue" />
        <Stat label="In force" value={counts.inForce} accent="green" />
        <Stat label="Barangay ordinances" value={counts.barangay} accent="navy" />
        <Stat label="Repealed" value={counts.repealed} accent="red" />
      </StatRow>

      <div className="flex flex-col gap-2 rounded-lg border border-border bg-surface p-3 shadow-xs sm:flex-row sm:items-center">
        <div className="relative">
          <Search
            size={14}
            className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-text-faint"
            aria-hidden="true"
          />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search number, title, or subject"
            aria-label="Search ordinances"
            className="w-full pl-8 sm:w-[300px]"
          />
        </div>
        <Select
          aria-label="Filter by barangay"
          value={scope}
          onChange={(e) => setScope(e.target.value)}
          className="w-full sm:w-[220px]"
        >
          <option value="all" data-localize-option="true">All ordinances</option>
          <option value="municipal" data-localize-option="true">Municipal only</option>
          <option value="barangay" data-localize-option="true">Barangay ordinances only</option>
          {activeBarangays.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </Select>
        <p className="text-[12.5px] text-text-muted sm:ml-auto" aria-live="polite">
          {filtered.length} <LocalizedText>of </LocalizedText>{rows.length}
        </p>
      </div>

      {/* Narrow screens: one ordinance per card. The table is six columns
          wide with long text; at 360px a sideways crawl is the only way
          through it. */}
      <ul className="space-y-2 lg:hidden">
        {ordRows.length === 0 ? (
          <li className="rounded-lg border border-border bg-surface px-4 py-8 text-center text-[13.5px] text-text-muted">
            <LocalizedText>No ordinance matches this search.
          </LocalizedText></li>
        ) : (
          ordRows.map((o) => {
            const first = o.penalties.find((pen) => pen.offense === 1);
            return (
              <li key={o.id} className="rounded-lg border border-border bg-surface p-3.5 shadow-xs">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <span className="tnum text-[12.5px] font-medium text-brand-blue">{o.number}</span>
                    <p className="mt-0.5 text-[13.5px] font-semibold leading-snug text-text-primary">{o.title}</p>
                  </div>
                  <OrdinanceStatusBadge status={o.status} />
                </div>
                <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-[13px]">
                  <div>
                    <dt className="text-text-muted"><LocalizedText>Applies to</LocalizedText></dt>
                    <dd className="text-text-primary">
                      {o.enactingBody === "Sangguniang Bayan" ? (
                        <LocalizedText>All barangays</LocalizedText>
                      ) : (
                        barangays.find((b) => b.id === o.barangayId)?.name ?? <LocalizedText>Not set</LocalizedText>
                      )}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-text-muted"><LocalizedText>Subject</LocalizedText></dt>
                    <dd className="text-text-primary">{o.category}</dd>
                  </div>
                  <div>
                    <dt className="text-text-muted"><LocalizedText>First offense</LocalizedText></dt>
                    <dd className="text-text-primary">
                      {first ? (
                        first.fineCentavos !== null
                          ? `₱${(first.fineCentavos / 100).toLocaleString("en-PH")}`
                          : <LocalizedText>No fine</LocalizedText>
                      ) : (
                        <LocalizedText>No penalty set</LocalizedText>
                      )}
                    </dd>
                  </div>
                </dl>
                <div className="mt-2.5 flex justify-end border-t border-border pt-2">
                  <RowActionButton
                    label={`Edit ${o.number}`}
                    icon={Pencil}
                    tone="primary"
                    onClick={() => {
                      setError("");
                      setEditing(toDraft(o));
                    }}
                  />
                  {o.status === "Repealed" ? (
                    <RowActionButton
                      label={`Restore ${o.number} to In force`}
                      icon={RotateCcw}
                      onClick={() => restore(o)}
                    />
                  ) : (
                    <RowActionButton
                      label={`Repeal ${o.number}`}
                      icon={Ban}
                      tone="danger"
                      onClick={() => repeal(o)}
                    />
                  )}
                </div>
              </li>
            );
          })
        )}
      </ul>

      <div className="overflow-hidden rounded-lg border border-border bg-surface shadow-xs hidden lg:block">
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th><LocalizedText>Ordinance</LocalizedText></th>
                <th><LocalizedText>Applies to</LocalizedText></th>
                <th><LocalizedText>Subject</LocalizedText></th>
                <th><LocalizedText>First offense</LocalizedText></th>
                <th><LocalizedText>Status</LocalizedText></th>
                <th className="text-right"><LocalizedText>Actions</LocalizedText></th>
              </tr>
            </thead>
            <tbody>
              {ordRows.map((o) => {
                const highest = Math.max(
                  ...o.penalties.map((p) => p.fineCentavos ?? 0),
                  0
                );
                const first = o.penalties.find((p) => p.offense === 1);
                return (
                  <tr key={o.id}>
                    <td className="max-w-[360px]">
                      <span className="tnum block text-[12.5px] font-medium text-brand-blue">
                        {o.number}
                      </span>
                      <span className="mt-0.5 block truncate text-[13px] text-text-primary">
                        {o.title}
                      </span>
                    </td>
                    <td className="text-text-secondary">
                      {o.enactingBody === "Sangguniang Bayan" ? (
                        <LocalizedText>All barangays</LocalizedText>
                      ) : (
                        barangays.find((b) => b.id === o.barangayId)?.name ?? <LocalizedText>Not set</LocalizedText>
                      )}
                    </td>
                    <td className="text-text-secondary">{o.category}</td>
                    <td className="text-text-secondary">
                      {first ? (
                        <>
                          <span className="tnum font-medium text-text-primary">
                            {first.fineCentavos !== null
                              ? `₱${(first.fineCentavos / 100).toLocaleString("en-PH")}`
                              : <LocalizedText>No fine</LocalizedText>}
                          </span>
                          {/* The highest fine is the ceiling, not what anyone
                              is quoted first. Both are kept: the first offense
                              is what a resident is told, the ceiling is what the
                              law allows. */}
                          <span className="mt-0.5 block text-[12px] text-text-muted">
                            <LocalizedText>highest is ₱</LocalizedText>{(highest / 100).toLocaleString("en-PH")}
                          </span>
                        </>
                      ) : (
                        <span className="text-[12px] text-text-muted"><LocalizedText>No penalty set</LocalizedText></span>
                      )}
                    </td>
                    <td>
                      <OrdinanceStatusBadge status={o.status} />
                    </td>
                    {/* Direct children keep action spacing consistent. */}
                    <td className="whitespace-nowrap text-right">
                      <RowActionButton
                        label={`Edit ${o.number}`}
                        icon={Pencil}
                        tone="primary"
                        onClick={() => {
                          setError("");
                          setEditing(toDraft(o));
                        }}
                      />
                      {o.status === "Repealed" ? (
                        <RowActionButton
                          label={`Restore ${o.number} to In force`}
                          icon={RotateCcw}
                          onClick={() => restore(o)}
                        />
                      ) : (
                        <RowActionButton
                          label={`Repeal ${o.number}`}
                          icon={Ban}
                          tone="danger"
                          onClick={() => repeal(o)}
                        />
                      )}
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-[14px] text-text-muted">
                    <LocalizedText>No ordinance matches this search.
                  </LocalizedText></td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {filtered.length > 0 && (
        <Pagination
          page={safeOrdPage}
          pages={ordPages}
          onNavigate={setPage}
          from={(safeOrdPage - 1) * ORD_PAGE_SIZE + 1}
          to={Math.min(safeOrdPage * ORD_PAGE_SIZE, filtered.length)}
          total={filtered.length}
        />
      )}

      <Dialog
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={editing?.id ? "Amend ordinance" : "Record an ordinance"}
        size="lg"
      >
        {editing && (
          <form className="space-y-4" onSubmit={save}>
            <div>
              <Label htmlFor="ord-number" required>
                <LocalizedText>Ordinance number
              </LocalizedText></Label>
              <Input
                id="ord-number"
                value={editing.number}
                onChange={(e) => setEditing({ ...editing, number: e.target.value })}
                placeholder="Municipal Ordinance No. 2026-01"
                required
              />
            </div>

            <div>
              <Label htmlFor="ord-title" required>
                <LocalizedText>Title
              </LocalizedText></Label>
              <Input
                id="ord-title"
                value={editing.title}
                onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                required
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="ord-body" required>
                  <LocalizedText>Enacted by
                </LocalizedText></Label>
                <Select
                  id="ord-body"
                  value={editing.enactingBody}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      enactingBody: e.target.value as Draft["enactingBody"],
                      barangayId: e.target.value === "Sangguniang Bayan" ? "" : editing.barangayId,
                    })
                  }
                >
                  <option value="Sangguniang Barangay">Sangguniang Barangay</option>
                  <option value="Sangguniang Bayan">Sangguniang Bayan</option>
                </Select>
              </div>
              <div>
                <Label htmlFor="ord-barangay" required={editing.enactingBody === "Sangguniang Barangay"}>
                  <LocalizedText>Barangay covered
                </LocalizedText></Label>
                <Select
                  id="ord-barangay"
                  value={editing.barangayId}
                  onChange={(e) => setEditing({ ...editing, barangayId: e.target.value })}
                  disabled={editing.enactingBody === "Sangguniang Bayan"}
                >
                  <option value="" data-localize-option="true">
                    {editing.enactingBody === "Sangguniang Bayan" ? "All barangays" : "Choose a barangay"}
                  </option>
                  {activeBarangays.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </Select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="ord-subject" required>
                  <LocalizedText>Subject
                </LocalizedText></Label>
                <Select
                  id="ord-subject"
                  value={editing.category}
                  onChange={(e) =>
                    setEditing({ ...editing, category: e.target.value as Category })
                  }
                >
                  {categories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <Label htmlFor="ord-status" required>
                  <LocalizedText>Status
                </LocalizedText></Label>
                <Select
                  id="ord-status"
                  value={editing.status}
                  onChange={(e) =>
                    setEditing({ ...editing, status: e.target.value as OrdinanceStatus })
                  }
                >
                  {statuses.map((s) => (
                    <option key={s} value={s} data-localize-option="true">
                      {s}
                    </option>
                  ))}
                </Select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="ord-enacted" required>
                  <LocalizedText>Date enacted
                </LocalizedText></Label>
                <Input
                  id="ord-enacted"
                  type="date"
                  value={editing.dateEnacted}
                  onChange={(e) => setEditing({ ...editing, dateEnacted: e.target.value })}
                  required
                />
              </div>
              <div>
                <Label htmlFor="ord-effective" required>
                  <LocalizedText>Effectivity date
                </LocalizedText></Label>
                <Input
                  id="ord-effective"
                  type="date"
                  value={editing.effectivityDate}
                  onChange={(e) =>
                    setEditing({ ...editing, effectivityDate: e.target.value })
                  }
                  required
                />
              </div>
            </div>

            <div>
              <Label htmlFor="ord-summary" required>
                <LocalizedText>What it requires or prohibits
              </LocalizedText></Label>
              <Textarea
                id="ord-summary"
                value={editing.summary}
                onChange={(e) => setEditing({ ...editing, summary: e.target.value })}
                rows={3}
                required
              />
            </div>

            <fieldset className="rounded-md border border-border px-3.5 pb-3.5 pt-2">
              <legend className="px-1 text-[13px] font-medium text-text-primary">
                <LocalizedText>Penalties
              </LocalizedText></legend>
              <FieldHint>
                <LocalizedText>Fine up to ₱</LocalizedText>{(currentCap.fineCentavos / 100).toLocaleString("en-PH")} <LocalizedText>and
                imprisonment up to </LocalizedText>{currentCap.imprisonmentDays} <LocalizedText>days for this enacting
                body. Leave a field blank when the ordinance imposes none.
              </LocalizedText></FieldHint>
              <div className="mt-3 space-y-3">
                {editing.penalties.map((p) => (
                  <div key={p.offense} className="grid gap-2 rounded-md bg-[var(--gray-50)] p-2.5 sm:grid-cols-[100px_1fr_1fr_1fr]">
                    <p className="text-[12.5px] font-medium text-text-secondary sm:pt-2">
                      {offenseLabels[p.offense].replace(" and subsequent offenses", "+")}
                    </p>
                    <div>
                      <label
                        htmlFor={`fine-${p.offense}`}
                        className="mb-1 block text-[11.5px] font-medium text-text-muted"
                      >
                        <LocalizedText>Fine (₱)
                      </LocalizedText></label>
                      <Input
                        id={`fine-${p.offense}`}
                        value={p.fine}
                        onChange={(e) => setPenalty(p.offense, { fine: e.target.value })}
                        inputMode="decimal"
                        className="tnum"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor={`days-${p.offense}`}
                        className="mb-1 block text-[11.5px] font-medium text-text-muted"
                      >
                        <LocalizedText>Imprisonment (days)
                      </LocalizedText></label>
                      <Input
                        id={`days-${p.offense}`}
                        value={p.days}
                        onChange={(e) => setPenalty(p.offense, { days: e.target.value })}
                        inputMode="numeric"
                        className="tnum"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor={`hours-${p.offense}`}
                        className="mb-1 block text-[11.5px] font-medium text-text-muted"
                      >
                        <LocalizedText>Community service (h)
                      </LocalizedText></label>
                      <Input
                        id={`hours-${p.offense}`}
                        value={p.hours}
                        onChange={(e) => setPenalty(p.offense, { hours: e.target.value })}
                        inputMode="numeric"
                        className="tnum"
                      />
                    </div>
                    <div className="sm:col-span-4">
                      <label
                        htmlFor={`additional-${p.offense}`}
                        className="mb-1 block text-[11.5px] font-medium text-text-muted"
                      >
                        <LocalizedText>Additional consequence
                      </LocalizedText></label>
                      <Input
                        id={`additional-${p.offense}`}
                        value={p.additional}
                        onChange={(e) =>
                          setPenalty(p.offense, { additional: e.target.value })
                        }
                        placeholder="e.g. written warning, impounding of equipment"
                      />
                    </div>
                  </div>
                ))}
              </div>
              {/* A field hint, not body copy: it states the statutory ceiling
                  that the fine inputs above are allowed to reach. */}
              <div className="mt-2.5">
                <FieldHint>
                  {editing.enactingBody === "Sangguniang Bayan"
                    ? ordinanceLegalBasis.municipal
                    : ordinanceLegalBasis.barangay}
                </FieldHint>
              </div>
            </fieldset>

            <div>
              <Label htmlFor="ord-enforcement" required>
                <LocalizedText>How it is enforced
              </LocalizedText></Label>
              <Textarea
                id="ord-enforcement"
                value={editing.enforcement}
                onChange={(e) => setEditing({ ...editing, enforcement: e.target.value })}
                rows={2}
                required
              />
              <FieldHint><LocalizedText>Who issues the citation, and where a contested case goes</LocalizedText></FieldHint>
            </div>

            {error && (
              <p className="text-[12.5px] font-medium text-[var(--danger-700)]" role="alert">
                <LocalizedText>{error}</LocalizedText>
              </p>
            )}

            <div className="flex justify-end gap-2">
              <Button type="button" variant="secondary" size="sm" onClick={() => setEditing(null)}>
                <LocalizedText>Cancel
              </LocalizedText></Button>
              <Button type="submit" size="sm" disabled={saving}>
                <LocalizedText>{saving ? "Saving…" : editing.id ? "Save changes" : "Add ordinance"}</LocalizedText>
              </Button>
            </div>
          </form>
        )}
      </Dialog>
    </div>
  );
}
