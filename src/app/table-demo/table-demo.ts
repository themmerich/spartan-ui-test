import { Component, computed, signal } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { BrnAlertDialogImports } from '@spartan-ng/brain/alert-dialog';
import { BrnDialogImports } from '@spartan-ng/brain/dialog';
import { toast } from '@spartan-ng/brain/sonner';
import {
  lucideArrowDown,
  lucideArrowUp,
  lucideChevronsUpDown,
  lucideColumns3,
  lucideDownload,
  lucideFilterX,
  lucidePencil,
  lucidePlus,
  lucideSearch,
  lucideTrash2,
} from '@ng-icons/lucide';
import { HlmAlertDialogImports } from '@spartan-ng/helm/alert-dialog';
import { HlmBadgeImports } from '@spartan-ng/helm/badge';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDialogImports } from '@spartan-ng/helm/dialog';
import { HlmDropdownMenuImports } from '@spartan-ng/helm/dropdown-menu';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { HlmNativeSelectImports } from '@spartan-ng/helm/native-select';
import { HlmSeparatorImports } from '@spartan-ng/helm/separator';
import { HlmToasterImports } from '@spartan-ng/helm/sonner';
import { HlmTableImports } from '@spartan-ng/helm/table';
import {
  type Column,
  type ColumnDef,
  createAngularTable,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  type SortingState,
  type Updater,
  type VisibilityState,
} from '@tanstack/angular-table';

interface Person {
  id: number;
  name: string;
  email: string;
  rolle: string;
  abteilung: string;
  status: 'Aktiv' | 'Eingeladen' | 'Inaktiv';
}

const PEOPLE: Person[] = [
  { id: 1, name: 'Anna Bauer', email: 'anna.bauer@acme.de', rolle: 'Admin', abteilung: 'IT', status: 'Aktiv' },
  { id: 2, name: 'Ben Fischer', email: 'ben.fischer@acme.de', rolle: 'Entwickler', abteilung: 'Produkt', status: 'Aktiv' },
  { id: 3, name: 'Clara Weber', email: 'clara.weber@acme.de', rolle: 'Designer', abteilung: 'Produkt', status: 'Eingeladen' },
  { id: 4, name: 'David Schmidt', email: 'david.schmidt@acme.de', rolle: 'Manager', abteilung: 'Vertrieb', status: 'Aktiv' },
  { id: 5, name: 'Eva Klein', email: 'eva.klein@acme.de', rolle: 'Entwickler', abteilung: 'IT', status: 'Inaktiv' },
  { id: 6, name: 'Felix Wagner', email: 'felix.wagner@acme.de', rolle: 'Support', abteilung: 'Kundendienst', status: 'Aktiv' },
  { id: 7, name: 'Greta Hoffmann', email: 'greta.hoffmann@acme.de', rolle: 'Designer', abteilung: 'Marketing', status: 'Aktiv' },
  { id: 8, name: 'Hannes Koch', email: 'hannes.koch@acme.de', rolle: 'Analyst', abteilung: 'Finanzen', status: 'Eingeladen' },
  { id: 9, name: 'Ida Richter', email: 'ida.richter@acme.de', rolle: 'Managerin', abteilung: 'Vertrieb', status: 'Inaktiv' },
  { id: 10, name: 'Jonas Neumann', email: 'jonas.neumann@acme.de', rolle: 'Entwickler', abteilung: 'IT', status: 'Aktiv' },
  { id: 11, name: 'Karla Schulz', email: 'karla.schulz@acme.de', rolle: 'Support', abteilung: 'Kundendienst', status: 'Aktiv' },
  { id: 12, name: 'Lars Braun', email: 'lars.braun@acme.de', rolle: 'Analyst', abteilung: 'Finanzen', status: 'Aktiv' },
];

/**
 * Demo page: a sortable and filterable TanStack table styled with Spartan UI.
 *
 * Shows a toolbar (column toggler, global search, mock action buttons) above a
 * data table with a per-row "Aktion" column. All action buttons are mocks.
 */
@Component({
  selector: 'app-table-demo',
  templateUrl: './table-demo.html',
  imports: [
    HlmTableImports,
    HlmButtonImports,
    HlmInputImports,
    HlmBadgeImports,
    HlmSeparatorImports,
    HlmDropdownMenuImports,
    HlmDialogImports,
    BrnDialogImports,
    HlmAlertDialogImports,
    BrnAlertDialogImports,
    HlmLabelImports,
    HlmNativeSelectImports,
    HlmToasterImports,
    NgIcon,
  ],
  providers: [
    provideIcons({
      lucideArrowDown,
      lucideArrowUp,
      lucideChevronsUpDown,
      lucideColumns3,
      lucideDownload,
      lucideFilterX,
      lucidePencil,
      lucidePlus,
      lucideSearch,
      lucideTrash2,
    }),
  ],
})
export class TableDemo {
  protected readonly sorting = signal<SortingState>([]);
  protected readonly globalFilter = signal<string>('');
  protected readonly columnVisibility = signal<VisibilityState>({});

  private readonly columns: ColumnDef<Person>[] = [
    { accessorKey: 'name', header: 'Name' },
    { accessorKey: 'email', header: 'E-Mail' },
    { accessorKey: 'rolle', header: 'Rolle' },
    { accessorKey: 'abteilung', header: 'Abteilung' },
    { accessorKey: 'status', header: 'Status' },
  ];

