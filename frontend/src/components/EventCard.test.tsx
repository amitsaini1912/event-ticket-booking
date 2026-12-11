import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { EventCard } from './EventCard';
import type { EventItem } from '../api/types';

const NOW = new Date('2027-01-01T10:00:00.000Z');
const baseEvent: EventItem = {
  id: 1,
  code: 'ROCK-1',
  name: 'Rock Night',
  venue: 'Jaipur Arena',
  category: 'concert',
  dateTime: '2027-02-01T18:00:00.000Z',
  ticketPrice: 499,
  seatsAvailable: 12,
};

describe('EventCard', () => {
  it('shows the event details', () => {
    render(<EventCard event={baseEvent} now={NOW} onBook={() => {}} />);
    expect(screen.getByRole('heading', { name: 'Rock Night' })).toBeInTheDocument();
    expect(screen.getByText('Jaipur Arena')).toBeInTheDocument();
    expect(screen.getByText('₹499')).toBeInTheDocument();
    expect(screen.getByText(/12 seats left/i)).toBeInTheDocument();
  });

  it('calls onBook when the Book button is clicked', async () => {
    const onBook = vi.fn();
    render(<EventCard event={baseEvent} now={NOW} onBook={onBook} />);
    await userEvent.click(screen.getByRole('button', { name: /book/i }));
    expect(onBook).toHaveBeenCalledWith(baseEvent);
  });

  it('disables the Book button when sold out', () => {
    render(<EventCard event={{ ...baseEvent, seatsAvailable: 0 }} now={NOW} onBook={() => {}} />);
    expect(screen.getByRole('button', { name: /sold out/i })).toBeDisabled();
  });

  it('disables the Book button when the event has started', () => {
    render(<EventCard event={{ ...baseEvent, dateTime: '2026-12-31T00:00:00.000Z' }} now={NOW} onBook={() => {}} />);
    expect(screen.getByRole('button', { name: /started/i })).toBeDisabled();
  });
});
