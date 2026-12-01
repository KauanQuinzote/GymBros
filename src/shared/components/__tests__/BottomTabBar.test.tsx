/**
 * @jest-environment jsdom
 */
import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { BottomTabBar } from '../BottomTabBar';

const Icon = ({ color }: { color?: string }) => <span data-testid={`icon-${color}`} />;

describe('BottomTabBar', () => {
  it('marks only the active tab as selected and in blue', () => {
    const onChange = jest.fn();
    render(
      <BottomTabBar
        items={[
          { key: 'home', label: 'Home', Icon },
          { key: 'evolution', label: 'Evolução', Icon },
        ]}
        active="evolution"
        onChange={onChange}
      />
    );

    expect(screen.getAllByRole('tab')).toHaveLength(2);
    expect(screen.getAllByTestId('icon-#3B82F6')).toHaveLength(1);
    expect(screen.getAllByTestId('icon-#64748B')).toHaveLength(1);

    fireEvent.click(screen.getByText('Home'));
    expect(onChange).toHaveBeenCalledWith('home');
  });
});
