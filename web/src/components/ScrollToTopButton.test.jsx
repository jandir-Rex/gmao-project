import { describe, test, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import ScrollToTopButton from './ScrollToTopButton';

vi.mock('../context/paleta', () => ({
  usePaleta: () => ({
    botonPrimario: '#7C3AED',
    sombraBotonPrimario: '',
  }),
}));

describe('ScrollToTopButton', () => {
  test('se monta sin errores y el boton existe en el DOM (oculto)', () => {
    render(<ScrollToTopButton />);
    const boton = screen.getByTitle('Volver al inicio');
    expect(boton).toBeInTheDocument();
    expect(boton.className).toContain('opacity-0');
  });
});