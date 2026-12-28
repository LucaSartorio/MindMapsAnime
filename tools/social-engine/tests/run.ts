/** social:validate — engine + pipeline tests, run sequentially with one summary. */
import { report } from './harness';

await import('./engine.test');
await import('./pipeline.test');
await import('./segments.test');
await import('./branding.test');
await import('./narration.test');
await import('./storyOutputs.test');
await import('./media.test');
await import('./cloud.test');
await import('./publication.test');
await import('./growth.test');
report();
