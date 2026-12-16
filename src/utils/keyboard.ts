const PAGE_SCROLL_KEYS = new Set([
  'ArrowUp',
  'ArrowDown',
  'PageUp',
  'PageDown',
  ' ',
]);

/** 3D 화면이 활성화된 동안 브라우저 자체 스크롤을 막을 키를 판별한다. */
export function shouldPreventPageScroll(key: string) {
  return PAGE_SCROLL_KEYS.has(key);
}
