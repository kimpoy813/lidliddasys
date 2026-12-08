import type { Complaint } from "@/lib/types";
import { LocalizedText } from "@/components/i18n/language-provider";


/**
 * The read-only view of who is involved in a complaint.
 *
 * Shows the Yes/No/Unknown answer even when the list is empty, because "no
 * other person involved" and "nobody recorded" are different facts and a clerk
 * rereading the case needs to know which one they are looking at. Falls back to
 * the legacy free-text field for records filed before the structured list.
 */
export function PersonsList({
  complaint,
  tone = "default",
}: {
  complaint: Complaint;
  /** `quiet` for the resident view, which sits inside a detail grid. */
  tone?: "default" | "quiet";
}) {
  const people = complaint.persons ?? [];
  const answer =
    complaint.involvesOthers ??
    (complaint.personsInvolved ? "Yes" : undefined);

  if (!answer && !complaint.personsInvolved) return null;

  const label = "text-[12.5px] font-medium text-text-muted";

  return (
    <div>
      <p className={label}><LocalizedText>Persons involved</LocalizedText></p>
      <p className="mt-1 text-[14px] text-text-primary">
        <LocalizedText>
          {answer === "Yes"
            ? "Yes — another person or group is involved"
            : answer === "No"
              ? "No other person is involved"
              : answer === "Unknown"
                ? "Not known yet"
                : "Recorded as free text"}
        </LocalizedText>
      </p>

      {people.length > 0 && (
        <ul className="mt-2.5 space-y-2">
          {people.map((person, index) => (
            <li
              key={person.id}
              className={
                tone === "quiet"
                  ? "rounded-sm border border-border bg-tint-25 px-3 py-2"
                  : "rounded-sm border border-border bg-surface px-3 py-2"
              }
            >
              <p className="text-[14px] font-semibold text-text-primary">
                {person.name || (
                  <LocalizedText
                    message="Person {count} (name not given)"
                    values={{ count: index + 1 }}
                  />
                )}
                <span className="ml-2 text-[12.5px] font-normal text-text-muted">
                  <LocalizedText>{person.involvement}</LocalizedText>
                </span>
              </p>
              {person.address && (
                <p className="mt-0.5 text-[13px] text-text-secondary">{person.address}</p>
              )}
              {person.details && (
                <p className="mt-0.5 text-[14px] leading-relaxed text-text-secondary">
                  {person.details}
                </p>
              )}
            </li>
          ))}
        </ul>
      )}

      {answer === "Yes" && people.length === 0 && complaint.personsInvolved && (
        <p className="mt-1 whitespace-pre-wrap text-[14px] leading-relaxed text-text-primary">
          {complaint.personsInvolved}
        </p>
      )}
    </div>
  );
}
