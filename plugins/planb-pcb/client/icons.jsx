import {
  ArrowLeftRight, AudioWaveform, Package as Box, Calculator, Check, ChevronDown, ChevronRight, ChevronUp, CircleAlert,
  CircleCheck, CircleDot, CircuitBoard, Clock, Cpu, Crosshair, Download, Eye, EyeOff, File, Folder, Info,
  Layers, Layers as Layers3, Maximize, Minus, MousePointerClick as MousePointer2, Plus, Redo2, RotateCw, RotateCw as RefreshCw, Route,
  Ruler, Save, Search, ShieldCheck, Table, Tag, TriangleAlert, Undo2, Waypoints, Workflow, X,
  ZoomIn, ZoomOut
} from 'kubai-icons-react/line'

const icons = {
  'circuit-board': CircuitBoard, refresh: RefreshCw, reload: RotateCw,
  'chevron-down': ChevronDown, 'chevron-right': ChevronRight, 'chevron-up': ChevronUp,
  search: Search, download: Download, layers: Layers, chip: Cpu, waypoints: Waypoints,
  shield: ShieldCheck, calculator: Calculator, schematic: Workflow, wave: AudioWaveform,
  fit: Maximize, 'zoom-in': ZoomIn, 'zoom-out': ZoomOut, ruler: Ruler,
  route: Route, via: CircleDot, tag: Tag, undo: Undo2, redo: Redo2, select: MousePointer2, save: Save,
  info: Info, warning: TriangleAlert, 'alert-circle': CircleAlert, check: Check,
  'check-circle': CircleCheck, folder: Folder, file: File, table: Table, close: X, eye: Eye,
  'eye-off': EyeOff, stack: Layers3, crosshair: Crosshair, clock: Clock, box: Box, cube: Box,
  plus: Plus, minus: Minus, compare: ArrowLeftRight
}

export function Icon({ name, size = 16, className = '', strokeWidth = 1.8 }) {
  const Glyph = icons[name] || Info
  return <Glyph size={size} className={className} strokeWidth={strokeWidth} aria-hidden="true" focusable="false" />
}

export function SidebarEntryIcon({ size = 16 }) {
  return <Icon name="circuit-board" size={size} />
}

export default Icon
