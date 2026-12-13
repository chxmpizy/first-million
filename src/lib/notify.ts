import { Alert, Platform } from 'react-native';

/** One-button alert that also works on web (React Native's Alert does nothing there) */
export function notify(title: string, message: string) {
  if (Platform.OS === 'web') window.alert(`${title}\n${message}`);
  else Alert.alert(title, message);
}
