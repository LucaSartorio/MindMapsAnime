import type { ArchiveItem } from '../archive';
import { testExecutionName } from '../config';
import { objectName, type ObjectStore, type Progress, type StoredObject } from '../store';
import { testFolder } from './config';

/** The test tried to touch something that is not its own: a mistake in the test, never to be worked around. */
export class NotOursError extends Error {}

/**
 * The bucket as a test sees it: it reads everything and writes only what is its own. Slots, hand-offs, manifests, receipts,
 * the lanes of the videos and the archive items of the others are refused here, whatever the code above asks for.
 */
export class TestStore implements ObjectStore {
  /** Names written, for the report. */
  readonly written = new Set<string>();
  private readonly mine = new Set<string>();
  constructor(private readonly store: ObjectStore, private readonly run: string) {}
  get location(): string {
    return this.store.location;
  }
  /** One more object this test may write: its request, and the notes about its executions. */
  allowRequest(requestId: string): void {
    this.mine.add(`requests/${requestId}.json`);
  }
  allowExecution(name: string): void {
    this.mine.add(testExecutionName(name));
  }
  private refuse(what: string, name: string): never {
    throw new NotOursError(`end-to-end test ${this.run}: ${what} ${name} is not allowed`);
  }
  private own(name: string): boolean {
    return name.startsWith(testFolder(this.run)) || this.mine.has(name);
  }
  private itemIsOurs(text: string): boolean {
    const item = JSON.parse(text) as Partial<ArchiveItem>;
    return item.run === this.run && item.area === 'test';
  }

  read(name: string) {
    return this.store.read(name);
  }
  download(name: string, file: string, digest: string, progress?: Progress) {
    return this.store.download(name, file, digest, progress);
  }
  list(prefix: string): Promise<StoredObject[]> {
    return this.store.list(prefix);
  }
  async write(name: string, text: string, ifGeneration?: string): Promise<string> {
    objectName(name);
    // Files of the archive have the name of their content: writing one again changes nothing.
    const allowed = this.own(name) || /^archive\/files\/[0-9a-f]{64}\.json$/.test(name) || (/^archive\/pending\//.test(name) && this.itemIsOurs(text));
    if (!allowed) this.refuse('writing', name);
    this.written.add(name);
    return this.store.write(name, text, ifGeneration);
  }
  async upload(name: string, file: string, digest: string): Promise<void> {
    if (!new RegExp(`^archive/files/${digest}(\\.[a-z0-9]{1,5})?$`).test(name)) this.refuse('uploading', name);
    this.written.add(name);
    return this.store.upload(name, file, digest);
  }
  async remove(name: string, ifGeneration?: string): Promise<void> {
    if (!this.own(name)) {
      const found = /^archive\/(pending|done)\//.test(name) ? await this.store.read(name) : null;
      if (!found || !this.itemIsOurs(found.text)) this.refuse('deleting', name);
    }
    return this.store.remove(name, ifGeneration);
  }
}
