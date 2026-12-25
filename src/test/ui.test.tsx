import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { HomePage } from '../pages/HomePage';
import { MissionsPage } from '../pages/MissionsPage';
import { UpgradesPage } from '../pages/UpgradesPage';

vi.mock('../components/menu/MainMenuScene', () => ({
  MainMenuScene: () => <div data-testid="mock-3d-menu-scene" />,
}));

describe('STARFALL UI Components & Navigation', () => {
  it('renders main menu with title and all 7 primary navigation buttons', () => {
    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>
    );

    expect(screen.getByText('STARFALL')).toBeInTheDocument();
    expect(screen.getByText('SPACE SURVIVAL')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /PLAY/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /HANGAR/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /UPGRADES/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /MISSIONS/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /LEADERBOARD/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /PROFILE/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /SETTINGS/i })).toBeInTheDocument();
  });

  it('switches upgrade categories on the Upgrades page', () => {
    render(
      <MemoryRouter>
        <UpgradesPage />
      </MemoryRouter>
    );

    expect(screen.getByText('Reinforced Hull')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /WEAPON SYSTEMS/i }));
    expect(screen.getByText('Overcharged Core')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /ABILITY CORES/i }));
    expect(screen.getByText('Flux Conduit')).toBeInTheDocument();
  });

  it('displays daily missions and achievements on the Missions page', () => {
    render(
      <MemoryRouter>
        <MissionsPage />
      </MemoryRouter>
    );

    expect(screen.getByText('Hostile Sweep')).toBeInTheDocument();
    expect(screen.getByText('First Blood')).toBeInTheDocument();
    expect(screen.getByText('Boss Slayer')).toBeInTheDocument();
  });
});