  protected readonly table = createAngularTable<Person>(() => ({
    data: PEOPLE,
    columns: this.columns,
    state: {
      sorting: this.sorting(),
      globalFilter: this.globalFilter(),
      columnVisibility: this.columnVisibility(),
    },
    enableMultiSort: true,
    globalFilterFn: 'includesString',
    getRowId: (row) => String(row.id),
    onSortingChange: (updater: Updater<SortingState>) => this.sorting.set(this.applyUpdater(updater, this.sorting())),
    onGlobalFilterChange: (updater: Updater<string>) => this.globalFilter.set(this.applyUpdater(updater, this.globalFilter())),
    onColumnVisibilityChange: (updater: Updater<VisibilityState>) =>
      this.columnVisibility.set(this.applyUpdater(updater, this.columnVisibility())),
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
  }));

  /** Whether any sort or the global filter is currently active. */
  protected hasActiveFilters(): boolean {
    return this.sorting().length > 0 || this.globalFilter().trim().length > 0;
  }

  protected columnLabel(column: Column<Person>): string {
    return String(column.columnDef.header ?? column.id);
  }

  protected badgeVariant(status: Person['status']): 'success' | 'warning' | 'destructive' {
    switch (status) {
      case 'Aktiv':
        return 'success';
      case 'Eingeladen':
        return 'warning';
      default:
        return 'destructive';
    }
  }

  protected sortIcon(column: Column<Person>): string {
    const direction = column.getIsSorted();
    if (direction === 'asc') {
      return 'lucideArrowUp';
    }
    if (direction === 'desc') {
      return 'lucideArrowDown';
    }
    return 'lucideChevronsUpDown';
  }

  protected ariaSort(column: Column<Person>): 'ascending' | 'descending' | 'none' | null {
    if (!column.getCanSort()) {
      return null;
    }
    const direction = column.getIsSorted();
    if (direction === 'asc') {
      return 'ascending';
    }
    if (direction === 'desc') {
      return 'descending';
    }
    return 'none';
  }

  protected onGlobalFilter(event: Event): void {
    this.globalFilter.set((event.target as HTMLInputElement).value);
  }

  protected clearFilters(): void {
    this.sorting.set([]);
    this.globalFilter.set('');
  }

  // ---------------------------------------------------------------------------
  // Mock actions — intentionally empty (buttons are demo-only)
  // ---------------------------------------------------------------------------
  protected onNew(): void {
    // mock: would open a "create" dialog
  }

  protected onExport(): void {
    // mock: would export the current rows
  }

  // ---------------------------------------------------------------------------
  // Edit dialog
  // ---------------------------------------------------------------------------
  protected readonly statusOptions: Person['status'][] = ['Aktiv', 'Eingeladen', 'Inaktiv'];

  /** The row currently being edited (a working copy). `null` when the dialog is closed. */
  protected readonly draft = signal<Person | null>(null);

  /** Required-field validation for the edit dialog (empty = invalid). */
  protected readonly nameInvalid = computed(() => (this.draft()?.name ?? '').trim().length === 0);
  protected readonly emailInvalid = computed(() => (this.draft()?.email ?? '').trim().length === 0);
  protected readonly editFormInvalid = computed(() => this.nameInvalid() || this.emailInvalid());

  protected onEdit(row: Person): void {
    // Open the dialog with an editable copy of the row.
    this.draft.set({ ...row });
  }

  protected updateDraft<K extends keyof Person>(key: K, value: Person[K]): void {
    const current = this.draft();
    if (current) {
      this.draft.set({ ...current, [key]: value });
    }
  }

  protected closeDialog(): void {
    this.draft.set(null);
  }

  protected onDialogStateChanged(state: 'open' | 'closed'): void {
    // Keep our signal in sync when the dialog is closed via overlay / X / Escape.
    if (state === 'closed') {
      this.draft.set(null);
    }
  }

  protected saveDialog(): void {
    // Guard: required fields must be filled (Save is also disabled in this case).
    if (this.editFormInvalid()) {
      return;
    }
    // mock: would persist the edited row; here we just close the dialog and notify.
    const person = this.draft();
    this.closeDialog();
    if (person) {
      toast.success('Änderungen gespeichert', {
        description: `${person.name} wurde aktualisiert.`,
      });
    }
  }

  // ---------------------------------------------------------------------------
  // Delete confirmation dialog
  // ---------------------------------------------------------------------------
  /** The row pending deletion confirmation. `null` when the dialog is closed. */
  protected readonly deleting = signal<Person | null>(null);

  protected onDelete(row: Person): void {
    // Ask for confirmation before deleting.
    this.deleting.set(row);
  }

  protected cancelDelete(): void {
    this.deleting.set(null);
  }

  protected onDeleteStateChanged(state: 'open' | 'closed'): void {
    // Keep our signal in sync when the dialog is closed via overlay / Escape / Cancel.
    if (state === 'closed') {
      this.deleting.set(null);
    }
  }

  protected confirmDelete(): void {
    // mock: would delete the row; here we just close the dialog and notify.
    const person = this.deleting();
    this.deleting.set(null);
    if (person) {
      toast.success('Mitarbeiter gelöscht', {
        description: `${person.name} wurde entfernt.`,
      });
    }
  }

  private applyUpdater<T>(updater: Updater<T>, previous: T): T {
    return typeof updater === 'function' ? (updater as (old: T) => T)(previous) : updater;
  }
}
