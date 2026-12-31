// Thin helpers around the Cloudflare D1 database (SQLite).
//
// Only server code can reach D1. There is no browser access and no row-level security, so
// every rule about who may read or change what lives in our own code.

import { getCloudflareContext } from '@opennextjs/cloudflare'
import type { D1Database, D1PreparedStatement, D1Result } from '@cloudflare/workers-types'

export function getDb(): D1Database {
  return getCloudflareContext().env.DB
}

export type Param = string | number | null
type Value = Param | boolean | object | undefined

/** How a JS value is stored: true/false as 1/0, lists and objects as JSON text. */
function toParam(value: Exclude<Value, undefined>): Param {
  if (typeof value === 'boolean') return value ? 1 : 0
  if (value !== null && typeof value === 'object') return JSON.stringify(value)
  return value
}

/** A query that hasn't run yet, for batch(). */
export function statement(sql: string, params: Param[] = []): D1PreparedStatement {
  return getDb().prepare(sql).bind(...params)
}

/** Run a query and return every row. */
export async function all<T>(sql: string, params: Param[] = []): Promise<T[]> {
  return (await statement(sql, params).all<T>()).results
}

/** Run a query and return the first row, or null. */
export async function first<T>(sql: string, params: Param[] = []): Promise<T | null> {
  return statement(sql, params).first<T>()
}

/** Run an INSERT, UPDATE or DELETE. */
export async function run(sql: string, params: Param[] = []): Promise<D1Result> {
  return statement(sql, params).run()
}

/** Run several statements together. If one fails, none of them happen. */
export async function batch(statements: D1PreparedStatement[]): Promise<D1Result[]> {
  return statements.length ? getDb().batch(statements) : []
}

/**
 * "column IN (…)" for a list of any length. The list goes in as one JSON value, since D1
 * allows at most 100 bound values per query.
 */
export function isIn(column: string): string {
  return `${column} IN (SELECT value FROM json_each(?))`
}

/** Text that matches anywhere in a column: use as `col LIKE ? ESCAPE '\'`. */
export function contains(text: string): string {
  return `%${text.replace(/[\\%_]/g, c => `\\${c}`)}%`
}

function definedEntries(values: Record<string, Value>) {
  const entries = Object.entries(values).filter((e): e is [string, Exclude<Value, undefined>] => e[1] !== undefined)
  // Column names can't be bound like values can, so make sure that's all they are
  const bad = entries.find(([column]) => !/^[a-z0-9_]+$/.test(column))
  if (bad) throw new Error(`Not a column name: ${bad[0]}`)
  return entries
}

/** An INSERT of one row, from an object of column and value. Undefined values are skipped. */
export function insertStatement(table: string, values: Record<string, Value>, onConflict = ''): D1PreparedStatement {
  const entries = definedEntries(values)
  return statement(
    `INSERT INTO ${table} (${entries.map(([c]) => c).join(', ')}) VALUES (${entries.map(() => '?').join(', ')}) ${onConflict}`,
    entries.map(([, v]) => toParam(v))
  )
}

export async function insertRow(table: string, values: Record<string, Value>, onConflict?: string): Promise<void> {
  await insertStatement(table, values, onConflict).run()
}

/** An UPDATE from an object of column and value. Undefined values are skipped. */
export function updateStatement(table: string, values: Record<string, Value>, where: string, params: Param[]): D1PreparedStatement {
  const entries = definedEntries(values)
  return statement(
    `UPDATE ${table} SET ${entries.map(([c]) => `${c} = ?`).join(', ')} WHERE ${where}`,
    [...entries.map(([, v]) => toParam(v)), ...params]
  )
}

export async function updateRows(table: string, values: Record<string, Value>, where: string, params: Param[]): Promise<D1Result> {
  return updateStatement(table, values, where, params).run()
}

/** Lists are stored as JSON text. */
export function parseList<T = string>(value: string | null): T[] {
  return value ? JSON.parse(value) : []
}

export function nowIso(): string {
  return new Date().toISOString()
}
