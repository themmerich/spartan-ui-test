import { AsyncPipe } from '@angular/common';
import { Component, computed, effect, inject, input, OnInit, output, signal } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideArrowDown,
  lucideArrowUp,
  lucideChevronsUpDown,
  lucideColumns3,
  lucideExternalLink,
  lucideFilterX,
  lucidePlus,
  lucideSearch,
} from '@ng-icons/lucide';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCheckboxImports } from '@spartan-ng/helm/checkbox';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { HlmTableImports } from '@spartan-ng/helm/table';
import {
  type ColumnDef,
  createAngularTable,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  type SortingState,
  type Updater,
} from '@tanstack/angular-table';
import { HasAnyAuthorityDirective } from '@babs/babs-frontend-shared/lib/auth/has-any-authority.directive';
import { BooleanFormatterPipe, SwitchValueFormatterPipe } from '@babs/babs-frontend-shared/lib/formatting/boolean-formatter.pipe';
import { LanguageFormatterPipe } from '@babs/babs-frontend-shared/lib/formatting/language-formatter.pipe';
import { SprachePipe } from '@babs/babs-frontend-shared/lib/formatting/sprache.pipe';
import { NameFormatterPipe } from '../../../../../../apps/babs-frontend-int/src/app/shared/formatting/name-formatter.pipe';
import { Column } from './table-column.model';
import { FormatContext, formatRows, getFieldValue } from './table-row-formatter';
import { TableCellComponent } from './table-cell/table-cell.component';
import { TableRowActionsComponent } from './table-row-actions/table-row-actions.component';

/**
 * Client-side table wrapper.
 *
 * Public API (selector, inputs, outputs, {@link Column} model) is kept identical
 * to the previous PrimeNG-based implementation so consuming code does not change.
 * Under the hood it now uses TanStack Table for sorting/filtering and Spartan
 * (`hlm*`) directives for styling.
 *
 * v1 scope: multi-sort, global search, column visibility toggle (+ localStorage),
 * single-row selection, row actions, row count and empty message. Per-column
 * filters, row grouping and drag row-reorder are declared in the API but not yet
 * implemented — see the TODOs on the corresponding inputs/outputs.
 */
@Component({
  selector: 'babs-table-clientside',
  templateUrl: './table-clientside.component.html',
  styleUrls: ['./table-clientside.component.scss'],
  providers: [
    NameFormatterPipe,
    AsyncPipe,
    SwitchValueFormatterPipe,
    BooleanFormatterPipe,
    provideIcons({
      lucideArrowDown,
      lucideArrowUp,
      lucideChevronsUpDown,
      lucideColumns3,
      lucideExternalLink,
      lucideFilterX,
      lucidePlus,
      lucideSearch,
    }),
  ],
  imports: [
    HlmTableImports,
    HlmButtonImports,
    HlmInputImports,
    HlmCheckboxImports,
    HlmLabelImports,
    NgIcon,
    TranslatePipe,
    HasAnyAuthorityDirective,
    TableCellComponent,
    TableRowActionsComponent,
  ],
})
export class TableClientsideComponent implements OnInit {
  private readonly translateService = inject(TranslateService);
  private readonly switchValueFormatterPipe = inject(SwitchValueFormatterPipe);
  private readonly booleanFormatterPipe = inject(BooleanFormatterPipe);
  private readonly babsSprachePipe = inject(SprachePipe);
  private readonly babsLanguagePipe = inject(LanguageFormatterPipe);

  private readonly formatContext: FormatContext = {
    translate: this.translateService,
    switchValueFormatter: this.switchValueFormatterPipe,
    booleanFormatter: this.booleanFormatterPipe,
    sprache: this.babsSprachePipe,
    language: this.babsLanguagePipe,
  };

  // ---------------------------------------------------------------------------
  // Public API — unchanged from the PrimeNG implementation
  // ---------------------------------------------------------------------------
  readonly data = input.required<any>();
  readonly columns = input.required<Column[]>();
  readonly exportFilename = input('');
  readonly scrollHeight = input<string>('flex');
  readonly id = input<string>('p-table');
  readonly stateKey = input.required<string>();
  readonly emptyMsg = input('');
  readonly buttonsByCondition = input('');

  /** TODO(v2): row grouping is not yet implemented on the TanStack backend. */
  readonly rowGroupMode = input<'subheader' | 'rowspan' | null>(null);
  /** TODO(v2): row grouping is not yet implemented on the TanStack backend. */
  readonly groupRowsBy = input<string>('');
  /** TODO(v2): drag row-reorder is not yet implemented on the TanStack backend. */
  readonly canReorder = input(false);
  readonly isReadOnly = input(false);

