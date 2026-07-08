import { Component, DOCUMENT, inject, signal } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideArrowDown,
  lucideArrowUp,
  lucideChevronsUpDown,
  lucideMoon,
  lucidePencil,
  lucidePlus,
  lucideSearch,
  lucideSun,
  lucideTrash2,
} from '@ng-icons/lucide';
import {
  type Column,
  type ColumnDef,
  createAngularTable,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  type SortingState,
  type Updater,
} from '@tanstack/angular-table';

interface Person {
  id: number;
  name: string;
  email: string;
  rolle: string;
  standort: string;
  auslastung: number;
  status: 'Aktiv' | 'Eingeladen' | 'Inaktiv';
}

const PEOPLE: Person[] = [
  { id: 1, name: 'Anna Bauer', email: 'anna.bauer@acme.de', rolle: 'Admin', standort: 'Berlin', auslastung: 82, status: 'Aktiv' },
  { id: 2, name: 'Ben Fischer', email: 'ben.fischer@acme.de', rolle: 'Entwickler', standort: 'München', auslastung: 64, status: 'Aktiv' },
  { id: 3, name: 'Clara Weber', email: 'clara.weber@acme.de', rolle: 'Designer', standort: 'Hamburg', auslastung: 47, status: 'Eingeladen' },
  { id: 4, name: 'David Schmidt', email: 'david.schmidt@acme.de', rolle: 'Manager', standort: 'Köln', auslastung: 91, status: 'Aktiv' },
  { id: 5, name: 'Eva Klein', email: 'eva.klein@acme.de', rolle: 'Entwicklerin', standort: 'Berlin', auslastung: 30, status: 'Inaktiv' },
  { id: 6, name: 'Felix Wagner', email: 'felix.wagner@acme.de', rolle: 'Support', standort: 'Leipzig', auslastung: 73, status: 'Aktiv' },
  { id: 7, name: 'Greta Hoffmann', email: 'greta.hoffmann@acme.de', rolle: 'Designerin', standort: 'Stuttgart', auslastung: 58, status: 'Aktiv' },
  { id: 8, name: 'Hannes Koch', email: 'hannes.koch@acme.de', rolle: 'Analyst', standort: 'Frankfurt', auslastung: 45, status: 'Eingeladen' },
  { id: 9, name: 'Ida Richter', email: 'ida.richter@acme.de', rolle: 'Managerin', standort: 'Köln', auslastung: 68, status: 'Inaktiv' },
  { id: 10, name: 'Jonas Neumann', email: 'jonas.neumann@acme.de', rolle: 'Entwickler', standort: 'München', auslastung: 88, status: 'Aktiv' },
];

/**
 * Second table demo — same TanStack engine as the Spartan one, but with a
 * bespoke modern look (glassy card, gradient background, avatars, progress
 * bars, pill badges) built from plain Tailwind utilities instead of Spartan
 * (`hlm*`) components.
 */
@Component({
  selector: 'app-modern-table',
  templateUrl: './modern-table.html',
  imports: [NgIcon],
  providers: [
    provideIcons({
      lucideArrowDown,
      lucideArrowUp,
      lucideChevronsUpDown,
      lucideMoon,
      lucidePencil,
      lucidePlus,
      lucideSearch,
      lucideSun,
      lucideTrash2,
    }),
  ],
})
export class ModernTable {
  private readonly document = inject(DOCUMENT);

  protected readonly isDark = signal(false);
  protected readonly sorting = signal<SortingState>([]);
  protected readonly globalFilter = signal<string>('');

  private readonly columns: ColumnDef<Person>[] = [
    { accessorKey: 'name', header: 'Mitarbeiter' },
    { accessorKey: 'rolle', header: 'Rolle' },
    { accessorKey: 'standort', header: 'Standort' },
    { accessorKey: 'auslastung', header: 'Auslastung' },
    { accessorKey: 'status', header: 'Status' },
  ];

  protected readonly table = createAngularTable<Person>(() => ({
    data: PEOPLE,
    columns: this.columns,
    state: { sorting: this.sorting(), globalFilter: this.globalFilter() },
    globalFilterFn: 'includesString',
    getRowId: (row) => String(row.id),
    onSortingChange: (updater: Updater<SortingState>) => this.sorting.set(this.applyUpdater(updater, this.sorting())),
    onGlobalFilterChange: (updater: Updater<string>) => this.globalFilter.set(this.applyUpdater(updater, this.globalFilter())),
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
  }));

  private readonly avatarGradients = [
    'from-violet-500 to-indigo-500',
    'from-sky-500 to-blue-500',
    'from-emerald-500 to-teal-500',
    'from-amber-500 to-orange-500',
    'from-pink-500 to-rose-500',
    'from-fuchsia-500 to-purple-500',
  ];

  protected initials(name: string): string {
    return name
      .split(' ')
      .map((part) => part.charAt(0))
      .join('')
      .slice(0, 2)
      .toUpperCase();
  }

  protected avatarGradient(id: number): string {
    return this.avatarGradients[id % this.avatarGradients.length];
  }

  /** Tailwind classes for the soft status pill. */
  protected statusPill(status: Person['status']): string {
    switch (status) {
      case 'Aktiv':
        return 'bg-emerald-500/10 text-emerald-600 ring-emerald-500/20 dark:text-emerald-400';
      case 'Eingeladen':
        return 'bg-amber-500/10 text-amber-600 ring-amber-500/20 dark:text-amber-400';
      default:
        return 'bg-slate-400/10 text-slate-500 ring-slate-400/20 dark:text-slate-400';
    }
  }

  /** Colour of the utilisation bar depending on the value. */
  protected utilisationBar(value: number): string {
    if (value >= 80) {
      return 'from-rose-500 to-red-500';
    }
    if (value >= 60) {
      return 'from-amber-400 to-orange-500';
    }
    return 'from-violet-500 to-indigo-500';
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

  protected toggleTheme(): void {
    this.isDark.update((dark) => !dark);
    this.document.documentElement.classList.toggle('dark', this.isDark());
  }

  private applyUpdater<T>(updater: Updater<T>, previous: T): T {
    return typeof updater === 'function' ? (updater as (old: T) => T)(previous) : updater;
  }
}
