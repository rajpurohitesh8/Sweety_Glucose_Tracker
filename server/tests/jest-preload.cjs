for (const key of ['localStorage', 'sessionStorage']) {
  Object.defineProperty(globalThis, key, {
    configurable: true,
    value: undefined,
    writable: true,
  })
}