  readonly showView = input(false);
  readonly showEdit = input(false);
  readonly showDelete = input(false);
  readonly showAdd = input(false);
  readonly showViewMitarbeiter = input(false);
  readonly showHistory = input(false);
  readonly showSearch = input(true);
  readonly showColumnToggle = input(true);
  readonly showLocations = input(false);
  readonly showDownload = input(false);
  readonly showFile = input(false);
  readonly showAssign = input(false);
  readonly showAssignUser = input(false);
  readonly showRemoveUser = input(false);
  readonly showActivate = input(false);
  readonly showDeactivate = input(false);

  readonly view = output<any>();
  readonly viewMitarbeiter = output<any>();
  readonly viewDokumentenhistorie = output<any>();
  readonly edit = output<any>();
  readonly add = output<any>();
  readonly delete = output<any>();
  readonly history = output<any>();
  readonly locations = output<any>();
  readonly download = output<any>();
  readonly file = output<any>();
  /** TODO(v2): emitted once drag row-reorder is implemented. */
  readonly reorder = output<any>();
  readonly assign = output<any>();
  readonly assignUser = output<any>();
  readonly removeUser = output<any>();
  readonly activate = output<any>();
  readonly deactivate = output<any>();

  // ---------------------------------------------------------------------------
  // Internal state
  // ---------------------------------------------------------------------------
  readonly selectedRow = signal<any>(null);
  readonly globalFilterValue = signal<string>('');
  readonly inTerminKontext = computed(() => this.buttonsByCondition() === 'termin');

  protected readonly sorting = signal<SortingState>([]);
  /** Per-field visibility map; falls back to the column's own `show` flag. */
  protected readonly columnVisibility = signal<Record<string, boolean>>({});
  protected readonly columnPanelOpen = signal(false);

  /** Formatted rows (translations, composites, …) — same pipeline as before. */
  protected readonly internalData = computed(() => formatRows(this.data(), this.columns(), this.formatContext) ?? []);

  protected readonly visibleColumns = computed(() => {
    const visibility = this.columnVisibility();
    return this.columns().filter((col) => visibility[col.field] ?? col.show);
  });

  /** Mirrors the original "Aktion" column visibility condition exactly. */
  protected readonly hasActionColumn = computed(
    () =>
      this.showView() ||
      this.showEdit() ||
      this.showDelete() ||
      this.showHistory() ||
      this.showLocations() ||
      this.showDownload() ||
      this.showFile() ||
      this.showAssign() ||
      this.showAssignUser() ||
      this.showRemoveUser() ||
      this.showActivate() ||
      this.showDeactivate(),
  );

  protected readonly colspan = computed(() => this.visibleColumns().length + (this.hasActionColumn() ? 1 : 0));

  private readonly tableColumns = computed<ColumnDef<any>[]>(() =>
    this.columns().map((col) => ({
      id: col.field,
      accessorFn: (row: any) => getFieldValue(row, col.field),
      header: col.header,
      enableSorting: col.sort,
    })),
  );

  // TanStack reads these snapshots instead of the required inputs directly, so
  // the table can be created before the inputs are bound (avoids NG0950).
  private readonly tableData = signal<any[]>([]);
  private readonly tableColumnDefs = signal<ColumnDef<any>[]>([]);

  protected readonly table = createAngularTable<any>(() => ({
    data: this.tableData(),
    columns: this.tableColumnDefs(),
    state: { sorting: this.sorting(), globalFilter: this.globalFilterValue() },
    enableMultiSort: true,
    globalFilterFn: 'includesString',
    getRowId: (row: any, index: number) => String(row?.id ?? index),
    onSortingChange: (updater: Updater<SortingState>) => {
      this.sorting.set(this.applyUpdater(updater, this.sorting()));
      this.persistState();
    },
    onGlobalFilterChange: (updater: Updater<string>) => this.globalFilterValue.set(this.applyUpdater(updater, this.globalFilterValue())),
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
  }));

  constructor() {
    // Feed the required inputs into the table snapshots once they are bound.
    effect(() => this.tableData.set(this.internalData()));
    effect(() => this.tableColumnDefs.set(this.tableColumns()));
  }

  ngOnInit(): void {
    // Column visibility: defaults from each column's `show`, overlaid by storage.
    const defaults: Record<string, boolean> = {};
    for (const col of this.columns()) {
      defaults[col.field] = col.show;
    }
    const storedColumns = this.readJson<Record<string, boolean>>(this.stateKey() + '-columns');
    this.columnVisibility.set(storedColumns ? { ...defaults, ...storedColumns } : defaults);

    // Restore persisted sorting / global filter.
    const stored = this.readJson<{ sorting?: SortingState; globalFilter?: string }>(this.stateKey());
    if (stored) {
      if (Array.isArray(stored.sorting)) {
        this.sorting.set(stored.sorting);
      }
      if (typeof stored.globalFilter === 'string') {
        this.globalFilterValue.set(stored.globalFilter);
      }
    }
  }

