// Nastavení uložené v prohlížeči (localStorage): zatím jen vypnutý zvuk.
const KEY = 'superJaroslav.v1';

function read() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || {};
  } catch {
    return {};
  }
}

function write(data) {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    /* soukromé okno apod. – hra funguje i bez ukládání */
  }
}

export const storage = {
  get muted() {
    return !!read().muted;
  },
  set muted(v) {
    write({ ...read(), muted: !!v });
  },
};
