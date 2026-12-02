// Mock global do expo-haptics para o Jest: o pacote é publicado como ESM e não roda em CommonJS.
// Testes que verificam a vibração continuam podendo sobrescrever com jest.mock('expo-haptics', ...).
module.exports = {
  impactAsync: jest.fn().mockResolvedValue(undefined),
  notificationAsync: jest.fn().mockResolvedValue(undefined),
  selectionAsync: jest.fn().mockResolvedValue(undefined),
  ImpactFeedbackStyle: { Light: 'light', Medium: 'medium', Heavy: 'heavy' },
  NotificationFeedbackType: { Success: 'success', Warning: 'warning', Error: 'error' },
};
