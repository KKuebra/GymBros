/** One foreign-key column that references `users(id)`; `deleteRule` is pg's `confdeltype`. */
// A type alias, not an interface: pg's query<Row>() needs an index signature.
export type UserForeignKey = {
  readonly name: string;
  readonly table: string;
  readonly column: string;
  readonly deleteRule: string;
};

const CASCADE = "c";
const SET_NULL = "n";

/** Reports outlive the account, anonymised (GB-035). Nothing else may. */
const SET_NULL_ALLOWED: readonly string[] = [
  "reports.reporter_id",
  "reports.reported_user_id",
];

export const USER_FOREIGN_KEYS_SQL = `
  SELECT c.conname::text AS "name", t.relname::text AS "table",
         a.attname::text AS "column", c.confdeltype::text AS "deleteRule"
  FROM pg_constraint c
  JOIN pg_class t ON t.oid = c.conrelid
  JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = ANY(c.conkey)
  WHERE c.contype = 'f' AND c.confrelid = 'users'::regclass
  ORDER BY 2, 3`;

function isErasureSafe(key: UserForeignKey): boolean {
  if (key.deleteRule === CASCADE) return true;
  return (
    key.deleteRule === SET_NULL &&
    SET_NULL_ALLOWED.includes(`${key.table}.${key.column}`)
  );
}

/** Foreign keys that would block an account deletion or leave data behind. */
export function findUnsafeForeignKeys(
  keys: readonly UserForeignKey[],
): UserForeignKey[] {
  return keys.filter((key) => !isErasureSafe(key));
}
