import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import { Button } from '../../components/ui/Button';

describe('Button', () => {
  it('renders title and fires onPress', () => {
    const onPress = jest.fn();
    const { getByText } = render(<Button title="Finalizar entrenamiento" onPress={onPress} />);
    fireEvent.press(getByText('Finalizar entrenamiento'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('does not fire onPress when disabled or loading', () => {
    const onPress = jest.fn();
    const { getByText, queryByText, rerender } = render(
      <Button title="Guardar" onPress={onPress} disabled />
    );
    fireEvent.press(getByText('Guardar'));
    expect(onPress).not.toHaveBeenCalled();

    rerender(<Button title="Guardar" onPress={onPress} isLoading />);
    expect(queryByText('Guardar')).toBeNull();
  });
});
