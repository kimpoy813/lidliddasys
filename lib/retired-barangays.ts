/** Legacy reference IDs retained for reconciliation and explicit cleanup. */
export const retiredBarangayIds: string[] = [
  "brgy-poblacion",
  "brgy-santo-tomas",
  "brgy-carasi",
  "brgy-luquip",
  "brgy-mameltac",
  "brgy-namatting",
  "brgy-angad",
];

export function isRetiredBarangayId(id: string): boolean {
  return retiredBarangayIds.includes(id);
}
