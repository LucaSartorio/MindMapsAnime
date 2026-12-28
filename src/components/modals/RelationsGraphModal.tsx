import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Background,
  BackgroundVariant,
  Handle,
  Position,
  ReactFlow,
  type Edge,
  type Node,
  type NodeProps,
  type NodeTypes,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import '@/styles/map-canvas.css';
import type { Character, WorldDataset } from '@/types';
import { Modal } from '@/components/common/Modal';
import { Button } from '@/components/common/Button';
import { cn } from '@/lib/cn';
import { useUiStore } from '@/store';
import { useLocaleStore } from '@/store/useLocaleStore';
import { getEntityDisplayName, getLocalizedText } from '@/utils/localization';
import { findCharacter } from '@/lib/entities';
import { buildWorldGraph, characterConnections, type RelKind } from '@/lib/graph';

interface RelationsGraphModalProps {
  dataset: WorldDataset;
  characterId: string;
}

const REL_COLOR: Record<RelKind, string> = {
  family: '#c084fc',
  mentor: '#38bdf8',
  student: '#2dd4bf',
  ally: '#22c55e',
  enemy: '#ef4444',
  other: '#94a3b8',
};

interface RelNodeData {
  name: string;
  isCenter?: boolean;
  color?: string;
  [key: string]: unknown;
}

function RelNode({ data }: NodeProps) {
  const d = data as RelNodeData;
  return (
    <div
      className={cn(
        'rounded-full border px-3 py-1.5 text-xs font-medium shadow-panel',
        d.isCenter
          ? 'border-chakra-300 bg-chakra-600 text-white'
          : 'cursor-pointer border-ink-600 bg-ink-800 text-ink-100',
      )}
      style={!d.isCenter && d.color ? { borderColor: d.color } : undefined}
    >
      <Handle type="target" position={Position.Top} className="!pointer-events-none !opacity-0" />
      {d.name}
      <Handle type="source" position={Position.Bottom} className="!pointer-events-none !opacity-0" />
    </div>
  );
}

const NODE_TYPES: NodeTypes = { 'rel-node': RelNode };

interface Connection {
  char: Character;
  kind: RelKind;
  label: string;
}

/**
 * Modalità Relazioni: grafo navigabile dei legami di un personaggio.
 *
 * Il grafo (React Flow) è la rappresentazione VISIVA (aria-hidden, non
 * focusabile). L'interazione accessibile passa dall'elenco sotto: ogni legame è
 * un pulsante che ri-centra il grafo su quel personaggio (tastiera/screen
 * reader). Mostra 1 livello per volta per evitare il caos su tanti personaggi.
 */
