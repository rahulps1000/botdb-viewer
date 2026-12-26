export const READER_MODULE_NAME = "endpoints/dbviewer";
export const MAX_CELL_LENGTH = 2000;

/**
 * The only code this site ever sends to Telegram. It runs without being deployed.
 * It receives queries built by our server and makes every value safe to send as JSON.
 */
export const READER_MODULE = `import { db } from 'sdk'

function clean(value) {
  if (value === undefined || value === null) return null
  if (typeof value === 'bigint') return String(value)
  if (value instanceof ArrayBuffer || ArrayBuffer.isView(value)) {
    return '[binary, ' + value.byteLength + ' bytes]'
  }
  if (typeof value === 'object') value = JSON.stringify(value)
  if (typeof value === 'string' && value.length > ${MAX_CELL_LENGTH}) {
    return value.slice(0, ${MAX_CELL_LENGTH}) + '… [shortened, ' + value.length + ' characters]'
  }
  return value
}

export default async function (args) {
  const results = []
  for (const query of args.queries) {
    try {
      const rows = await db.all(query.sql, query.params)
      results.push({
        rows: rows.map((row) =>
          Object.fromEntries(Object.entries(row).map(([key, value]) => [key, clean(value)]))
        ),
      })
    } catch (error) {
      results.push({ error: String((error && error.message) || error).slice(0, 500) })
    }
  }
  return results
}
`;
