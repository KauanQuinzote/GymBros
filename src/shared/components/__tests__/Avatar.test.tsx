/**
 * @jest-environment jsdom
 */
import React from 'react';
import { render, screen } from '@testing-library/react';
import { Avatar } from '../Avatar';
import { avatarTone } from '../../theme/avatarTone';

describe('avatarTone', () => {
  it('derives a dark background and a light foreground from the same color', () => {
    expect(avatarTone('#0A84FF')).toEqual({ background: '#043261', foreground: '#BADDFF' });
    const { background, foreground } = avatarTone('#FF453A');
    expect(background).toBe('#611A16');
    expect(foreground).toBe('#FFCBC8');
  });

  it('falls back to the default blue for missing or invalid colors', () => {
    expect(avatarTone(undefined)).toEqual(avatarTone('#0A84FF'));
    expect(avatarTone('azul')).toEqual(avatarTone('#0A84FF'));
    expect(avatarTone('#abc')).toEqual(avatarTone('#AABBCC'));
  });
});

describe('Avatar', () => {
  it('renders up to two uppercase initials and the presence dot when online', () => {
    render(<Avatar initials="ds" color="#0A84FF" online accessibilityLabel="Diogo" />);
    expect(screen.getByText('DS')).toBeTruthy();
    expect(screen.getByTestId('avatar-online-dot')).toBeTruthy();
  });

  it('hides the presence dot when offline and shows ? without initials', () => {
    render(<Avatar />);
    expect(screen.getByText('?')).toBeTruthy();
    expect(screen.queryByTestId('avatar-online-dot')).toBeNull();
  });
});
