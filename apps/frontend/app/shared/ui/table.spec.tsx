import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from './table';

describe('Table', () => {
  it('belongs each cell to a column header and a row header', () => {
    render(
      <Table>
        <TableCaption>Current loans</TableCaption>
        <TableHeader>
          <TableRow>
            <TableHead>Book</TableHead>
            <TableHead>Due</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableHead scope="row">The Days</TableHead>
            <TableCell>2027-01-05</TableCell>
          </TableRow>
        </TableBody>
      </Table>,
    );
    const table = screen.getByRole('table', { name: 'Current loans' });

    for (const name of ['Book', 'Due']) {
      expect(within(table).getByRole('columnheader', { name })).toHaveAttribute(
        'scope',
        'col',
      );
    }
    expect(
      within(table).getByRole('rowheader', { name: 'The Days' }),
    ).toHaveAttribute('scope', 'row');
    expect(
      within(table).getByRole('cell', { name: '2027-01-05' }),
    ).toBeInTheDocument();
  });

  it('scrolls inside its own box when it is wider than the page', () => {
    const { container } = render(<Table />);

    expect(container.firstChild).toHaveClass('overflow-x-auto');
    expect(screen.getByRole('table').parentElement).toBe(container.firstChild);
  });
});
