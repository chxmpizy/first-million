import { Alert, Platform } from 'react-native';

/** One-button alert that also works on web (React Native's Alert does nothing there) */
export function notify(title: string, message: string) {
  if (Platform.OS === 'web') window.alert(`${title}\n${message}`);
  else Alert.alert(title, message);
}

/**
 * Two-button question that also works on web. Resolves true when the user taps `ok`.
 * `destructive` paints the ok button red on iOS.
 */
export function ask(
  title: string,
  message: string | undefined,
  labels: { ok: string; cancel: string },
  destructive = false,
): Promise<boolean> {
  if (Platform.OS === 'web') return Promise.resolve(window.confirm(message ? `${title}\n${message}` : title));
  return new Promise((resolve) =>
    Alert.alert(
      title,
      message,
      [
        { text: labels.cancel, style: 'cancel', onPress: () => resolve(false) },
        { text: labels.ok, style: destructive ? 'destructive' : 'default', onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    ),
  );
}
