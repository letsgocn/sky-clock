import { render, screen } from '@testing-library/react';
import App from './App';

test('renders the clocks and events', () => {
  render(<App />);
  expect(screen.getByText('Sky Mean Time:')).toBeInTheDocument();
  expect(screen.getByText('Local Time:')).toBeInTheDocument();
  expect(screen.getByText('Geyser')).toBeInTheDocument();
});
