jest.mock('@react-native-async-storage/async-storage', () => {
  const store = new Map<string, string>();
  return {
    __esModule: true,
    default: {
      getItem: jest.fn(async (key: string) => store.get(key) ?? null),
      setItem: jest.fn(async (key: string, value: string) => {
        store.set(key, value);
      }),
      removeItem: jest.fn(async (key: string) => {
        store.delete(key);
      }),
      clear: jest.fn(async () => {
        store.clear();
      }),
      __store: store,
    },
  };
});

jest.mock('@react-native-community/netinfo', () => ({
  __esModule: true,
  default: {
    fetch: jest.fn(async () => ({
      isConnected: true,
      isInternetReachable: true,
      type: 'wifi',
    })),
    addEventListener: jest.fn(() => () => {}),
  },
}));

jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(async () => {}),
  notificationAsync: jest.fn(async () => {}),
  selectionAsync: jest.fn(async () => {}),
  ImpactFeedbackStyle: { Light: 'light', Medium: 'medium', Heavy: 'heavy' },
  NotificationFeedbackType: { Success: 'success', Warning: 'warning', Error: 'error' },
}));

jest.mock('@expo/vector-icons', () => {
  const ReactLib = require('react');
  const { Text } = require('react-native');
  const Icon = ({ name }: { name?: string }) => ReactLib.createElement(Text, null, name || 'icon');
  return {
    Feather: Icon,
    Ionicons: Icon,
    MaterialCommunityIcons: Icon,
  };
});

jest.mock('lucide-react-native', () => {
  const ReactLib = require('react');
  const { Text } = require('react-native');
  const makeIcon = (label: string) => () => ReactLib.createElement(Text, null, label);
  return {
    AlertCircle: makeIcon('AlertCircle'),
    CheckCircle2: makeIcon('CheckCircle2'),
    ChevronRight: makeIcon('ChevronRight'),
    ShieldAlert: makeIcon('ShieldAlert'),
    Trash2: makeIcon('Trash2'),
    User: makeIcon('User'),
  };
});

jest.mock('react-native-safe-area-context', () => {
  const ReactLib = require('react');
  const { View } = require('react-native');
  const inset = { top: 0, right: 0, bottom: 0, left: 0 };
  return {
    SafeAreaProvider: ({ children }: { children: unknown }) =>
      ReactLib.createElement(View, null, children),
    SafeAreaView: ({ children, style }: { children: unknown; style?: unknown }) =>
      ReactLib.createElement(View, { style }, children),
    useSafeAreaInsets: () => inset,
  };
});
