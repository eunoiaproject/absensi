import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { AdminPanel } from './AdminPanel';

// Mock the db module
vi.mock('database/absense', () => ({
  db: {},
}));

// Mock the notificationService module
vi.mock('../services/notificationService', () => ({
  subscribeToNotifications: () => () => {},
}));


describe('AdminPanel', () => {
  it('renders the admin panel with tabs', () => {
    render(<AdminPanel />);
    expect(screen.getByText('Offices')).toBeInTheDocument();
    expect(screen.getByText('Recap')).toBeInTheDocument();
    expect(screen.getByText('Permits')).toBeInTheDocument();
    expect(screen.getByText('Staff')).toBeInTheDocument();
    expect(screen.getByText('Notif')).toBeInTheDocument();
  });
});
