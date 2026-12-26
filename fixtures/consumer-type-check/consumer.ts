// Fixture: verify the published package's types resolve for a real consumer.
// run.sh `npm pack`s the built library and extracts the tarball into a local
// node_modules/@lifekit-hq/ui, so this file compiles (skipLibCheck: false)
// against the ACTUAL packed artifact through real package resolution —
// package.json exports and files filtering included (issue #13).
//
// Whole-surface sweep: with skipLibCheck:false, importing the entire public
// API pulls every declaration of the emitted types rollup into the program —
// any type the rollup references but drops (the #9 bug class) fails the build.
// Peer deps (@angular/*) resolve from the repo's own node_modules — the
// consumer-provides-peers contract. Ambient @types do NOT: tsconfig.json sets
// `types: []`, so the repo's devDependency @types (node, vitest, …)
// are invisible here and any ambient namespace the rollup leans on without
// declaring fails with TS2503 (issue #15).
import type {
  AlertItemComponent,
  AreaChartComponent,
  AsyncStatus,
  ButtonComponent,
  Maybe,
  Nullable,
  WhatsNewConfig,
  WhatsNewData,
} from '@lifekit-hq/ui';
import * as api from '@lifekit-hq/ui';

// Nullable<T> must be T | null
const a: Nullable<string> = null;
const b: Nullable<number> = 42;

// Maybe<T> must be T | null | undefined
const c: Maybe<string> = undefined;
const d: Maybe<boolean> = true;

// AsyncStatus must be the union literal
const e: AsyncStatus = 'idle';
const f: AsyncStatus = 'loading';
const g: AsyncStatus = 'error';

// Public component inputs that appear in the rollup must resolve
declare const btn: ButtonComponent;
declare const alertItem: AlertItemComponent;

// These resolve through the exported Nullable — if types were dropped they'd be 'any'
const icon: Nullable<string> = btn.icon();
const badgeLabel: Nullable<string> = alertItem.badgeLabel();

// cmn-area-chart's `stacked` must reach consumers as a real boolean input —
// finance-sentry monkey-patched node_modules to get one (issue #23).
declare const areaChart: AreaChartComponent;
const stacked: boolean = areaChart.stacked();

// What's new (#268): the config, the data shape, the menu item and the service reach consumers typed.
const whatsNewConfig: WhatsNewConfig = {version: '1.0.0', includeOwnerNotes: () => true};
const whatsNewData: WhatsNewData = {
  versions: [{version: '1.0.0', date: null, notes: [], changes: []}],
};
const whatsNewItem: boolean | undefined = api.whatsNewMenuItem(true).dot;
declare const whatsNew: api.CmnWhatsNewService;
const unread: boolean = whatsNew.hasUnread();
const whatsNewStatus: api.AsyncStateStatus = whatsNew.status();

// The resolved theme reaches apps from AppearanceService, so a canvas chart repaints on it with no
// ThemeService import (the theme-service drift rule): always light or dark, never system.
declare const appearance: api.AppearanceService;
const resolvedTheme: 'light' | 'dark' = appearance.resolvedTheme();

// Silence "unused variable" without removing the checks
void [api, a, b, c, d, e, f, g, icon, badgeLabel, stacked];
void [whatsNewConfig, whatsNewData, whatsNewItem, unread, whatsNewStatus];
void resolvedTheme;
