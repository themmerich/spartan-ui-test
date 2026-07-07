export * from './lib/hlm-data-table';

// Re-export the TanStack primitives consumers need to build column
// definitions and custom cells, so the wrapper stays the single entry point.
export {
  type CellContext,
  type Column,
  type ColumnDef,
  createColumnHelper,
  FlexRenderComponent,
  flexRenderComponent,
  type HeaderContext,
  type Row,
  type SortingState,
  type Table,
} from '@tanstack/angular-table';
