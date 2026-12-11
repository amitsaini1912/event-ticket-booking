import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BookingDialog } from './BookingDialog';
import type { EventItem } from '../api/types';

const event: EventItem = {
  id: 7,
  code: 'TH-1',
  name: 'Hamlet',
  venue: 'JKK',
  category: 'theatre',
  dateTime: '2027-02-01T18:00:00.000Z',
  ticketPrice: 300,
  seatsAvailable: 3,
};

describe('BookingDialog', () => {
  it('starts at 1 ticket and shows the total', () => {
    render(<BookingDialog event={event} onConfirm={vi.fn()} onClose={vi.fn()} />);
    expect(screen.getByLabelText(/number of tickets/i)).toHaveValue(1);
    expect(screen.getByTestId('booking-total')).toHaveTextContent('₹300');
  });

  it('updates the total when the quantity increases', async () => {
    render(<BookingDialog event={event} onConfirm={vi.fn()} onClose={vi.fn()} />);
    await userEvent.click(screen.getByRole('button', { name: /increase/i }));
    expect(screen.getByTestId('booking-total')).toHaveTextContent('₹600');
  });

  it('never goes above the seats available or below 1', async () => {
    render(<BookingDialog event={event} onConfirm={vi.fn()} onClose={vi.fn()} />);
    const inc = screen.getByRole('button', { name: /increase/i });
    await userEvent.click(inc);
    await userEvent.click(inc);
    expect(inc).toBeDisabled();
    expect(screen.getByLabelText(/number of tickets/i)).toHaveValue(3);
    const dec = screen.getByRole('button', { name: /decrease/i });
    await userEvent.click(dec);
    await userEvent.click(dec);
    expect(dec).toBeDisabled();
  });

  it('confirms with the chosen quantity', async () => {
    const onConfirm = vi.fn().mockResolvedValue(undefined);
    render(<BookingDialog event={event} onConfirm={onConfirm} onClose={vi.fn()} />);
    await userEvent.click(screen.getByRole('button', { name: /increase/i }));
    await userEvent.click(screen.getByRole('button', { name: /confirm/i }));
    expect(onConfirm).toHaveBeenCalledWith(2);
  });

  it('shows a server error message', async () => {
    const onConfirm = vi.fn().mockRejectedValue(new Error('Only 1 seat(s) available'));
    render(<BookingDialog event={event} onConfirm={onConfirm} onClose={vi.fn()} />);
    await userEvent.click(screen.getByRole('button', { name: /confirm/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Only 1 seat(s) available');
  });
});
