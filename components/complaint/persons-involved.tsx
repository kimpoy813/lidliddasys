"use client";

import { Plus, Trash2 } from "lucide-react";

/**
 * Persons involved (spec §3).
 *
 * Three questions, in the order a clerk actually asks them:
 *
 *   1. Does this complaint involve another person or group? Yes / No / Unknown.
 *      "Unknown" is a real answer, not a shrug: a resident reporting noise from
 *      a house may not know who lives there, and forcing them to choose "No"
 *      would record a falsehood. The three options are why this is not a
 *      checkbox.
 *   2. If yes, who? Each person gets a name (if known), an address (if known),
 *      what their involvement is, and a free note. Every text field is optional:
 *      the spec forbids requiring identification, and a witness is often a
 *      description rather than a name.
 *   3. Add or remove people freely, before submitting.
 *
 * Nothing here is marked required, and an empty list with "Yes" selected is
 * accepted — a person can be added later by the barangay during review.
 */

export type PersonInvolvement =
  | "Person complained against"
  | "Witness"
  | "Other involved person";

export interface PersonInvolved {
  /** Stable key for React; not persisted. */
  key: string;
  name: string;
  address: string;
  involvement: PersonInvolvement;
  details: string;
}

export type InvolvementAnswer = "Yes" | "No" | "Unknown";

const INVOLVEMENTS: PersonInvolvement[] = [
  "Person complained against",
  "Witness",
  "Other involved person",
];

export function newPerson(): PersonInvolved {
  return {
    key: `p-${Math.random().toString(36).slice(2, 9)}`,
    name: "",
    address: "",
    involvement: "Person complained against",
    details: "",
  };
}

const FIELD =
  "mt-1 w-full rounded-sm border border-border-strong bg-surface px-3 text-[14px] text-text-primary placeholder:text-text-faint focus:border-accent-600 focus:outline-none focus:ring-2 focus:ring-accent-500/25";
const LABEL = "block text-[12.5px] font-semibold text-text-primary";

export function PersonsInvolved({
  answer,
  onAnswerChange,
  people,
  onChange,
}: {
  answer: InvolvementAnswer;
  onAnswerChange: (answer: InvolvementAnswer) => void;
  people: PersonInvolved[];
  onChange: (people: PersonInvolved[]) => void;
}) {
  const add = () => onChange([...people, newPerson()]);
  const remove = (key: string) => onChange(people.filter((p) => p.key !== key));
  const patch = (key: string, changes: Partial<PersonInvolved>) =>
    onChange(people.map((p) => (p.key === key ? { ...p, ...changes } : p)));

  return (
    <div>
      <fieldset>
        <legend className="block text-[14px] font-semibold text-text-primary">
          Does this complaint involve another person or group of individuals?
        </legend>
        <p className="mt-1 text-[12.5px] leading-relaxed text-text-muted">
          Answer honestly. &ldquo;Unknown&rdquo; is a valid answer when you do not
          know who was involved.
        </p>
        <div className="mt-2.5 flex flex-wrap gap-2">
          {(["Yes", "No", "Unknown"] as InvolvementAnswer[]).map((option) => (
            <label
              key={option}
              className={`flex min-h-10 cursor-pointer items-center gap-2 rounded-sm border px-3.5 text-[13.5px] font-medium transition-colors ${
                answer === option
                  ? "border-accent-600 bg-accent-50 text-accent-800"
                  : "border-border-strong bg-surface text-text-secondary hover:bg-tint-25"
              }`}
            >
              <input
                type="radio"
                name="involvesOthers"
                value={option}
                checked={answer === option}
                onChange={() => onAnswerChange(option)}
                className="h-4 w-4 accent-[var(--accent-600)]"
              />
              {option}
            </label>
          ))}
        </div>
      </fieldset>

      {answer === "Yes" && (
        <div className="mt-4 border-l-2 border-l-accent-200 pl-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="text-[13px] font-semibold text-text-primary">
              People involved
            </p>
            <p className="text-[12.5px] text-text-muted">
              {people.length === 0
                ? "No names added yet"
                : `${people.length} ${people.length === 1 ? "person" : "people"}`}
            </p>
          </div>

          {people.length === 0 && (
            <p className="mt-2 text-[13px] leading-relaxed text-text-secondary">
              You can add a person now, or leave this blank and let the barangay
              record who was involved during review.
            </p>
          )}

          <ul className="mt-3 space-y-3">
            {people.map((person, index) => (
              <li key={person.key} className="border border-border bg-surface p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[12.5px] font-semibold text-text-muted">
                    Person {index + 1}
                  </p>
                  <button
                    type="button"
                    onClick={() => remove(person.key)}
                    className="inline-flex items-center gap-1.5 rounded-sm px-2 py-1 text-[12.5px] font-medium text-danger-700 hover:bg-danger-50"
                  >
                    <Trash2 size={13} aria-hidden="true" />
                    Remove
                  </button>
                </div>

                <div className="mt-2.5 grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor={`${person.key}-name`} className={LABEL}>
                      Full name <span className="font-normal text-text-muted">(if known)</span>
                    </label>
                    <input
                      id={`${person.key}-name`}
                      value={person.name}
                      onChange={(e) => patch(person.key, { name: e.target.value })}
                      placeholder="Leave blank if unknown"
                      className={`${FIELD} h-10`}
                    />
                  </div>
                  <div>
                    <label htmlFor={`${person.key}-address`} className={LABEL}>
                      Address or location{" "}
                      <span className="font-normal text-text-muted">(if known)</span>
                    </label>
                    <input
                      id={`${person.key}-address`}
                      value={person.address}
                      onChange={(e) => patch(person.key, { address: e.target.value })}
                      placeholder="Purok, street, or landmark"
                      className={`${FIELD} h-10`}
                    />
                  </div>
                  <div>
                    <label htmlFor={`${person.key}-involvement`} className={LABEL}>
                      Involvement
                    </label>
                    <select
                      id={`${person.key}-involvement`}
                      value={person.involvement}
                      onChange={(e) =>
                        patch(person.key, {
                          involvement: e.target.value as PersonInvolvement,
                        })
                      }
                      className={`${FIELD} h-10`}
                    >
                      {INVOLVEMENTS.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor={`${person.key}-details`} className={LABEL}>
                      Additional information
                    </label>
                    <input
                      id={`${person.key}-details`}
                      value={person.details}
                      onChange={(e) => patch(person.key, { details: e.target.value })}
                      placeholder="Anything the barangay should know"
                      className={`${FIELD} h-10`}
                    />
                  </div>
                </div>
                <p className="mt-2.5 text-[12.5px] leading-relaxed text-text-muted">
                  Allegations are treated as unverified until the barangay
                  reviews them. Personal information is not published.
                </p>
              </li>
            ))}
          </ul>

          <button
            type="button"
            onClick={add}
            className="mt-3 inline-flex min-h-10 items-center gap-1.5 rounded-sm border border-border-strong bg-surface px-3.5 text-[13.5px] font-medium text-text-primary hover:bg-tint-25"
          >
            <Plus size={14} aria-hidden="true" />
            Add a person
          </button>
        </div>
      )}
    </div>
  );
}