  // ---------------------------------------------------------------------------
  // Interaction
  // ---------------------------------------------------------------------------
  toggleSort(field: string, event: MouseEvent): void {
    this.table.getColumn(field)?.toggleSorting(undefined, event.shiftKey);
  }

  sortIcon(field: string): string {
    const direction = this.table.getColumn(field)?.getIsSorted();
    if (direction === 'asc') {
      return 'lucideArrowUp';
    }
    if (direction === 'desc') {
      return 'lucideArrowDown';
    }
    return 'lucideChevronsUpDown';
  }

  ariaSort(field: string): 'ascending' | 'descending' | 'none' {
    const direction = this.table.getColumn(field)?.getIsSorted();
    if (direction === 'asc') {
      return 'ascending';
    }
    if (direction === 'desc') {
      return 'descending';
    }
    return 'none';
  }

  onGlobalFilter(event: Event): void {
    this.globalFilterValue.set((event.target as HTMLInputElement).value);
    this.persistState();
  }

  isColumnVisible(col: Column): boolean {
    return this.columnVisibility()[col.field] ?? col.show;
  }

  toggleColumn(col: Column, checked: boolean): void {
    const next = { ...this.columnVisibility(), [col.field]: checked };
    this.columnVisibility.set(next);
    localStorage.setItem(this.stateKey() + '-columns', JSON.stringify(next));
  }

  selectRow(row: any): void {
    this.selectedRow.set(row);
  }

  clearFilters(): void {
    this.sorting.set([]);
    this.globalFilterValue.set('');
    localStorage.removeItem(this.stateKey());
  }

  exportCsv(): void {
    const cols = this.visibleColumns();
    const rows = this.table.getFilteredRowModel().rows;
    const header = cols.map((col) => this.translateService.instant(col.header));
    const lines = [header.map((value) => this.csvCell(value)).join(';')];
    for (const row of rows) {
      lines.push(cols.map((col) => this.csvCell(getFieldValue(row.original, col.field))).join(';'));
    }
    const blob = new Blob(['﻿' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = (this.exportFilename() || 'export') + '.csv';
    anchor.click();
    URL.revokeObjectURL(url);
  }

  // ---------------------------------------------------------------------------
  // Row action handlers — emit the row object to consumers (unchanged contract)
  // ---------------------------------------------------------------------------
  onView(row: any): void {
    this.selectedRow.set(row);
    this.view.emit(row);
  }

  onEdit(row: any): void {
    this.selectedRow.set(row);
    this.edit.emit(row);
  }

  onViewMitarbeiter(row: any): void {
    this.selectedRow.set(row);
    this.viewMitarbeiter.emit(row);
  }

  onAdd(): void {
    this.add.emit(undefined);
  }

  onDelete(row: any): void {
    this.delete.emit(row);
  }

  onHistory(row: any): void {
    this.history.emit(row);
  }

  onLocations(row: any): void {
    this.locations.emit(row);
  }

  onDownload(row: any): void {
    this.download.emit(row);
  }

  onFile(row: any): void {
    this.file.emit(row);
  }

  onAssign(row: any): void {
    this.selectedRow.set(row);
    this.assign.emit(row);
  }

  onAssignUser(row: any): void {
    this.assignUser.emit(row);
  }

  onRemoveUser(row: any): void {
    this.removeUser.emit(row);
  }

  onActivate(row: any): void {
    this.selectedRow.set(row);
    this.activate.emit(row);
  }

  onDeactivate(row: any): void {
    this.selectedRow.set(row);
    this.deactivate.emit(row);
  }

  // ---------------------------------------------------------------------------
  // Helpers
  // ---------------------------------------------------------------------------
  private applyUpdater<T>(updater: Updater<T>, previous: T): T {
    return typeof updater === 'function' ? (updater as (old: T) => T)(previous) : updater;
  }

  private persistState(): void {
    localStorage.setItem(this.stateKey(), JSON.stringify({ sorting: this.sorting(), globalFilter: this.globalFilterValue() }));
  }

  private readJson<T>(key: string): T | null {
    try {
      const raw = localStorage.getItem(key);
      return raw ? (JSON.parse(raw) as T) : null;
    } catch {
      return null;
    }
  }
}
