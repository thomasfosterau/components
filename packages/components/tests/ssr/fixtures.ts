/**
 * Props for the SSR sweep: the least each exported component needs to render
 * on the server. Every exported component needs an entry, so a new one is
 * checked on purpose.
 */

import { createRawSnippet } from 'svelte';
import { createConsent, setConsent } from '../../src/lib/feedback/consent.svelte.ts';
import { createNavigationProgress } from '../../src/lib/feedback/navigation-progress.svelte.ts';
import { createLeaveGuard } from '../../src/lib/forms/leave-guard.svelte.ts';
import { createHotkeyRegistry } from '../../src/lib/hotkeys/context.svelte.ts';
import { createTipStore } from '../../src/lib/tips/tip-store.svelte.ts';
import { thingForm } from '../forms/fixtures/entity-form-definitions.ts';

export type Fixture =
  | { readonly props: Record<string, unknown> }
  /** Runs during component init, so it may call `setContext`; returns the props. */
  | { readonly setup: () => Record<string, unknown> }
  /** Why the component can't render on its own (it needs a parent component). */
  | { readonly skip: string };

/** One snippet for every snippet prop; arguments are ignored. */
const s = createRawSnippet(() => ({ render: () => '<span>x</span>' }));

const option = { value: 'a', label: 'A' };
const tab = { id: 'a', title: 'A' };
const credit = { name: 'Ada Lovelace' };
type Row = { readonly id: string; readonly kg: number };
const row: Row = { id: 'a', kg: 1 };
const column = { key: 'id', header: 'Id', value: (r: Row) => r.id };
const tip = { id: 'tip', title: 'Tip' };

const none = { props: {} };
const children = { props: { children: s } };
const labelled = { props: { label: 'Label', children: s } };
const titled = { props: { title: 'Title', children: s } };
const linked = { props: { href: '/a', children: s } };
const choices = { props: { legend: 'Legend', label: 'Label', options: [option] } };
const date = { props: { value: '2024-03-02T00:00:00Z' } };
const hotkeys = (props: Record<string, unknown> = {}) => ({
  setup: () => {
    createHotkeyRegistry({ isAdmin: () => false });
    return props;
  },
});

