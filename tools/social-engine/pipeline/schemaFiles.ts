import path from 'node:path';
import { ENGINE_DIR } from '../render/paths';

/** Versioned locations of the generated JSON Schemas (always the real engine dir, never a sandbox). */
export const CONTENT_SCHEMA_FILE = path.join(ENGINE_DIR, 'schemas', 'social-content.schema.json');
export const RECEIPT_SCHEMA_FILE = path.join(ENGINE_DIR, 'publication', 'schemas', 'publication-receipt.schema.json');
export const SNAPSHOT_SCHEMA_FILE = path.join(ENGINE_DIR, 'analytics', 'schemas', 'analytics-snapshot.schema.json');
export const PUBLICATION_SCHEMA_FILE = path.join(ENGINE_DIR, 'publication', 'schemas', 'social-publication.schema.json');
export const BATCH_SCHEMA_FILE = path.join(ENGINE_DIR, 'publication', 'schemas', 'social-daily-batch.schema.json');
export const BRIEF_SCHEMA_FILE = path.join(ENGINE_DIR, 'publication', 'schemas', 'social-creative-brief.schema.json');
