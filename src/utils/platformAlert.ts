import { Alert as NativeAlert, Platform, type AlertButton, type AlertOptions } from 'react-native';

// Browser testing needs explicit confirmation for destructive actions.
export const Alert = {
  alert(title: string, message?: string, buttons?: AlertButton[], options?: AlertOptions) {
    if (Platform.OS !== 'web') {
      NativeAlert.alert(title, message, buttons, options);
      return;
    }
    const browser = globalThis as unknown as { alert: (text: string) => void; confirm: (text: string) => boolean };
    const text = [title, message].filter(Boolean).join('\n\n');
    const actions = buttons ?? [];
    const confirm = actions.find(b => b.style !== 'cancel');
    const cancel = actions.find(b => b.style === 'cancel');
    if (cancel && confirm) {
      if (browser.confirm(text + '\n\n' + (confirm.text ?? 'OK') + '?')) confirm.onPress?.();
      else cancel.onPress?.();
    } else {
      browser.alert(text);
      confirm?.onPress?.();
    }
  },
};
