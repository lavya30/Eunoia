'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowRight,
  Check,
  Code2,
  Compass,
  Download,
  FileCode,
  FileText,
  Folder,
  FolderOpen,
  Github,
  Layers,
  Layout,
  Link2,
  Menu,
  PenTool,
  Shapes,
  ShieldCheck,
  Terminal,
  Users,
  X,
} from 'lucide-react';
import './landing.css';

interface RoomFileEntry {
  id: string;
  folder: 'diagrams' | 'exports';
  name: string;
  meta: string;
  command: string;
  lines: Array<{ text: string; tone?: 'muted' | 'accent' | 'ok' | 'ink' }>;
}

const ROOM_FILES: RoomFileEntry[] = [
  {
    id: 'infra.d2',
    folder: 'diagrams',
    name: 'infra.d2',
    meta: '4.1 KB',
    command: '$ eunoia compile infra.d2 --target canvas',
    lines: [
      { text: 'parsing D2 source ... 42 nodes, 68 edges', tone: 'muted' },
      {
        text: 'reconciling AST -> native vector objects (diff: +6 -2)',
        tone: 'ink',
      },
      { text: 'layout 312 ms · snapshot compressed 12.4 KB', tone: 'ink' },
      {
        text: 'canvas updated — last valid view preserved on error',
        tone: 'ok',
      },
    ],
  },
  {
    id: 'board.snapshot',
    folder: 'diagrams',
    name: 'board.snapshot',
    meta: '12.4 KB',
    command: '$ eunoia inspect board.snapshot',
    lines: [
      { text: 'room: incident-room · engine: Yjs v13.6', tone: 'muted' },
      { text: 'vector shapes: 42 · connectors: 68 · freehand: 9', tone: 'ink' },
      { text: 'last checkpoint: 18s ago · PostgreSQL persisted', tone: 'ok' },
    ],
  },
  {
    id: 'presence.json',
    folder: 'diagrams',
    name: 'presence.json',
    meta: 'live',
    command: '$ eunoia peers --room incident-room',
    lines: [
      { text: '2 active editors connected via WebSocket', tone: 'muted' },
      {
        text: 'Anya (editing api-gateway) · cursor (640, 280) · 24 ms',
        tone: 'accent',
      },
      {
        text: 'Jonas (reviewing d2 panel) · cursor (1120, 410) · 31 ms',
        tone: 'ink',
      },
    ],
  },
  {
    id: 'service-map.svg',
    folder: 'exports',
    name: 'service-map.svg',
    meta: 'SVG',
    command: '$ eunoia export incident-room --format svg',
    lines: [
      { text: 'bounding box: 1640 x 980 · embedded fonts: Geist', tone: 'muted' },
      { text: 'wrote exports/service-map.svg (38.2 KB)', tone: 'ok' },
    ],
  },
  {
    id: 'notes.md',
    folder: 'exports',
    name: 'notes.md',
    meta: '2.0 KB',
    command: '$ cat exports/notes.md',
    lines: [
      { text: '# Incident 204 — Edge timeout mitigation', tone: 'ink' },
      {
        text: '1. Split gateway health checks from primary pool',
        tone: 'muted',
      },
      {
        text: '2. Verify D2 route diff before updating runbook diagram',
        tone: 'muted',
      },
    ],
  },
];

const HERO_SPECS = [
  { value: '60 FPS', label: 'Pan and zoom at 3,000+ shapes' },
  { value: '<50 ms', label: 'Peer sync via Yjs CRDTs' },
  { value: '3,000+', label: 'Native vector objects' },
  { value: '<500 ms', label: 'D2 compile and render' },
];

const ROOM_ACTIVITY = [
  {
    text: 'Anya moved api-gateway to edge',
    time: '2s',
    status: '#2458a6',
  },
  {
    text: 'Jonas compiled D2 · 42 nodes',
    time: '18s',
    status: '#217a59',
  },
  {
    text: 'Priya added incident note',
    time: '41s',
    status: '#94600b',
  },
  {
    text: 'Snapshot saved · 12.4 KB',
    time: '1m',
    status: '#68737d',
  },
];

const STACK_LAYERS = {
  authoring: [
    { name: 'D2', role: 'Declarative diagram compiler' },
    { name: 'Yjs', role: 'Conflict-free room state' },
    { name: 'Monaco', role: 'In-room source editor' },
  ],
  platform: [
    { name: 'Next.js', role: 'Canvas & workspace client' },
    { name: 'PostgreSQL', role: 'Versioned board snapshots' },
    { name: 'Redis', role: 'Presence & room pub/sub' },
    { name: 'Bun', role: 'Low-latency sync server' },
  ],
};