export function RelationsGraphModal({ dataset, characterId }: RelationsGraphModalProps) {
  const { t } = useTranslation();
  const locale = useLocaleStore((s) => s.locale);
  const close = useUiStore((s) => s.closeModal);
  const openCharacter = useUiStore((s) => s.openCharacterModal);
  const [focusId, setFocusId] = useState(characterId);

  const focus = findCharacter(dataset, focusId);

  // Legami derivati dal knowledge graph (stessa logica, sorgente unica).
  const connections = useMemo<Connection[]>(() => {
    if (!focus) return [];
    const graph = buildWorldGraph(dataset);
    const out: Connection[] = [];
    for (const cc of characterConnections(graph, focus.id)) {
      const char = findCharacter(dataset, cc.targetId);
      if (!char) continue;
      out.push({
        char,
        kind: cc.kind,
        label: getLocalizedText(cc.label, locale) || t(`modals.relations.${cc.kind}`),
      });
    }
    return out;
  }, [focus, dataset, t, locale]);

  const nodes = useMemo<Node<RelNodeData>[]>(() => {
    if (!focus) return [];
    // Pochi legami: un cerchio. Tanti: ellissi concentriche da 8, 14, 20… nodi, larghe come il riquadro, così fitView
    // li mostra tutti a una scala leggibile (un solo cerchio diventava troppo alto e i nodi restavano fuori vista).
    const spots: { x: number; y: number }[] = [];
    const few = connections.length <= 12;
    for (let ring = 1; spots.length < connections.length; ring += 1) {
      const size = Math.min(few ? connections.length : 6 * ring + 2, connections.length - spots.length);
      for (let i = 0; i < size; i += 1) {
        const angle = (2 * Math.PI * (i + (ring % 2 ? 0 : 0.5))) / size - Math.PI / 2;
        spots.push({ x: Math.cos(angle) * (few ? 230 : 190 * ring), y: Math.sin(angle) * (few ? 230 : 78 * ring) });
      }
    }
    const center: Node<RelNodeData> = {
      id: focus.id,
      type: 'rel-node',
      position: { x: 0, y: 0 },
      data: { name: getEntityDisplayName(focus, locale) || focus.name, isCenter: true },
      draggable: false,
    };
    const around = connections.map((c, i) => ({
      id: c.char.id,
      type: 'rel-node' as const,
      position: spots[i],
      data: {
        name: getEntityDisplayName(c.char, locale) || c.char.name,
        color: REL_COLOR[c.kind],
      },
      draggable: false,
    }));
    return [center, ...around];
  }, [focus, connections, locale]);

  const edges = useMemo<Edge[]>(() => {
    if (!focus) return [];
    // Su hub molto connessi (es. Goku, 40+ legami) le etichette d'arco si
    // accavallano al centro in un groviglio illeggibile: oltre soglia le nascondo
    // e lascio parlare il COLORE dell'arco (il tipo resta esplicito nell'elenco
    // sotto). Sotto soglia le etichette sono poche e utili → restano.
    const showLabels = connections.length <= 12;
    return connections.map((c) => ({
      id: `${focus.id}--${c.char.id}`,
      source: focus.id,
      target: c.char.id,
      ...(showLabels
        ? {
            label: c.label,
            labelBgPadding: [4, 2] as [number, number],
            labelStyle: { fill: '#e4e7f0', fontSize: 10 },
            labelBgStyle: { fill: '#0c0d11', fillOpacity: 0.85 },
          }
        : {}),
      style: { stroke: REL_COLOR[c.kind], strokeWidth: 1.5 },
    }));
  }, [focus, connections]);

  if (!focus) {
    return (
      <Modal open onClose={close} title={t('modals.notFound')} size="sm">
        <p>{t('modals.invalidRef')}</p>
      </Modal>
    );
  }

  const focusName = getEntityDisplayName(focus, locale) || focus.name;

  return (
    <Modal
      open
      onClose={close}
      placement="center"
      size="xl"
      eyebrow={t('modals.relations.title')}
      title={focusName}
      footer={
        <>
          <Button variant="ghost" onClick={() => openCharacter(focus.id)}>
            {t('modals.relations.openCard')}
          </Button>
          <Button variant="primary" onClick={close}>
            {t('modals.close')}
          </Button>
        </>
      }
    >
      <p className="-mt-1 text-xs text-ink-300">{t('modals.relations.subtitle')}</p>

      {/* Grafo: rappresentazione visiva. Non focusabile / aria-hidden: l'accesso
          da tastiera passa dall'elenco sotto. */}
      <div
        aria-hidden
        className="theme-dark h-72 overflow-hidden rounded-lg border border-ink-700/60 bg-ink-950"
      >
        <ReactFlow
          key={focusId}
          nodes={nodes}
          edges={edges}
          nodeTypes={NODE_TYPES}
          fitView
          fitViewOptions={{ padding: 0.08 }}
          minZoom={0.1}
          maxZoom={1.5}
          nodesDraggable={false}
          nodesFocusable={false}
          edgesFocusable={false}
          elementsSelectable={false}
          panOnDrag
          zoomOnScroll
          proOptions={{ hideAttribution: true }}
          onNodeClick={(_, node) => {
            if (node.id !== focusId) setFocusId(node.id);
          }}
        >
          <Background variant={BackgroundVariant.Dots} gap={28} size={1} color="rgba(255,255,255,0.05)" />
        </ReactFlow>
      </div>

      {/* Elenco accessibile: percorso tastiera/screen reader. */}
      <section aria-label={t('modals.relations.list')}>
        {connections.length === 0 ? (
          <p className="text-sm text-ink-300">{t('modals.relations.empty')}</p>
        ) : (
          <ul className="flex flex-wrap gap-1.5">
            {connections.map((c) => (
              <li key={c.char.id}>
                <button
                  type="button"
                  onClick={() => setFocusId(c.char.id)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-ink-600/60 bg-ink-800/60 py-1 pl-1.5 pr-2.5 text-xs text-ink-100 transition hover:border-chakra-500/60 hover:text-fg-strong"
                >
                  <span
                    aria-hidden
                    className="inline-block h-2.5 w-2.5 rounded-full"
                    style={{ background: REL_COLOR[c.kind] }}
                  />
                  <span className="font-medium">
                    {getEntityDisplayName(c.char, locale) || c.char.name}
                  </span>
                  <span className="text-ink-300">· {c.label}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </Modal>
  );
}
