import { getJavaMajor, getImageTag, isValidVersionFormat } from './java-runtime';

describe('java-runtime', () => {
  it.each([
    ['1.8.9', 8],
    ['1.12.2', 8],
    ['1.16.5', 8],
    ['1.17', 17],
    ['1.18.2', 17],
    ['1.20', 17],
    ['1.20.4', 17],
    ['1.20.5', 21],
    ['1.20.6', 21],
    ['1.21.1', 21],
    ['latest', 21],
  ])('Minecraft %s dùng Java %i', (v, java) => {
    expect(getJavaMajor(v)).toBe(java);
  });

  it('chọn đúng image tag', () => {
    expect(getImageTag('1.16.5')).toBe('itzg/minecraft-server:java8');
    expect(getImageTag('1.21')).toBe('itzg/minecraft-server:java21');
  });

  it('kiểm tra định dạng phiên bản', () => {
    expect(isValidVersionFormat('1.20.4')).toBe(true);
    expect(isValidVersionFormat('1.21')).toBe(true);
    expect(isValidVersionFormat('LATEST')).toBe(true);
    expect(isValidVersionFormat('abc')).toBe(false);
    expect(isValidVersionFormat('1.20.4; rm -rf /')).toBe(false);
    expect(isValidVersionFormat('2.0')).toBe(false);
    expect(isValidVersionFormat('1.3')).toBe(false);
    expect(isValidVersionFormat('')).toBe(false);
  });
});