function EunoiaMark({ size = 28 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
    >
      <rect width="32" height="32" rx="6" fill="#2458a6" />
      <path
        d="M9 16H23M16 9V23M11 11L21 21M21 11L11 21"
        stroke="#FFFFFF"
        strokeWidth="2.25"
        strokeLinecap="round"
      />
    </svg>
  );
}

function FeatureSheet({
  sheet,
  tag,
  title,
  intro,
  icon,
  children,
  last = false,
}: {
  sheet: string;
  tag: string;
  title: string;
  intro: string;
  icon: ReactNode;
  children: ReactNode;
  last?: boolean;
}) {
  return (
    <article
      className={`eunoia-rail-item ${last ? 'eunoia-rail-item--last' : ''}`}
    >
      <div className="eunoia-rail-node" aria-hidden="true">
        {icon}
      </div>
      <p className="m-0 font-mono text-[12px] leading-4 text-[#68737d] tabular-nums">
        <span className="text-[#2458a6]">{sheet}</span> · {tag}
      </p>
      <h2 className="mt-2 text-[28px] font-medium leading-[1.15] tracking-[-0.025em] text-[#1d252d] sm:text-[36px]">
        {title}
      </h2>
      <p className="mt-3 max-w-[660px] text-[16px] leading-[1.6] text-[#535e68]">
        {intro}
      </p>
      <div className="mt-8">{children}</div>
    </article>
  );
}

