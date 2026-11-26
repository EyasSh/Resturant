import React from 'react';
import { useNavigation } from '@react-navigation/native';
import { NavigationProp } from '@/Routes/NavigationTypes';
import { Button, EmptyState, Screen } from '@/components/ds';

/**
 * NotFoundScreen tells the user that the requested screen does not exist
 * and offers a way back to the login screen.
 */
export default function NotFoundScreen() {
  const navigation = useNavigation<NavigationProp>();
  return (
    <Screen>
      <EmptyState
        icon="compass-outline"
        title="This screen doesn't exist"
        message="The page you were looking for isn't here."
        action={<Button title="Go to the start" icon="home-outline" onPress={() => navigation.reset({ index: 0, routes: [{ name: 'Login' }] })} />}
      />
    </Screen>
  );
}
