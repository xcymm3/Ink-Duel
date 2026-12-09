import { Platform } from 'react-native';
export const c = {
  paper: '#eeeadd', light: '#f5f0e1', ink: '#242e29', jade: '#284d48',
  jadeSoft: '#58796c', red: '#a64836', redDark: '#783628', gold: '#c89a48',
  blade: '#f7f1d9', faint: '#c3c1ae', muted: '#5c6458', shade: '#414638',
};
export const serif = Platform.select({ web: 'KaiTi, STKaiti, "Songti SC", serif', ios: 'Songti SC', default: 'serif' });
export const mono = Platform.select({ web: '"Courier New", monospace', ios: 'Menlo', default: 'monospace' });
