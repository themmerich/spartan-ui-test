import { Component, input, signal } from '@angular/core';
import { HlmTableImports } from '@spartan-ng/helm/table';
import {
  type Column,
  type ColumnDef,
  createAngularTable,
  FlexRenderDirective,
  getCoreRowModel,
  getSortedRowModel,
  type SortingState,
  type Updater,
} from '@tanstack/angular-table';

/**
 * Reusable data-table wrapper around TanStack Table.
 *
 * It keeps the Spartan `hlmTable` styling and adds the data-table logic
 * (column definitions, client-side sorting, empty state). Consumers pass
 * `columns` and `data` and never touch TanStack directly.
 *
 * @example
 * ```ts
 * columns: ColumnDef<Member>[] = [
 *   { accessorKey: 'name', header: 'Member' },
 *   { accessorKey: 'role', header: 'Role' },
 * ];
 * ```
 * ```html
 * <hlm-data-table [columns]="columns" [data]="members()" />
 * ```
 */
@Component({
  selector: 'hlm-data-table',
  imports: [HlmTableImports, FlexRenderDirective],
  template: `
    <div hlmTableContainer>
      <table hlmTable class="w-full">
        @if (caption()) {
          <caption hlmCaption>{{ caption() }}</caption>
        }

        <thead hlmTHead>
          @for (headerGroup of table.getHeaderGroups(); track headerGroup.id) {
            <tr hlmTr>
              @for (header of headerGroup.headers; track header.id) {
                <th hlmTh [attr.aria-sort]="ariaSort(header.column)">
                  @if (!header.isPlaceholder) {
                    @if (header.column.getCanSort()) {
                      <button
                        type="button"
                        class="hover:bg-muted/50 focus-visible:ring-ring -ms-2 inline-flex h-8 items-center gap-1 rounded-md px-2 font-medium transition-colors outline-none focus-visible:ring-2"
                        (click)="header.column.toggleSorting()"
                      >
                        <ng-container
                          *flexRender="
                            header.column.columnDef.header;
                            props: header.getContext();
                            let rendered
                          "
                        >
                          {{ rendered }}
                        </ng-container>
                        <span aria-hidden="true" class="text-muted-foreground text-xs">
                          {{ sortIndicator(header.column) }}
                        </span>
                      </button>
                    } @else {
                      <ng-container
                        *flexRender="
                          header.column.columnDef.header;
                          props: header.getContext();
                          let rendered
                        "
                      >
                        {{ rendered }}
                      </ng-container>
                    }
                  }
                </th>
              }
            </tr>
          }
        </thead>

        <tbody hlmTBody>
          @for (row of table.getRowModel().rows; track row.id) {
            <tr hlmTr [attr.data-state]="row.getIsSelected() ? 'selected' : null">
              @for (cell of row.getVisibleCells(); track cell.id) {
                <td hlmTd>
                  <ng-container
                    *flexRender="cell.column.columnDef.cell; props: cell.getContext(); let rendered"
                  >
                    {{ rendered }}
                  </ng-container>
                </td>
              }
            </tr>
          } @empty {
            <tr hlmTr>
              <td
                hlmTd
                [attr.colspan]="table.getAllLeafColumns().length"
                class="text-muted-foreground h-24 text-center"
              >
                {{ emptyMessage() }}
              </td>
            </tr>
          }
        </tbody>
      </table>
    </div>
  `,
})
export class HlmDataTable<TData> {
  /**
   * Column definitions. See TanStack Table's `ColumnDef`.
   *
   * Defaults to an empty array so the reactive table can be created before
   * inputs are bound; provide real definitions to render anything.
   */
  readonly columns = input<ColumnDef<TData, any>[]>([]);

  /** Row data to render. Defaults to an empty array. */
  readonly data = input<TData[]>([]);

  /** Enable client-side column sorting. Defaults to `true`. */
  readonly sortable = input(true);

  /** Optional caption rendered below the table. */
  readonly caption = input<string>();

  /** Text shown when there are no rows. */
  readonly emptyMessage = input('No results.');

  protected readonly sorting = signal<SortingState>([]);

  protected readonly table = createAngularTable<TData>(() => ({
    data: this.data(),
    columns: this.columns(),
    state: { sorting: this.sorting() },
    enableSorting: this.sortable(),
    onSortingChange: (updater: Updater<SortingState>) =>
      this.sorting.set(typeof updater === 'function' ? updater(this.sorting()) : updater),
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  }));

  protected ariaSort(column: Column<TData>): 'ascending' | 'descending' | 'none' | null {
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

  protected sortIndicator(column: Column<TData>): string {
    const direction = column.getIsSorted();
    if (direction === 'asc') {
      return '↑';
    }
    if (direction === 'desc') {
      return '↓';
    }
    return '↕';
  }
}
