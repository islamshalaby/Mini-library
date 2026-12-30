import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import Home from './home';

describe('Home route', () => {
  it('renders the plain Mini-library heading without demo links', () => {
    render(<Home />);
    expect(
      screen.getByRole('heading', { name: 'Mini-library' }),
    ).toBeInTheDocument();
    expect(screen.queryByText(/React Router Docs/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Join Discord/i)).not.toBeInTheDocument();
  });
});
