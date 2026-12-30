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
await import('./cloudTransfer.test');
await import('./cloudRetry.test');
await import('./cloudDeploy.test');
await import('./cloudOrchestrate.test');
await import('./cloudArchive.test');
await import('./cloudSetup.test');
await import('./cloudCleanup.test');
await import('./cloudAccess.test');
await import('./cloudPublish.test');
await import('./cloudBriefs.test');
await import('./cloudMonitor.test');
await import('./cloudE2e.test');
await import('./cloudBatch.test');
await import('./cloudE2eTest.test');
await import('./publication.test');
await import('./growth.test');
report();
