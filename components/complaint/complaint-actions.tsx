"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { UserPlus, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Label, Select, Textarea } from "@/components/ui/field";
import type { Personnel } from "@/lib/types";

const statuses = [
  "Submitted",
  "Under Review",
  "Assigned",
  "In Progress",
  "Resolved",
  "Closed",
  "Rejected",
  "Reopened",
];

export function ComplaintActions({
  complaintId,
  personnel,
}: {
  complaintId: string;
  personnel: Personnel[];
}) {
  const router = useRouter();
  const [dialog, setDialog] = useState<"assign" | "status" | null>(null);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [personnelId, setPersonnelId] = useState("");
  const [status, setStatus] = useState("Under Review");
  const [remarks, setRemarks] = useState("");

  async function submit(action: "assign" | "status") {
    setPending(true);
    setError("");
    const person = personnel.find((p) => p.id === personnelId);
    try {
      const response = await fetch(`/api/complaints/${complaintId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          action === "assign"
            ? { action, personnelId, personnelName: person?.name }
            : { action, status, remarks }
        ),
      });
      const data = await response.json();
      if (!response.ok || !data.ok) {
        throw new Error(data.error ?? "The update could not be saved.");
      }
      setMessage(
        data.persisted
          ? action === "assign"
            ? `Assigned to ${person?.name}.`
            : `Status updated to ${status}.`
          : data.message
      );
      setDialog(null);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "The update could not be saved.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex flex-col items-start gap-2">
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" size="sm" onClick={() => setDialog("assign")}>
          <UserPlus size={14} aria-hidden="true" />
          Assign personnel
        </Button>
        <Button variant="secondary" size="sm" onClick={() => setDialog("status")}>
          <RefreshCw size={14} aria-hidden="true" />
          Update status
        </Button>
      </div>
      {message && (
        <p className="text-[12px] text-brand-green" role="status" aria-live="polite">
          {message}
        </p>
      )}
      {error && (
        <p className="text-[12px] text-brand-red" role="alert">
          {error}
        </p>
      )}

      <Dialog
        open={dialog === "assign"}
        onClose={() => setDialog(null)}
        title="Assign personnel"
      >
        <div className="space-y-4">
          <div>
            <Label htmlFor="assign-personnel" required>
              Personnel
            </Label>
            <Select
              id="assign-personnel"
              value={personnelId}
              onChange={(e) => setPersonnelId(e.target.value)}
            >
              <option value="">Select personnel</option>
              {personnel.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.role})
                </option>
              ))}
            </Select>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" size="sm" onClick={() => setDialog(null)}>
              Cancel
            </Button>
            <Button
              size="sm"
              disabled={!personnelId || pending}
              onClick={() => submit("assign")}
            >
              {pending ? "Saving…" : "Assign"}
            </Button>
          </div>
        </div>
      </Dialog>

      <Dialog
        open={dialog === "status"}
        onClose={() => setDialog(null)}
        title="Update complaint status"
      >
        <div className="space-y-4">
          <div>
            <Label htmlFor="update-status" required>
              New status
            </Label>
            <Select
              id="update-status"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              {statuses.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="status-remarks" optional>
              Remarks
            </Label>
            <Textarea
              id="status-remarks"
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Add a short note about this update"
              className="min-h-[80px]"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" size="sm" onClick={() => setDialog(null)}>
              Cancel
            </Button>
            <Button size="sm" disabled={pending} onClick={() => submit("status")}>
              {pending ? "Saving…" : "Update status"}
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}