export const fixtures: Record<string, Fixture> = {
  // ui
  ActionChip: children,
  Accordion: children,
  AccordionItem: { skip: 'reads its Accordion' },
  Alert: children,
  AvatarGroup: labelled,
  Badge: children,
  Button: children,
  DirectionProvider: { props: { dir: 'rtl', children: s } },
  Card: children,
  ChipGroup: labelled,
  ContextMenu: { props: { label: 'Label', trigger: s, children: s } },
  Disclosure: titled,
  ExternalLink: linked,
  FloatingPanel: titled,
  FloatingActionButton: { props: { label: 'Label', icon: s } },
  Heading: { props: { level: 2, children: 'Heading' } },
  ExpandableText: children,
  IconButton: { props: { label: 'Label', icon: s } },
  Indicator: { props: { item: s, children: s } },
  LanguageSwitcher: { props: { locales: ['en', 'fr'], current: 'en' } },
  Link: linked,
  LinkButton: linked,
  LinkPreview: { props: { trigger: s, children: s } },
  Menu: labelled,
  MenuGroup: labelled,
  MenuItem: children,
  Menubar: labelled,
  MenubarMenu: { skip: 'reads its Menubar' },
  Popover: { props: { trigger: s, children: s } },
  SplitButton: { props: { children: s, menu: s } },
  Swap: { props: { off: s, on: s } },
  ToolbarButton: children,
  ToolbarLink: linked,
  Tooltip: { props: { content: 'Tip', children: s } },
  TooltipProvider: children,
  VisuallyHidden: children,
  // feedback
  ConsentBanner: {
    setup: () => {
      setConsent(createConsent({ categories: [{ id: 'analytics', label: 'Analytics' }] }));
      return { children: s };
    },
  },
  ConsentSettings: {
    props: { consent: createConsent({ categories: [{ id: 'analytics', label: 'Analytics' }] }) },
  },
  DialogHost: children,
  LoadingBoundary: { props: { state: 'ready', children: s } },
  NavigationProgress: { props: { progress: createNavigationProgress() } },
  SegmentBar: { props: { label: 'Seats', segments: [{ label: 'A', fraction: 1 }] } },
  Stats: children,
  Toaster: children,
  // layout
  BottomNavItem: { props: { href: '/a', label: 'Label', icon: s } },
  Cluster: children,
  DashboardGrid: {
    props: {
      tiles: [{ id: 'a', title: 'A', content: s }],
      layout: [{ id: 'a', x: 0, y: 0, w: 1, h: 1 }],
    },
  },
  DetailLayout: { props: { header: s, body: s } },
  Footer: children,
  Grid: children,
  HStack: children,
  Hero: { props: { title: 'Title' } },
  ListDetailLayout: { props: { list: s, detail: s, showDetail: false, backHref: '/' } },
  Main: children,
  Navbar: { props: { start: s } },
  NavigationRail: { props: { destinations: [{ href: '/a', label: 'A', icon: s }] } },
  NavigationStack: children,
  PageHeader: { props: { title: 'Title' } },
  ScrollRegion: labelled,
  Section: titled,
  StackPage: titled,
  Splitter: { props: { start: s, end: s } },
  SupportingPane: { props: { title: 'Title', children: s, supporting: s } },
  TabCard: { props: { tab } },
  TabOverview: { props: { tabs: [tab], current: 'a', children: s } },
  TabSwitcherBar: {
    props: { tabs: [tab], current: 'a', onswitch: () => {}, onoverview: () => {} },
  },
  VStack: children,
  // fields
  CheckboxGroup: choices,
  ColorSwatchGroup: { props: { label: 'Label', swatches: [{ value: '#3a7d44', label: 'Moss' }] } },
  Editable: { props: { label: 'Label', value: 'Text', onSubmit: async (next: string) => next } },
  FieldErrors: { props: { errors: ['Required'] } },
  Fieldset: { props: { legend: 'Legend', children: s } },
  FormField: labelled,
  ImageCropper: { props: { src: '/a.png', label: 'Label' } },
  Listbox: { props: { label: 'Label', options: ['A'] } },
  MaskedInput: { props: { label: 'Label', mask: 'auMobile' } },
  MultiSelect: choices,
  RadioGroup: choices,
  Select: choices,
  TransferList: choices,
  // forms
  EntityForm: { props: { definition: thingForm, mode: 'create' } },
  ErrorSummary: { props: { errors: [{ fieldId: 'a', message: 'Required' }] } },
  Form: children,
  LeaveGuardDialog: { setup: () => ({ guard: createLeaveGuard({ dirty: () => false }) }) },
  // data
  ChatBubble: { props: { author: 'Ada', children: s } },
  DataGrid: { props: { label: 'Label', rows: [row], columns: [column], rowKey: (r: Row) => r.id } },
  DescriptionList: children,
  DiffView: { props: { before: 'a', after: 'b' } },
  ItemList: { props: { items: [row], getKey: (r: Row) => r.id, item: s } },
  ListGroup: children,
  ListRow: { props: { headline: 'Headline' } },
  MessageThread: labelled,
  PullToRefresh: { props: { onRefresh: async () => {}, children: s } },
  PivotTable: {
    props: {
      caption: 'Caption',
      data: [row],
      config: { rows: ['id'], columns: [], values: [{ field: 'kg', agg: 'sum' }] },
      fields: [
        { name: 'id', label: 'Id' },
        { name: 'kg', label: 'kg' },
      ],
    },
  },
  SwipeActions: children,
  SwipeGroup: children,
  Table: {
    props: { caption: 'Caption', rows: [row], columns: [column], rowKey: (r: Row) => r.id },
  },
  TaskList: {
    props: {
      sections: [{ title: 'Section', tasks: [{ id: 'a', title: 'A', status: 'completed' }] }],
    },
  },
  TaskListItem: { props: { title: 'Task', status: 'completed' } },
  TreeList: { props: { title: 'Title' } },
  VirtualList: { props: { label: 'Label', items: [row], key: (r: Row) => r.id, row: s } },
  VirtualTable: {
    props: { label: 'Label', items: [row], key: (r: Row) => r.id, head: s, row: s, columns: 1 },
  },
  // infobox, formatting, links, media
  InfoboxSection: children,
  DateTime: date,
  Duration: { props: { value: { hours: 2 } } },
  FormatList: { props: { items: ['a', 'b'], children: s } },
  RelativeTime: date,
  Year: date,
  Highlight: { props: { text: 'Some text', query: 'text' } },
  ContextLinks: { props: { links: [{ href: '/a', label: 'A' }] } },
  Figure: children,
  Carousel: { props: { label: 'Label', items: ['a'], slide: s } },
  ImageCompare: { props: { before: s, after: s } },
  // hotkeys
  HotkeyBadge: { props: { trigger: '$mod+k' } },
  HotkeyEditor: hotkeys(),
  HotkeyHelpDialog: hotkeys(),
  HotkeyProvider: hotkeys({ children: s }),
  // citations
  Citation: { props: { citation: { id: 'a', kind: 'book', title: 'Title' } } },
  CreditList: { props: { credits: [credit] } },
  Footnote: { props: { id: 'a', content: 'Note' } },
  BookCitation: { props: { book: { title: 'Title', authors: [credit] } } },
  ChapterCitation: { props: { chapter: { title: 'Title', authors: [credit] } } },
  ScholarlyArticleCitation: { props: { article: { title: 'Title', authors: [credit] } } },
  ThesisCitation: { props: { thesis: { title: 'Title', authors: [credit] } } },
  ReportCitation: { props: { report: { title: 'Title', authors: [credit] } } },
  Publisher: { props: { publisher: { name: 'Publisher' } } },
  // canvas, charts, tips, seo
  VectorCanvas: {
    props: {
      doc: {
        version: 1,
        metadata: {},
        viewport: { offsetX: 0, offsetY: 0, zoom: 1 },
        grid: { visible: false, size: 10, snap: false, color: '#ccc' },
        elements: [],
      },
    },
  },
  Chart: {
    props: {
      title: 'Title',
      series: [{ key: 'a', label: 'A', points: [{ label: 'x', value: 1 }] }],
    },
  },
  PopoverTip: { props: { config: tip, store: createTipStore(), children: s } },
  Tour: {
    props: { config: tip, store: createTipStore(), steps: [{ id: 'a', title: 'A' }], children: s },
  },
  TourAnchor: { skip: 'reads its Tour' },
  Head: { props: { title: 'Title' } },
  // render with no props
  AngleSlider: none,
  AppShell: none,
  AudioPlayer: none,
  AuthCard: none,
  Autocomplete: none,
  Avatar: none,
  BackToTop: none,
  BottomNav: none,
  BottomSheet: none,
  Breadcrumbs: none,
  ButtonGroup: none,
  ByteSize: none,
  Calendar: none,
  Cascader: none,
  Checkbox: none,
  Chip: none,
  CodeBlock: none,
  ColorPicker: none,
  Combobox: none,
  CommandPalette: none,
  ConfirmButton: none,
  ConfirmDialog: none,
  ContextualHelp: none,
  CopyButton: none,
  Countdown: none,
  DOILink: none,
  DateField: none,
  DateInput: none,
  DatePicker: none,
  DateRangePicker: none,
  DateWheel: none,
  DescriptionRow: none,
  Dialog: none,
  DiffText: none,
  Divider: none,
  Drawer: none,
  DropdownMenu: none,
  Dropzone: none,
  ElapsedTime: none,
  EmailLink: none,
  Embed: none,
  EmptyState: none,
  EventCalendar: none,
  FabMenu: none,
  FileInput: none,
  FilterBar: none,
  Fits: none,
  FootnoteList: none,
  FormActions: none,
  FormErrors: none,
  HiddenField: none,
  HotkeyInput: none,
  ISBNLink: none,
  ISSNLink: none,
  IconLabel: none,
  Image: none,
  ImageInput: none,
  Infobox: none,
  InfoboxHeader: none,
  InfoboxImage: none,
  InfoboxRow: none,
  JsonLd: none,
  JsonView: none,
  KanbanBoard: none,
  Lightbox: none,
  LinkListItem: none,
  MentionInput: none,
  MenuCheckboxItem: none,
  MenuRadioGroup: none,
  MenuRadioItem: none,
  MenuSeparator: none,
  MenuSub: none,
  Meter: none,
  NavigationMenu: none,
  NumberField: none,
  NumberFormat: none,
  Pagination: none,
  PaginationFooter: none,
  PasswordInput: none,
  PinInput: none,
  ProgressBar: none,
  PromptDialog: none,
  QRCode: none,
  RadialProgress: none,
  RangeCalendar: none,
  Rating: none,
  ReferenceList: none,
  ResultCount: none,
  SaveBar: none,
  SearchForm: none,
  SearchInput: none,
  ShareButton: none,
  Sidebar: none,
  SignaturePad: none,
  Skeleton: none,
  SkipLink: none,
  Slider: none,
  SortableList: none,
  Spacer: none,
  Spinner: none,
  Stack: none,
  StatTile: none,
  StatusDot: none,
  Steps: none,
  Switch: none,
  TableOfContents: none,
  Tabs: none,
  TagsInput: none,
  TextInput: none,
  Textarea: none,
  ThemeToggle: none,
  TimeField: none,
  TimeWheel: none,
  Timeline: none,
  Tip: none,
  Toggle: none,
  ToggleButton: none,
  ToggleGroup: none,
  Toolbar: none,
  ToolbarInput: none,
  ToolbarSeparator: none,
  ToolbarToggleGroup: none,
  TreeListItem: none,
  TreeSelect: none,
  TreeView: none,
  Truncate: none,
  Video: none,
  VideoInput: none,
  WheelPicker: none,
  YouTubePlayer: none,
};