function SyncSchematic() {
  return (
    <div className="rounded-[12px] border border-[#deded8] bg-[#fffefa] p-6 sm:p-8">
      <div className="flex flex-col items-stretch gap-4 sm:flex-row sm:items-center sm:justify-between sm:gap-0">
        {/* Peer A */}
        <div className="flex items-center gap-3 rounded-[8px] border border-[#deded8] bg-[#f7f6f2] px-4 py-3 sm:min-w-[192px]">
          <div className="grid size-9 shrink-0 place-items-center rounded-[6px] border border-[#b9c9df] bg-[#e8eef6] font-mono text-[12px] font-medium text-[#1d252d]">
            AK
          </div>
          <div className="min-w-0">
            <p className="m-0 text-[14px] font-medium leading-5 text-[#1d252d]">
              Anya
            </p>
            <p className="m-0 flex items-center gap-1.5 font-mono text-[12px] leading-4 text-[#535e68]">
              <span className="inline-block size-1.5 rounded-full bg-[#217a59]" />
              editing · live
            </p>
          </div>
        </div>

        {/* Construction connector */}
        <div
          className="hidden h-px flex-1 bg-[#b9c9df] sm:block"
          aria-hidden="true"
        />

        {/* Room hub */}
        <div className="flex items-center gap-3 rounded-[8px] border border-[#b9c9df] bg-[#e8eef6]/60 px-4 py-3 sm:min-w-[216px]">
          <EunoiaMark size={36} />
          <div className="min-w-0">
            <p className="m-0 font-mono text-[13px] font-medium leading-5 text-[#1d252d]">
              incident-room
            </p>
            <p className="m-0 font-mono text-[12px] leading-4 text-[#2458a6] tabular-nums">
              &lt;50 ms · Yjs CRDT
            </p>
          </div>
        </div>

        {/* Construction connector */}
        <div
          className="hidden h-px flex-1 bg-[#b9c9df] sm:block"
          aria-hidden="true"
        />

        {/* Peer B */}
        <div className="flex items-center gap-3 rounded-[8px] border border-[#deded8] bg-[#f7f6f2] px-4 py-3 sm:min-w-[192px]">
          <div className="grid size-9 shrink-0 place-items-center rounded-[6px] border border-[#deded8] bg-[#fffefa] font-mono text-[12px] font-medium text-[#1d252d]">
            JO
          </div>
          <div className="min-w-0">
            <p className="m-0 text-[14px] font-medium leading-5 text-[#1d252d]">
              Jonas
            </p>
            <p className="m-0 flex items-center gap-1.5 font-mono text-[12px] leading-4 text-[#535e68]">
              <span className="inline-block size-1.5 rounded-full bg-[#94600b]" />
              reviewing · cursor
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function ActivityLog() {
  return (
    <div className="overflow-hidden rounded-[12px] border border-[#deded8] bg-[#fffefa]">
      <div className="flex items-center justify-between border-b border-[#deded8] bg-[#f0efe9] px-4 py-2.5">
        <span className="font-mono text-[12px] text-[#535e68]">
          Room event log
        </span>
        <span className="font-mono text-[12px] text-[#68737d]">Yjs sync</span>
      </div>
      <ul className="m-0 list-none divide-y divide-[#deded8] p-0">
        {ROOM_ACTIVITY.map((item) => (
          <li
            key={item.text}
            className="flex min-h-[44px] items-center justify-between gap-3 px-4 py-2.5"
          >
            <span className="flex min-w-0 items-center gap-3 text-[14px] text-[#1d252d]">
              <span
                className="size-2 shrink-0 rounded-full"
                style={{ backgroundColor: item.status }}
                aria-hidden="true"
              />
              <span className="truncate">{item.text}</span>
            </span>
            <span className="shrink-0 font-mono text-[12px] text-[#68737d] tabular-nums">
              {item.time} ago
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function D2WorkspaceSpecimen() {
  const [selectedId, setSelectedId] = useState<string>('infra.d2');
  const activeFile =
    ROOM_FILES.find((f) => f.id === selectedId) ?? ROOM_FILES[0];
  const diagramFiles = ROOM_FILES.filter((f) => f.folder === 'diagrams');
  const exportFiles = ROOM_FILES.filter((f) => f.folder === 'exports');

  return (
    <div className="grid gap-4 lg:grid-cols-12">
      {/* File explorer */}
      <div
        role="tree"
        aria-label="Room files"
        className="rounded-[12px] border border-[#deded8] bg-[#fffefa] p-4 lg:col-span-5"
      >
        <div className="mb-3 flex items-center justify-between border-b border-[#deded8] pb-2.5">
          <span className="flex items-center gap-2 font-mono text-[12px] font-medium text-[#1d252d]">
            <FolderOpen size={16} strokeWidth={1.5} className="text-[#2458a6]" />
            incident-room
          </span>
          <span className="font-mono text-[12px] text-[#217a59]">synced</span>
        </div>

        <div className="space-y-3">
          <div>
            <p className="m-0 mb-1 flex items-center gap-2 px-2 py-1 font-mono text-[12px] text-[#68737d]">
              <Folder size={14} strokeWidth={1.5} />
              diagrams
            </p>
            <div className="space-y-0.5 pl-3">
              {diagramFiles.map((file) => {
                const isSelected = file.id === activeFile.id;
                return (
                  <button
                    key={file.id}
                    type="button"
                    role="treeitem"
                    aria-selected={isSelected}
                    onClick={() => setSelectedId(file.id)}
                    className={`flex h-8 w-full items-center justify-between rounded-[6px] px-2.5 text-left text-[13px] transition-colors ${
                      isSelected
                        ? 'bg-[#e8eef6] font-medium text-[#1d252d]'
                        : 'text-[#535e68] hover:bg-[#f0efe9]'
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <FileCode
                        size={16}
                        strokeWidth={1.5}
                        className={
                          isSelected ? 'text-[#2458a6]' : 'text-[#68737d]'
                        }
                      />
                      <span className="truncate font-mono">{file.name}</span>
                    </span>
                    <span className="shrink-0 font-mono text-[12px] text-[#68737d] tabular-nums">
                      {file.meta}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="m-0 mb-1 flex items-center gap-2 px-2 py-1 font-mono text-[12px] text-[#68737d]">
              <Folder size={14} strokeWidth={1.5} />
              exports
            </p>
            <div className="space-y-0.5 pl-3">
              {exportFiles.map((file) => {
                const isSelected = file.id === activeFile.id;
                return (
                  <button
                    key={file.id}
                    type="button"
                    role="treeitem"
                    aria-selected={isSelected}
                    onClick={() => setSelectedId(file.id)}
                    className={`flex h-8 w-full items-center justify-between rounded-[6px] px-2.5 text-left text-[13px] transition-colors ${
                      isSelected
                        ? 'bg-[#e8eef6] font-medium text-[#1d252d]'
                        : 'text-[#535e68] hover:bg-[#f0efe9]'
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <FileText
                        size={16}
                        strokeWidth={1.5}
                        className={
                          isSelected ? 'text-[#2458a6]' : 'text-[#68737d]'
                        }
                      />
                      <span className="truncate font-mono">{file.name}</span>
                    </span>
                    <span className="shrink-0 font-mono text-[12px] text-[#68737d] tabular-nums">
                      {file.meta}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Compiler & inspect output */}
      <div className="flex flex-col overflow-hidden rounded-[12px] border border-[#1d252d] bg-[#1d252d] text-[#f3f1eb] lg:col-span-7">
        <div className="flex items-center justify-between border-b border-[#343e47] bg-[#17212b] px-4 py-2.5">
          <span className="flex items-center gap-2 font-mono text-[12px] text-[#c0c7cc]">
            <Terminal size={14} strokeWidth={1.5} />
            {activeFile.name}
          </span>
          <span className="font-mono text-[12px] text-[#8fa1b2]">
            D2 compiler
          </span>
        </div>
        <div className="flex-1 space-y-2 p-5 font-mono text-[13px] leading-[1.6]">
          <p className="m-0 text-[#83a9dc]">{activeFile.command}</p>
          {activeFile.lines.map((line) => {
            const colorClass =
              line.tone === 'ok'
                ? 'text-[#78ad99]'
                : line.tone === 'accent'
                  ? 'text-[#83a9dc]'
                  : line.tone === 'muted'
                    ? 'text-[#9aa4ae]'
                    : 'text-[#f3f1eb]';
            return (
              <p key={line.text} className={`m-0 ${colorClass}`}>
                {line.tone === 'ok' ? '✓ ' : '  '}
                {line.text}
              </p>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function ArchitectureStack() {
  return (
    <div className="rounded-[12px] border border-[#deded8] bg-[#fffefa] p-6 sm:p-8">
      {/* Top hub */}
      <div className="flex flex-col items-start justify-between gap-4 border-b border-[#deded8] pb-6 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <EunoiaMark size={36} />
          <div>
            <p className="m-0 text-[15px] font-medium text-[#1d252d]">
              Eunoia workspace
            </p>
            <p className="m-0 font-mono text-[12px] text-[#535e68]">
              Infinite canvas · D2 AST reconciler · Yjs document
            </p>
          </div>
        </div>
        <Link
          href="/docs"
          className="inline-flex items-center gap-1.5 text-[14px] font-medium text-[#2458a6] no-underline hover:underline"
        >
          Read architecture docs
          <ArrowRight size={16} strokeWidth={1.5} />
        </Link>
      </div>

      {/* Authoring & Sync tier */}
      <div className="mt-6">
        <p className="m-0 mb-3 font-mono text-[12px] text-[#68737d]">
          Authoring and sync
        </p>
        <div className="grid gap-3 sm:grid-cols-3">
          {STACK_LAYERS.authoring.map((item) => (
            <div
              key={item.name}
              className="rounded-[8px] border border-[#b9c9df] bg-[#e8eef6]/40 px-4 py-3"
            >
              <p className="m-0 font-mono text-[14px] font-medium text-[#1d252d]">
                {item.name}
              </p>
              <p className="m-0 mt-1 text-[13px] text-[#535e68]">
                {item.role}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Construction line connector */}
      <div className="my-4 flex items-center gap-3" aria-hidden="true">
        <div className="h-px flex-1 bg-[#b9c9df]" />
        <span className="font-mono text-[11px] text-[#68737d]">
          WebSocket + snapshot storage
        </span>
        <div className="h-px flex-1 bg-[#b9c9df]" />
      </div>

      {/* Platform tier */}
      <div>
        <p className="m-0 mb-3 font-mono text-[12px] text-[#68737d]">
          Platform and persistence
        </p>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {STACK_LAYERS.platform.map((item) => (
            <div
              key={item.name}
              className="rounded-[8px] border border-[#deded8] bg-[#f7f6f2] px-4 py-3"
            >
              <p className="m-0 font-mono text-[14px] font-medium text-[#1d252d]">
                {item.name}
              </p>
              <p className="m-0 mt-1 text-[13px] text-[#535e68]">
                {item.role}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function LandingPage() {
  const [menuOpen, setMenuOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const dismissOutside = (event: PointerEvent | FocusEvent) => {
      if (
        event.target instanceof Node &&
        !headerRef.current?.contains(event.target)
      ) {
        setMenuOpen(false);
      }
    };
    const dismissOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
        toggleRef.current?.focus();
      }
    };
    const desktop = window.matchMedia('(min-width: 801px)');
    const dismiss = () => setMenuOpen(false);
    desktop.addEventListener('change', dismiss);
    document.addEventListener('pointerdown', dismissOutside);
    document.addEventListener('focusin', dismissOutside);
    document.addEventListener('keydown', dismissOnEscape);
    return () => {
      desktop.removeEventListener('change', dismiss);
      document.removeEventListener('pointerdown', dismissOutside);
      document.removeEventListener('focusin', dismissOutside);
      document.removeEventListener('keydown', dismissOnEscape);
    };
  }, [menuOpen]);

  return (
    <div className="eunoia-landing">
      {/* Header */}
      <header ref={headerRef} className="eunoia-header">
        <div className="eunoia-header__inner">
          <Link className="eunoia-logo" href="#top">
            <EunoiaMark size={28} />
            <span>Eunoia</span>
          </Link>

          <nav
            id="landing-navigation"
            className={`eunoia-nav ${menuOpen ? 'eunoia-nav--open' : ''}`}
            aria-label="Main navigation"
          >
            <Link href="/workspaces">Workspaces</Link>
            <Link href="/status">Status</Link>
            <Link href="/docs">Docs</Link>
            <a
              className="mobile-only-link"
              href="https://github.com/lavya30/Eunoia"
              target="_blank"
              rel="noopener noreferrer"
            >
              GitHub
            </a>
            <Link className="mobile-only-link" href="/login">
              Sign in
            </Link>
            <Link className="mobile-only-link" href="/dashboard">
              My boards
            </Link>
          </nav>

          <div className="eunoia-actions">
            <a
              className="eunoia-nav-link"
              href="https://github.com/lavya30/Eunoia"
              target="_blank"
              rel="noopener noreferrer"
            >
              <Github size={16} strokeWidth={1.5} />
              Open source
            </a>
            <Link className="eunoia-nav-link" href="/login">
              Sign in
            </Link>
            <Link
              className="eunoia-btn eunoia-btn--compact eunoia-btn--primary"
              href="/dashboard"
            >
              My boards
            </Link>
            <button
              ref={toggleRef}
              type="button"
              aria-controls="landing-navigation"
              className="eunoia-mobile-menu"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label="Toggle navigation"
              aria-expanded={menuOpen}
            >
              {menuOpen ? (
                <X size={18} strokeWidth={1.5} />
              ) : (
                <Menu size={18} strokeWidth={1.5} />
              )}
            </button>
          </div>
        </div>
      </header>

      <main id="top">
        {/* Hero */}
        <section className="mx-auto max-w-[1120px] px-5 pt-12 pb-16 sm:px-8 sm:pt-16 sm:pb-20">
          <div className="max-w-[760px]">
            <Link
              href="/docs"
              className="inline-flex items-center gap-2 font-mono text-[13px] text-[#535e68] no-underline transition-colors hover:text-[#2458a6]"
            >
              <span
                className="size-1.5 bg-[#2458a6]"
                aria-hidden="true"
              />
              Open source · D2 native · Sub-50 ms Yjs sync
              <ArrowRight size={14} strokeWidth={1.5} />
            </Link>

            <h1 className="mt-4 text-[36px] font-medium leading-[1.06] tracking-[-0.03em] text-[#1d252d] sm:text-[56px]">
              Map system architecture together, in one shared whiteboard
            </h1>

            <p className="mt-5 max-w-[580px] text-[18px] leading-[1.55] text-[#535e68]">
              Sketch freehand on an infinite canvas, compile D2 source into
              editable vector shapes, and sync rooms in real time.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link className="eunoia-btn eunoia-btn--primary" href="/board">
                Open a room
                <ArrowRight size={16} strokeWidth={1.5} />
              </Link>
              <a
                href="https://github.com/lavya30/Eunoia"
                target="_blank"
                rel="noopener noreferrer"
                className="eunoia-btn eunoia-btn--secondary"
              >
                <Github size={16} strokeWidth={1.5} />
                Star on GitHub
              </a>
            </div>
          </div>

          {/* Main product stage */}
          <div className="eunoia-stage mt-12 overflow-hidden">
            <div className="flex h-9 items-center justify-between border-b border-[#deded8] bg-[#f0efe9] px-4">
              <span className="flex items-center gap-2 font-mono text-[12px] text-[#1d252d]">
                <span
                  className="size-2 rounded-[2px] bg-[#2458a6]"
                  aria-hidden="true"
                />
                incident-room.d2
              </span>
              <span className="flex items-center gap-4 font-mono text-[12px] text-[#68737d] tabular-nums">
                <span className="inline-flex items-center gap-1.5 text-[#217a59]">
                  <Check size={14} strokeWidth={1.5} />
                  Synced
                </span>
                <span>100%</span>
              </span>
            </div>
            <div className="bg-[#fffefa] p-1">
              <Image
                src="/images/editor_playground.png"
                width={1750}
                height={1034}
                priority
                alt="Eunoia architecture whiteboard showing a system diagram alongside the D2 source panel"
                className="block h-auto w-full rounded-[8px]"
              />
            </div>
          </div>

          {/* Specification strip */}
          <div className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-[12px] border border-[#deded8] bg-[#deded8] lg:grid-cols-4">
            {HERO_SPECS.map((spec) => (
              <div key={spec.label} className="bg-[#fffefa] p-5">
                <p className="m-0 text-[28px] font-medium leading-none tracking-[-0.02em] text-[#1d252d] tabular-nums">
                  {spec.value}
                </p>
                <p className="m-0 mt-2 text-[13px] leading-5 text-[#535e68]">
                  {spec.label}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Core thesis */}
        <section className="border-y border-[#deded8] bg-[#f0efe9]">
          <div className="mx-auto grid max-w-[1120px] gap-8 px-5 py-16 sm:px-8 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7">
              <p className="m-0 font-mono text-[12px] text-[#2458a6]">
                00 · Canvas and D2
              </p>
              <h2 className="mt-2 text-[28px] font-medium leading-[1.15] tracking-[-0.025em] text-[#1d252d] sm:text-[36px]">
                Start with a room. Keep the system in view.
              </h2>
              <p className="mt-3 max-w-[540px] text-[16px] leading-[1.6] text-[#535e68]">
                D2 source compiles directly into native vector objects you can
                select, move, and annotate—not static images.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 lg:col-span-5 lg:justify-end">
              <Link className="eunoia-btn eunoia-btn--primary" href="/board">
                Open a room
              </Link>
              <Link
                className="eunoia-btn eunoia-btn--secondary"
                href="/docs#d2-syntax"
              >
                D2 syntax guide
              </Link>
            </div>
          </div>
        </section>

        {/* Feature steps */}
        <section
          id="resources"
          className="mx-auto max-w-[1120px] px-5 py-20 sm:px-8"
        >
          <FeatureSheet
            sheet="01"
            tag="Open source"
            title="Sketch the system"
            intro="Start loose, then give each idea a place. The infinite canvas keeps architecture decisions visible as the system grows."
            icon={<PenTool size={18} strokeWidth={1.5} />}
          >
            <div className="grid gap-4 sm:grid-cols-3">
              {[
                {
                  icon: <PenTool size={18} strokeWidth={1.5} />,
                  title: 'Draw freely',
                  text: 'Get the first thought down quickly.',
                },
                {
                  icon: <Layers size={18} strokeWidth={1.5} />,
                  title: 'Reusable patterns',
                  text: 'Keep trusted system shapes close.',
                },
                {
                  icon: <Shapes size={18} strokeWidth={1.5} />,
                  title: 'Native objects',
                  text: 'Select, move, and refine every part.',
                },
              ].map((card) => (
                <div
                  key={card.title}
                  className="rounded-[12px] border border-[#deded8] bg-[#fffefa] p-6"
                >
                  <div className="mb-3 text-[#535e68]" aria-hidden="true">
                    {card.icon}
                  </div>
                  <h3 className="m-0 text-[16px] font-medium leading-6 text-[#1d252d]">
                    {card.title}
                  </h3>
                  <p className="m-0 mt-1.5 text-[14px] leading-[1.5] text-[#535e68]">
                    {card.text}
                  </p>
                </div>
              ))}
            </div>
          </FeatureSheet>

          <FeatureSheet
            sheet="02"
            tag="Shared rooms"
            title="Think together"
            intro="Bring the team into one room, follow the same system map, and continue the conversation from the work itself."
            icon={<Users size={18} strokeWidth={1.5} />}
          >
            <div className="space-y-4">
              <SyncSchematic />
              <div className="grid gap-4 md:grid-cols-12">
                <div className="flex flex-col justify-between rounded-[12px] border border-[#deded8] bg-[#fffefa] p-6 md:col-span-5">
                  <div>
                    <div className="mb-3 text-[#535e68]" aria-hidden="true">
                      <Link2 size={18} strokeWidth={1.5} />
                    </div>
                    <h3 className="m-0 text-[16px] font-medium leading-6 text-[#1d252d]">
                      Room links
                    </h3>
                    <p className="m-0 mt-1.5 text-[14px] leading-[1.6] text-[#535e68]">
                      Invite collaborators to the live canvas. Presence,
                      cursors, and undo stay per-user.
                    </p>
                  </div>
                  <p className="m-0 mt-6 font-mono text-[12px] text-[#68737d]">
                    Per-client undo stack · WebSocket CRDT
                  </p>
                </div>
                <div className="md:col-span-7">
                  <ActivityLog />
                </div>
              </div>
            </div>
          </FeatureSheet>

          <FeatureSheet
            sheet="03"
            tag="Engineering canvases"
            title="Map the moving parts"
            intro="Architecture sessions, service maps, incident response, technical planning, and the systems behind them."
            icon={<Compass size={18} strokeWidth={1.5} />}
          >
            <div className="grid gap-4 sm:grid-cols-3">
              {[
                {
                  title: 'Service map',
                  text: 'Make dependencies and boundaries easier to see.',
                  href: '/docs#quickstart',
                },
                {
                  title: 'D2 diagram',
                  text: 'Turn declarative structure into editable canvas objects.',
                  href: '/docs#d2-syntax',
                },
                {
                  title: 'Incident room',
                  text: 'Keep the live problem, owners, and next actions in one place.',
                  href: '/docs#shortcuts-table',
                },
              ].map((card) => (
                <Link
                  key={card.title}
                  href={card.href}
                  className="group flex flex-col rounded-[12px] border border-[#deded8] bg-[#fffefa] p-6 no-underline transition-colors hover:border-[#b9c9df] hover:bg-[#f0efe9]/50"
                >
                  <h3 className="m-0 text-[16px] font-medium leading-6 text-[#1d252d]">
                    {card.title}
                  </h3>
                  <p className="m-0 mt-1.5 text-[14px] leading-[1.5] text-[#535e68]">
                    {card.text}
                  </p>
                  <span className="mt-6 inline-flex items-center gap-1.5 text-[14px] font-medium text-[#2458a6]">
                    Read guide
                    <ArrowRight size={16} strokeWidth={1.5} />
                  </span>
                </Link>
              ))}
            </div>
          </FeatureSheet>

          <FeatureSheet
            sheet="04"
            tag="Inside the canvas"
            title="D2, in the room"
            intro="Write diagram source beside the canvas and compile a clear structural view without breaking the thinking flow."
            icon={<Code2 size={18} strokeWidth={1.5} />}
          >
            <div className="space-y-4">
              <D2WorkspaceSpecimen />
              <div className="grid gap-4 sm:grid-cols-2">
                {[
                  {
                    icon: <Code2 size={18} strokeWidth={1.5} />,
                    title: 'Code to canvas',
                    text: 'Build diagrams from D2 source, then edit the pieces.',
                  },
                  {
                    icon: <ShieldCheck size={18} strokeWidth={1.5} />,
                    title: 'Safe compile feedback',
                    text: 'Keep the last valid system view while you work.',
                  },
                ].map((card) => (
                  <div
                    key={card.title}
                    className="rounded-[12px] border border-[#deded8] bg-[#fffefa] p-6"
                  >
                    <div className="mb-3 text-[#535e68]" aria-hidden="true">
                      {card.icon}
                    </div>
                    <h3 className="m-0 text-[16px] font-medium leading-6 text-[#1d252d]">
                      {card.title}
                    </h3>
                    <p className="m-0 mt-1.5 text-[14px] leading-[1.5] text-[#535e68]">
                      {card.text}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </FeatureSheet>

          <FeatureSheet
            sheet="05"
            tag="No busywork"
            title="A clearer way to explain a system"
            intro="Use visual thinking for the parts that need a room: questions, relationships, trade-offs, and what comes next."
            icon={<Layout size={18} strokeWidth={1.5} />}
            last
          >
            <div className="grid gap-4 sm:grid-cols-2">
              {[
                {
                  icon: <Layout size={18} strokeWidth={1.5} />,
                  title: 'Canvas-first',
                  text: 'Keep tools available without covering the work.',
                },
                {
                  icon: <Download size={18} strokeWidth={1.5} />,
                  title: 'Export-ready',
                  text: 'Carry the shared understanding into the next conversation.',
                },
              ].map((card) => (
                <div
                  key={card.title}
                  className="rounded-[12px] border border-[#deded8] bg-[#fffefa] p-6"
                >
                  <div className="mb-3 text-[#535e68]" aria-hidden="true">
                    {card.icon}
                  </div>
                  <h3 className="m-0 text-[16px] font-medium leading-6 text-[#1d252d]">
                    {card.title}
                  </h3>
                  <p className="m-0 mt-1.5 text-[14px] leading-[1.5] text-[#535e68]">
                    {card.text}
                  </p>
                </div>
              ))}
            </div>
          </FeatureSheet>
        </section>

        {/* Architecture stack */}
        <section className="border-t border-[#deded8] bg-[#f0efe9]/60 py-20">
          <div className="mx-auto max-w-[1120px] px-5 sm:px-8">
            <div className="max-w-[640px]">
              <p className="m-0 font-mono text-[12px] text-[#2458a6]">
                Open plumbing
              </p>
              <h2 className="mt-2 text-[28px] font-medium leading-[1.15] tracking-[-0.025em] text-[#1d252d] sm:text-[36px]">
                Every layer inspectable
              </h2>
              <p className="mt-3 text-[16px] leading-[1.6] text-[#535e68]">
                Declarative diagrams, CRDT sync, and real persistence—built on
                open components you can read and self-host.
              </p>
            </div>

            <div className="mt-10">
              <ArchitectureStack />
            </div>
          </div>
        </section>

        {/* Callout */}
        <section className="border-y border-[#deded8] bg-[#fffefa] py-16">
          <div className="mx-auto flex max-w-[1120px] flex-col gap-6 px-5 sm:px-8 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="m-0 text-[28px] font-medium leading-[1.15] tracking-[-0.025em] text-[#1d252d] sm:text-[36px]">
                Architecture whiteboard
              </h2>
              <p className="m-0 mt-2 text-[16px] leading-[1.6] text-[#535e68]">
                Open a blank room or start from D2 source. Keep the context, not
                just the screenshot.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link className="eunoia-btn eunoia-btn--primary" href="/board">
                Open a room
                <ArrowRight size={16} strokeWidth={1.5} />
              </Link>
              <Link
                className="eunoia-btn eunoia-btn--secondary"
                href="/docs#d2-syntax"
              >
                D2 syntax guide
              </Link>
            </div>
          </div>
        </section>

        {/* Principles / Shared clarity */}
        <section
          id="teams"
          className="mx-auto max-w-[1120px] px-5 py-20 sm:px-8"
        >
          <div className="max-w-[620px]">
            <h2 className="m-0 text-[28px] font-medium leading-[1.15] tracking-[-0.025em] text-[#1d252d] sm:text-[36px]">
              Designed for shared clarity
            </h2>
            <p className="m-0 mt-3 text-[16px] leading-[1.6] text-[#535e68]">
              Make the working state of a technical conversation easier to
              follow.
            </p>
          </div>

          <div className="mt-10 grid gap-4 sm:grid-cols-3">
            {[
              {
                title: 'Keep the room human',
                meta: 'Canvas before ceremony',
                text: 'Sketch first, then add structure where the discussion needs it.',
              },
              {
                title: 'Keep state visible',
                meta: 'Connected, compiling, saved',
                text: 'Clear feedback helps the team understand what changed and what remains safe.',
              },
              {
                title: 'Keep outputs useful',
                meta: 'PNG, SVG, JSON',
                text: 'Take the board into documentation, planning, and the next decision.',
              },
            ].map((item) => (
              <article
                key={item.title}
                className="rounded-[12px] border border-[#deded8] bg-[#fffefa] p-6"
              >
                <p className="m-0 font-mono text-[12px] text-[#68737d]">
                  {item.meta}
                </p>
                <h3 className="m-0 mt-2 text-[16px] font-medium leading-6 text-[#1d252d]">
                  {item.title}
                </h3>
                <p className="m-0 mt-2 text-[14px] leading-[1.6] text-[#535e68]">
                  {item.text}
                </p>
              </article>
            ))}
          </div>
        </section>

        {/* Workspace options */}
        <section
          id="workflows"
          className="border-t border-[#deded8] bg-[#f0efe9] py-20"
        >
          <div className="mx-auto max-w-[1120px] px-5 sm:px-8">
            <h2 className="m-0 text-[28px] font-medium leading-[1.15] tracking-[-0.025em] text-[#1d252d] sm:text-[36px]">
              Choose your canvas
            </h2>

            <div className="mt-10 grid gap-6 md:grid-cols-2">
              <article className="flex flex-col justify-between rounded-[12px] border border-[#deded8] bg-[#fffefa] p-8">
                <div>
                  <span className="font-mono text-[12px] text-[#68737d]">
                    Community
                  </span>
                  <h3 className="m-0 mt-2 text-[24px] font-medium leading-[1.2] tracking-[-0.02em] text-[#1d252d]">
                    Draw and map systems in the open
                  </h3>
                  <p className="m-0 mt-3 text-[15px] leading-[1.6] text-[#535e68]">
                    Start with a flexible architecture canvas for spatial
                    thinking, clear diagrams, and local workflows.
                  </p>
                </div>
                <div className="mt-8">
                  <Link
                    className="eunoia-btn eunoia-btn--secondary"
                    href="/docs#community"
                  >
                    Explore community
                  </Link>
                </div>
              </article>

              <article className="flex flex-col justify-between rounded-[12px] border border-[#b9c9df] border-t-2 border-t-[#2458a6] bg-[#fffefa] p-8">
                <div>
                  <span className="font-mono text-[12px] text-[#2458a6]">
                    Workspace
                  </span>
                  <h3 className="m-0 mt-2 text-[24px] font-medium leading-[1.2] tracking-[-0.02em] text-[#1d252d]">
                    Give every team conversation a home
                  </h3>
                  <p className="m-0 mt-3 text-[15px] leading-[1.6] text-[#535e68]">
                    Bring rooms, team presence, D2 source, managed history, and
                    dependable exports into the same shared space.
                  </p>
                </div>
                <div className="mt-8">
                  <Link
                    className="eunoia-btn eunoia-btn--primary"
                    href="/workspaces"
                  >
                    Open workspace
                  </Link>
                </div>
              </article>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-[#deded8] bg-[#f7f6f2]">
        <div className="mx-auto flex max-w-[1120px] flex-wrap items-center justify-between gap-6 px-5 py-8 sm:px-8">
          <div className="flex items-center gap-3">
            <EunoiaMark size={24} />
            <span className="text-[14px] font-medium text-[#1d252d]">
              Eunoia
            </span>
            <span className="text-[13px] text-[#68737d]">
              Architecture whiteboard
            </span>
          </div>
          <nav
            aria-label="Footer"
            className="flex flex-wrap items-center gap-6 text-[13px]"
          >
            <Link
              href="/docs"
              className="text-[#535e68] no-underline transition-colors hover:text-[#1d252d]"
            >
              Docs
            </Link>
            <Link
              href="/board"
              className="text-[#535e68] no-underline transition-colors hover:text-[#1d252d]"
            >
              Board
            </Link>
            <Link
              href="/workspaces"
              className="text-[#535e68] no-underline transition-colors hover:text-[#1d252d]"
            >
              Workspaces
            </Link>
            <Link
              href="/status"
              className="text-[#535e68] no-underline transition-colors hover:text-[#1d252d]"
            >
              Status
            </Link>
            <Link
              href="/settings"
              className="text-[#535e68] no-underline transition-colors hover:text-[#1d252d]"
            >
              Settings
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}

export default LandingPage;
